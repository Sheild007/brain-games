import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Heart,
  Timer,
  AlertCircle,
  RotateCcw,
  Trophy,
  ArrowRight,
  Zap,
  Star,
  Users,
  Crown,
} from 'lucide-react';
import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { fallbackAppId, fallbackFirebaseConfig } from './config/firebase';

const puzzleData = {
  A1: { id: 'A1', text: '**TRUE** A3 and D4 are true', isTrue: true },
  A2: {
    id: 'A2',
    text: "**TRUE** If you've made it this far without guessing, you're probably going to win.",
    isTrue: true,
  },
  A3: {
    id: 'A3',
    text: '**TRUE** Any false boxes in a corner are not adjacent to any other false boxes',
    isTrue: true,
  },
  A4: { id: 'A4', text: '**FALSE** This quiz is impossible.', isTrue: false },
  A5: { id: 'A5', text: '**TRUE** All even numbers in the B row are false.', isTrue: true },
  B1: {
    id: 'B1',
    text: '**FALSE** This column has more true boxes than the fourth column.',
    isTrue: false,
  },
  B2: { id: 'B2', text: '**FALSE** This box is the opposite of B1.', isTrue: false },
  B3: { id: 'B3', text: '**TRUE** This box is adjacent to 3 false boxes.', isTrue: true },
  B4: { id: 'B4', text: '**FALSE** Both E1 and E4 are true.', isTrue: false },
  B5: { id: 'B5', text: '**FALSE** C1 is false.', isTrue: false },
  C1: { id: 'C1', text: '**TRUE** This box is adjacent to 3 true boxes.', isTrue: true },
  C2: { id: 'C2', text: '**TRUE** There are at least two false boxes in the fifth row.', isTrue: true },
  C3: { id: 'C3', text: '**TRUE** This is the center box.', isTrue: true },
  C4: { id: 'C4', text: '**TRUE** There are 16 true boxes in this quiz.', isTrue: true },
  C5: { id: 'C5', text: '**FALSE** E5 is the same as A2.', isTrue: false },
  D1: { id: 'D1', text: '**TRUE** There is no row where all boxes are the same.', isTrue: true },
  D2: { id: 'D2', text: '**TRUE** This box is true.', isTrue: true },
  D3: { id: 'D3', text: '**FALSE** Sporcle is the worst site on the internet.', isTrue: false },
  D4: { id: 'D4', text: '**TRUE** B5 is the opposite of this box.', isTrue: true },
  D5: { id: 'D5', text: '**TRUE** This box is not the opposite of not false.', isTrue: true },
  E1: { id: 'E1', text: '**FALSE** No column has 3 false boxes.', isTrue: false },
  E2: {
    id: 'E2',
    text: '**TRUE** This box is adjacent to the same amount of false boxes as C5.',
    isTrue: true,
  },
  E3: {
    id: 'E3',
    text: '**TRUE** You love this quiz and want to give it 5 globes.',
    isTrue: true,
  },
  E4: { id: 'E4', text: '**TRUE** 2 + 2 = 4', isTrue: true },
  E5: {
    id: 'E5',
    text: '**FALSE** If you complete this quiz fast enough, you will win $1000.',
    isTrue: false,
  },
};

const totalCells = Object.keys(puzzleData).length;

const resolveFirebaseConfig = () => {
  const globalConfig =
    typeof globalThis !== 'undefined' && globalThis.__firebase_config
      ? globalThis.__firebase_config
      : null;

  if (globalConfig) {
    try {
      return typeof globalConfig === 'string' ? JSON.parse(globalConfig) : globalConfig;
    } catch (error) {
      console.error('Unable to parse __firebase_config', error);
    }
  }

  const envConfig = import.meta.env.VITE_FIREBASE_CONFIG;
  if (envConfig) {
    try {
      return JSON.parse(envConfig);
    } catch (error) {
      console.error('Unable to parse VITE_FIREBASE_CONFIG', error);
    }
  }

  return fallbackFirebaseConfig;
};

const resolveAppId = () => {
  if (typeof globalThis !== 'undefined' && globalThis.__app_id) {
    return globalThis.__app_id;
  }
  return import.meta.env.VITE_APP_ID || fallbackAppId;
};

const resolveInitialAuthToken = () => {
  if (typeof globalThis !== 'undefined' && globalThis.__initial_auth_token) {
    return globalThis.__initial_auth_token;
  }
  return import.meta.env.VITE_INITIAL_AUTH_TOKEN || null;
};

const firebaseConfig = resolveFirebaseConfig();
const appId = resolveAppId();
const initialAuthToken = resolveInitialAuthToken();

let firebaseInitError = null;
let firebaseApp = null;
let firebaseAuth = null;
let firestore = null;

try {
  firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
  firebaseAuth = getAuth(firebaseApp);
  firestore = getFirestore(firebaseApp);
} catch (error) {
  firebaseInitError = error;
  console.error('Firebase initialization failed', error);
}

const MegaPuzzleGame = () => {
  const [user, setUser] = useState(null);
  const [teamName, setTeamName] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [gameState, setGameState] = useState('intro'); // intro, playing, gameover, won
  const [solvedCells, setSolvedCells] = useState([]);
  const [wrongCells, setWrongCells] = useState([]);
  const [activeCell, setActiveCell] = useState(null);
  const [lives, setLives] = useState(3);
  const [time, setTime] = useState(1200); // 20 minutes
  const [shake, setShake] = useState(false);
  const [resetMsg, setResetMsg] = useState(false);
  const shakeTimeoutRef = useRef(null);
  const resetTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (shakeTimeoutRef.current) clearTimeout(shakeTimeoutRef.current);
      if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!firebaseAuth) return undefined;

    const initAuth = async () => {
      try {
        if (initialAuthToken) {
          await signInWithCustomToken(firebaseAuth, initialAuthToken);
        } else {
          await signInAnonymously(firebaseAuth);
        }
      } catch (error) {
        console.error('Authentication error', error);
      }
    };

    initAuth();
    const unsubscribe = onAuthStateChanged(firebaseAuth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !firestore) return undefined;

    const leaderboardQuery = query(
      collection(firestore, 'artifacts', appId, 'public', 'data', 'leaderboard'),
    );

    const unsubscribe = onSnapshot(
      leaderboardQuery,
      (snapshot) => {
        const scores = [];
        snapshot.forEach((doc) => {
          scores.push({ id: doc.id, ...doc.data() });
        });
        scores.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        setLeaderboard(scores);
      },
      (error) => {
        console.error('Leaderboard fetch error:', error);
      },
    );

    return () => unsubscribe();
  }, [user]);

  const submitScore = useCallback(
    async (finalScore, status) => {
      if (!firestore || !user || !teamName.trim()) return;

      try {
        await addDoc(collection(firestore, 'artifacts', appId, 'public', 'data', 'leaderboard'), {
          teamName: teamName.trim(),
          score: finalScore,
          status,
          timestamp: serverTimestamp(),
          userId: user.uid,
        });
      } catch (error) {
        console.error('Error saving score:', error);
      }
    },
    [teamName, user],
  );

  const calculateScore = useCallback(
    (
      status = gameState,
      solvedOverride = solvedCells,
      livesOverride = lives,
      timeOverride = time,
    ) => {
      const boxPoints = solvedOverride.length * 200;
      const lifePoints = livesOverride * 1000;
      const timePoints = status === 'won' ? timeOverride * 5 : 0;

      return {
        boxPoints,
        lifePoints,
        timePoints,
        total: boxPoints + lifePoints + timePoints,
      };
    },
    [gameState, lives, solvedCells, time],
  );

  const handleGameOver = useCallback(
    (reason, overrides = {}) => {
      if (reason) {
        console.warn(`Game over due to ${reason}`);
      }
      setGameState('gameover');
      const finalScore = calculateScore(
        'gameover',
        overrides.solvedCells ?? solvedCells,
        overrides.lives ?? lives,
        overrides.time ?? time,
      );
      submitScore(finalScore.total, 'lost');
    },
    [calculateScore, lives, solvedCells, submitScore, time],
  );

  const handleWin = useCallback(
    (overrides = {}) => {
      setGameState('won');
      const finalScore = calculateScore(
        'won',
        overrides.solvedCells ?? solvedCells,
        overrides.lives ?? lives,
        overrides.time ?? time,
      );
      submitScore(finalScore.total, 'won');
    },
    [calculateScore, lives, solvedCells, submitScore, time],
  );

  useEffect(() => {
    if (gameState !== 'playing') return undefined;

    const interval = setInterval(() => {
      setTime((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleGameOver('timeout', { time: 0 });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState, handleGameOver]);

  const startGame = () => {
    if (!teamName.trim()) return;

    setIsRegistered(true);
    setGameState('playing');
    setLives(3);
    setTime(1200);
    setWrongCells([]);
    setActiveCell(null);
    setSolvedCells(['A1']);
    setResetMsg(false);
    setShake(false);
  };

  const handleCellClick = (id) => {
    if (gameState !== 'playing') return;
    if (solvedCells.includes(id)) return;
    setActiveCell(id);
  };

  const handleGuess = (guessBoolean) => {
    if (!activeCell || gameState !== 'playing') return;

    const correctValue = puzzleData[activeCell].isTrue;

    if (guessBoolean === correctValue) {
      setSolvedCells((prev) => {
        if (prev.includes(activeCell)) return prev;
        const updated = [...prev, activeCell];
        setActiveCell(null);
        if (updated.length === totalCells) {
          handleWin({ solvedCells: updated });
        }
        return updated;
      });
    } else {
      setShake(true);
      if (shakeTimeoutRef.current) clearTimeout(shakeTimeoutRef.current);
      shakeTimeoutRef.current = setTimeout(() => setShake(false), 500);

      setLives((prevLives) => {
        const nextLives = Math.max(prevLives - 1, 0);

        if (nextLives <= 0) {
          setWrongCells((prevWrong) =>
            prevWrong.includes(activeCell) ? prevWrong : [...prevWrong, activeCell],
          );
          handleGameOver('lives', { lives: nextLives });
        } else {
          setSolvedCells(['A1']);
          setActiveCell(null);
          setResetMsg(true);
          if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
          resetTimeoutRef.current = setTimeout(() => setResetMsg(false), 2000);
        }

        return nextLives;
      });
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const currentScoreBreakdown = calculateScore();
  const showScoreWarning = firebaseInitError || !firebaseAuth;
  const scoreWarningMessage = firebaseInitError
    ? 'Firebase config issue detected – leaderboards disabled'
    : 'Offline mode – scores are local only';

  if (!isRegistered) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans text-slate-900">
        <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full text-center border-b-8 border-blue-600">
          <Trophy className="w-16 h-16 text-blue-600 mx-auto mb-4" />
          <h1 className="text-3xl font-black text-slate-800 mb-2">MEGA PUZZLE</h1>
          <p className="text-slate-500 mb-8">Event Registration</p>

          <div className="text-left mb-6">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Team Name
            </label>
            <input
              type="text"
              placeholder="e.g. The Logic Masters"
              value={teamName}
              onChange={(event) => setTeamName(event.target.value)}
              className="w-full p-4 bg-slate-100 border-2 border-slate-200 rounded-xl text-lg font-bold text-slate-800 focus:border-blue-500 focus:bg-white transition-all outline-none"
              maxLength={20}
            />
          </div>

          <button
            onClick={() => {
              if (teamName.trim()) {
                setIsRegistered(true);
                setGameState('intro');
              }
            }}
            disabled={!teamName.trim()}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xl font-bold py-4 rounded-xl transition-all shadow-lg"
          >
            ENTER EVENT
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'intro') {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4 font-sans text-slate-900">
        <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-lg w-full text-center border-b-8 border-yellow-500">
          <h1 className="text-4xl font-black text-slate-800 mb-2">WELCOME, {teamName}</h1>
          <p className="text-slate-500 mb-8">Prepare for the Logic Grid</p>

          <div className="text-left bg-slate-50 p-6 rounded-xl border border-slate-200 mb-8 space-y-3">
            <div className="flex items-start gap-3">
              <div className="bg-blue-100 p-2 rounded text-blue-600 font-bold text-sm">1</div>
              <p className="text-sm text-slate-600">
                Start with <strong>A1</strong>. Follow the clues.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="bg-red-100 p-2 rounded text-red-600 font-bold text-sm">!</div>
              <p className="text-sm text-red-600 font-bold">Wrong Answer = BOARD RESET.</p>
            </div>
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-yellow-500" />
              <p className="text-sm text-slate-600">
                Speed matters! Survive to keep your time bonus alive.
              </p>
            </div>
            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-200 text-slate-500 text-sm font-mono">
              <Timer className="w-4 h-4" /> 20:00 Time Limit
            </div>
          </div>

          <button
            onClick={startGame}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-white text-xl font-bold py-4 rounded-xl transition-transform active:scale-95 flex items-center justify-center gap-2 shadow-lg"
          >
            <Play className="fill-current" /> START CHALLENGE
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col items-center p-4 md:p-8 relative text-slate-900">
      {showScoreWarning && (
        <div className="absolute top-4 right-4 bg-amber-100 border border-amber-300 text-amber-700 text-xs font-semibold px-3 py-2 rounded shadow max-w-xs">
          {scoreWarningMessage}
        </div>
      )}

      {resetMsg && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-red-600 text-white px-8 py-6 rounded-xl shadow-2xl animate-bounce text-center">
          <AlertCircle className="w-12 h-12 mx-auto mb-2" />
          <h3 className="text-2xl font-black">WRONG!</h3>
          <p className="font-bold">Board Reset.</p>
        </div>
      )}

      <div className="w-full max-w-5xl flex justify-between items-end mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="font-bold text-slate-600 uppercase text-xs tracking-wider">
              {teamName}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-800">MEGA PUZZLE</h2>
        </div>

        <div className="flex gap-8 items-end">
          <div className="text-right">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Time
            </div>
            <div
              className={`text-4xl font-mono font-medium flex items-center gap-2 ${
                time < 60 ? 'text-red-600 animate-pulse' : 'text-slate-800'
              }`}
            >
              {formatTime(time)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              Lives
            </div>
            <div className="flex gap-1">
              {[...Array(3)].map((_, index) => (
                <Heart
                  key={index}
                  className={`w-8 h-8 ${
                    index < lives ? 'fill-red-500 text-red-500' : 'fill-slate-200 text-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div
        className={`w-full max-w-5xl bg-white p-4 rounded-xl shadow-lg border border-slate-200 mb-6 flex flex-col md:flex-row items-center justify-between gap-4 min-h-[80px] transition-all ${
          shake ? 'translate-x-2 border-red-500 bg-red-50' : ''
        }`}
      >
        {activeCell ? (
          <>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="bg-yellow-400 text-yellow-900 font-black text-2xl w-16 h-16 rounded flex items-center justify-center shadow-sm">
                {activeCell}
              </div>
              <div>
                <p className="text-slate-500 text-sm">Answer for {activeCell}</p>
                <p className="font-bold text-slate-800">TRUE or FALSE?</p>
              </div>
            </div>
            <div className="flex gap-3 w-full md:w-auto">
              <button
                onClick={() => handleGuess(true)}
                className="flex-1 md:flex-none bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-lg font-bold shadow-md border-b-4 border-green-800 active:translate-y-1"
              >
                TRUE
              </button>
              <button
                onClick={() => handleGuess(false)}
                className="flex-1 md:flex-none bg-red-600 hover:bg-red-500 text-white px-8 py-3 rounded-lg font-bold shadow-md border-b-4 border-red-800 active:translate-y-1"
              >
                FALSE
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3 text-slate-400 italic w-full justify-center md:justify-start">
            <ArrowRight className="animate-pulse" /> Select a blue box...
          </div>
        )}
      </div>

      <div className="w-full max-w-5xl grid grid-cols-5 gap-2 md:gap-3 select-none">
        {['A', 'B', 'C', 'D', 'E'].map((row) => (
          <React.Fragment key={row}>
            {[1, 2, 3, 4, 5].map((col) => {
              const id = `${row}${col}`;
              const isSolved = solvedCells.includes(id);
              const isActive = activeCell === id;
              const isWrong = wrongCells.includes(id);
              const cellData = puzzleData[id];

              let colorClass =
                'bg-cyan-100 border-cyan-200 hover:bg-cyan-200 hover:border-cyan-300 text-cyan-900';

              if (isSolved) {
                colorClass = 'bg-green-100 border-green-300 text-slate-800 cursor-default';
              } else if (isActive) {
                colorClass = 'bg-yellow-300 border-yellow-500 ring-4 ring-yellow-100 scale-105 z-10';
              } else if (isWrong) {
                colorClass = 'bg-red-200 border-red-400 text-red-900';
              }

              return (
                <div
                  key={id}
                  onClick={() => handleCellClick(id)}
                  className={`relative aspect-[3/2] md:aspect-[3/1.5] rounded transition-all duration-200 flex flex-col items-center justify-center p-1 md:p-2 cursor-pointer border shadow-sm ${colorClass}`}
                >
                  <div
                    className={`absolute top-1 left-1 md:top-2 md:left-2 text-[10px] md:text-xs font-bold px-1.5 py-0.5 rounded ${
                      isSolved ? 'bg-green-200 text-green-800' : 'bg-white/50 text-slate-600'
                    }`}
                  >
                    {id}
                  </div>
                  {isSolved ? (
                    <div className="mt-4 w-full text-center overflow-hidden">
                      <div
                        className={`inline-block text-[10px] font-black px-1 rounded mb-1 ${
                          cellData.isTrue ? 'text-green-700' : 'text-red-700'
                        }`}
                      >
                        **{cellData.isTrue ? 'TRUE' : 'FALSE'}**
                      </div>
                      <p className="text-[9px] md:text-[11px] leading-tight px-1 line-clamp-4">
                        {cellData.text.replace(/\*\*(TRUE|FALSE)\*\*/, '')}
                      </p>
                    </div>
                  ) : (
                    <div className="text-2xl font-black text-cyan-900/20 select-none">?</div>
                  )}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>

      {(gameState === 'gameover' || gameState === 'won') && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border-4 border-slate-100 flex flex-col">
              <div className={`p-6 text-center ${gameState === 'won' ? 'bg-green-100' : 'bg-red-50'}`}>
                {gameState === 'won' ? (
                  <Trophy className="w-16 h-16 text-green-600 mx-auto mb-2" />
                ) : (
                  <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-2" />
                )}
                <h2
                  className={`text-3xl font-black uppercase ${
                    gameState === 'won' ? 'text-green-800' : 'text-red-800'
                  }`}
                >
                  {gameState === 'won' ? 'Victory!' : 'Game Over'}
                </h2>
                <p className="text-slate-600 font-medium">{teamName}</p>
              </div>
              <div className="p-6 space-y-3 flex-grow">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Solved Boxes ({solvedCells.length})</span>
                  <span className="font-mono font-bold">+{currentScoreBreakdown.boxPoints}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Lives Bonus ({lives})</span>
                  <span className="font-mono font-bold">+{currentScoreBreakdown.lifePoints}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Time Bonus</span>
                  <span className="font-mono font-bold">+{currentScoreBreakdown.timePoints}</span>
                </div>
                <div className="flex justify-between items-center bg-slate-800 text-white p-4 rounded-xl mt-4">
                  <div className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                    <span className="font-bold uppercase text-sm">Total Score</span>
                  </div>
                  <span className="text-3xl font-mono font-bold text-yellow-400">
                    {currentScoreBreakdown.total}
                  </span>
                </div>
              </div>
              <div className="bg-slate-50 p-4 border-t border-slate-100">
                <button
                  onClick={() => window.location.reload()}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" /> NEW GAME
                </button>
              </div>
            </div>

            <div className="bg-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-700 flex flex-col max-h-[600px]">
              <div className="p-6 bg-slate-900 border-b border-slate-700 flex items-center gap-3">
                <Crown className="w-6 h-6 text-yellow-500" />
                <h3 className="text-xl font-bold text-white">Live Rankings</h3>
              </div>
              <div className="overflow-y-auto flex-grow">
                {leaderboard.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 italic">
                    No scores yet. Be the first!
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-800 sticky top-0 text-xs font-bold text-slate-400 uppercase tracking-wider">
                      <tr>
                        <th className="p-4">#</th>
                        <th className="p-4">Team</th>
                        <th className="p-4 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="text-slate-300 divide-y divide-slate-700">
                      {leaderboard.map((entry, index) => (
                        <tr
                          key={entry.id ?? `${entry.teamName}-${index}`}
                          className={
                            entry.teamName === teamName
                              ? 'bg-blue-900/30 text-blue-200 font-bold'
                              : 'hover:bg-slate-700/50'
                          }
                        >
                          <td className="p-4 font-mono text-slate-500">{index + 1}</td>
                          <td className="p-4 flex items-center gap-2">
                            {index === 0 && (
                              <Crown className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                            )}
                            {entry.teamName}
                            {entry.status === 'lost' && (
                              <span className="text-[10px] bg-red-900/50 text-red-400 px-1.5 rounded ml-2">
                                FAILED
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-right font-mono text-yellow-500">
                            {entry.score ?? 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MegaPuzzleGame;

