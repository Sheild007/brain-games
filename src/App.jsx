import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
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
import gdgLogo from './assets/GDG logo.svg';
import skylineSvg from './assets/2.svg';
import brainGamesImage from './assets/4.svg';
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

const PixelBackdrop = () => (
  <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
    <div className="absolute top-6 left-6 w-32 h-16 rounded-sm bg-gradient-to-br from-pixel-pop to-pixel-coin opacity-80 pixel-cloud" />
    <div className="absolute top-10 right-12 w-40 h-20 rounded-sm bg-gradient-to-br from-pixel-lilac to-pixel-petal opacity-70 pixel-cloud" />
    <div className="absolute top-1/4 right-10 w-6 h-40 bg-gradient-to-b from-pixel-coin to-pixel-neon shadow-[0_0_20px_rgba(255,209,0,0.45)] pixel-grid" />
    <div className="absolute top-1/3 left-16 w-8 h-44 bg-gradient-to-b from-pixel-pop to-pixel-void shadow-[0_0_20px_rgba(254,149,246,0.45)] pixel-grid" />
  </div>
);

const PixelGround = () => (
  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 z-0">
    <div className="h-1/2 pixel-bricks border-t-4 border-pixel-void" />
    <div className="relative h-1/2 bg-gradient-to-b from-pixel-coin to-pixel-glow">
      <div className="absolute inset-0 pixel-grid opacity-40" />
      <div className="absolute inset-x-0 -top-3 h-3 bg-pixel-pop shadow-[0_-6px_0_#8d23e6]" />
    </div>
  </div>
);

const PixelHeart = ({ filled }) => (
  <svg
    width="32"
    height="32"
    viewBox="0 0 16 16"
    className="drop-shadow-[0_0_6px_rgba(255,209,0,0.45)]"
    shapeRendering="crispEdges"
  >
    <rect width="16" height="16" fill="none" />
    {[
      [3, 2],
      [12, 2],
      [2, 3],
      [13, 3],
      [1, 4],
      [14, 4],
      [2, 5],
      [13, 5],
      [3, 6],
      [12, 6],
      [4, 7],
      [11, 7],
      [5, 8],
      [10, 8],
      [6, 9],
      [9, 9],
      [7, 10],
      [8, 10],
    ].map(([x, y]) => (
      <rect
        key={`${x}-${y}`}
        x={x - 1}
        y={y - 1}
        width="2"
        height="2"
        fill={filled ? '#fe4365' : '#301040'}
        stroke={filled ? '#ffd100' : '#553377'}
        strokeWidth="0.2"
      />
    ))}
  </svg>
);

const PixelCoin = () => (
  <div className="w-4 h-4 bg-pixel-coin rounded-full border-2 border-pixel-glow shadow-[0_0_8px_rgba(255,223,117,0.8)]" />
);

const CornerEmblems = () => (
  <div className="pointer-events-none absolute inset-0 z-20">
    <img
    src={gdgLogo}
    alt="GDG"
    className="absolute -top-4 -left-14 w-72 max-w-[140vw] drop-shadow-[0_12px_22px_rgba(0,0,0,0.5)]"
    loading="lazy"
  />
    <img
      src={skylineSvg}
      alt="Brain Games Skyline"
      className="absolute top 2 right-8 w-48 max-w-[60vw] drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]"
      loading="lazy"
    />
  </div>
);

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
      <div className="relative min-h-screen bg-gradient-to-b from-pixel-abyss via-pixel-void to-black text-pixel-petal font-body overflow-hidden flex items-center justify-center p-4">
        <CornerEmblems />
        <PixelBackdrop />
        <PixelGround />
        <div className="relative z-10 pixel-panel max-w-xl w-full text-center px-10 py-12 font-body">
          <div className="mb-6">
            <img
              src={brainGamesImage}
              alt="GDG Brain Games"
              className="w-60 max-w-[80%] mx-auto mb-4 drop-shadow-[0_12px_22px_rgba(0,0,0,0.5)]"
            />
          </div>
          <h1 className="font-display text-2xl text-pixel-glow leading-tight mb-2">
            GDG Brain Games
          </h1>
          <h2 className="font-display text-lg text-pixel-petal/90 mb-8">
            Mega Puzzle
          </h2>

          <div className="text-left mb-8">
            <label className="block text-[11px] font-display text-pixel-coin tracking-[0.25em] mb-3">
              TEAM HANDLE
            </label>
            <input
              type="text"
              placeholder="e.g. The Logic Masters"
              value={teamName}
              onChange={(event) => setTeamName(event.target.value)}
              className="w-full p-5 bg-[#2b0b45]/70 border-4 border-pixel-coin/70 text-pixel-petal font-mono uppercase tracking-wide rounded-md focus:border-pixel-coin focus:bg-[#40145f]/80 outline-none transition-all placeholder:text-pixel-petal/40"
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
            className="w-full font-display tracking-widest text-xs uppercase bg-pixel-coin text-pixel-void py-4 rounded-md border-4 border-pixel-glow shadow-[0_8px_0_#ad66eb] hover:-translate-y-1 transition disabled:opacity-60 disabled:translate-y-0 disabled:shadow-none"
          >
            ENTER EVENT
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'intro') {
    return (
      <div className="relative min-h-screen bg-gradient-to-b from-pixel-abyss via-pixel-void to-black text-pixel-petal font-body overflow-hidden flex items-center justify-center p-4">
        <CornerEmblems />
        <PixelBackdrop />
        <PixelGround />
        <div className="relative z-10 pixel-panel max-w-3xl w-full text-center px-10 py-12">
          <p className="text-sm uppercase tracking-[0.5em] text-pixel-petal/70 mb-4">INITIATING</p>
          <h1 className="font-display text-3xl text-pixel-glow mb-2">WELCOME, {teamName}</h1>
          <p className="text-pixel-petal/90 font-body text-base mb-10">
             Ready up. The mega puzzle mode is live, and only the sharpest survive.
          </p>

          <div className="grid md:grid-cols-2 gap-6 text-left mb-10">
            <div className="bg-[#2b0b45]/70 border-4 border-pixel-coin/60 p-5 rounded-md space-y-4">
              <div className="flex items-center gap-3 text-pixel-coin font-display text-xs">
                <Zap className="w-5 h-5" />
                <span>LEVEL OBJECTIVES</span>
              </div>
              <ul className="space-y-3 text-sm leading-relaxed tracking-wide font-body">
                <li className="flex items-center gap-3">
                  <span className="font-display text-[11px] text-pixel-glow">A1</span>
                  Start with clue A1. The grid unravels from there.
                </li>
                <li className="flex items-center gap-3">
                  <span className="font-display text-[11px] text-pixel-glow">⚠</span>
                  A wrong selection resets the board. Precision first.
                </li>
                <li className="flex items-center gap-3">
                  <span className="font-display text-[11px] text-pixel-glow">❤️</span>
                  Three lives only. Protect them like rare loot.
                </li>
              </ul>
            </div>
            <div className="bg-[#2b0b45]/70 border-4 border-pixel-lilac/60 p-5 rounded-md space-y-4">
              <div className="flex items-center gap-3 text-pixel-pop font-display text-xs">
                <Timer className="w-5 h-5" />
                <span>RUN SPECS</span>
              </div>
              <div className="text-sm space-y-3 font-body">
                <p>
                  20:00 limit. Every spared second becomes neon bonus points. Momentum keeps the combo
                  alive.
                </p>
                <p>Live leaderboard lights up victories across the arena.</p>
              </div>
            </div>
          </div>

          <button
            onClick={startGame}
            className="inline-flex items-center justify-center gap-3 font-display text-xs tracking-[0.4em] uppercase bg-pixel-pop text-pixel-void px-10 py-4 border-4 border-pixel-coin shadow-[0_10px_0_#3b0f73] hover:-translate-y-1 transition"
          >
            <Play className="w-5 h-5" /> START CHALLENGE
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-pixel-abyss via-pixel-void to-black text-pixel-petal font-body overflow-hidden">
      <CornerEmblems />
      <PixelBackdrop />
      <PixelGround />

      <div className="relative z-10 flex flex-col items-center p-4 md:p-8 space-y-6">
        {showScoreWarning && (
          <div className="self-end bg-[#2b0b45]/80 border-4 border-pixel-coin text-[11px] font-display uppercase tracking-[0.4em] px-4 py-2 shadow-[0_6px_0_#3b0f73]">
            {scoreWarningMessage}
          </div>
        )}

        {resetMsg && (
          <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
            <div className="pixel-panel text-center px-10 py-8 pointer-events-auto">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-pixel-pop drop-shadow-[0_0_12px_rgba(254,149,246,0.8)]" />
              <h3 className="font-display text-xl text-pixel-coin mb-1">WRONG PATH!</h3>
              <p className="uppercase tracking-[0.4em] text-xs">Board Reset Initiated</p>
            </div>
          </div>
        )}

        <div className="w-full max-w-5xl flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-5 h-5 text-pixel-coin" />
              <span className="font-display text-xs tracking-[0.5em] text-pixel-glow">
                {teamName}
              </span>
          </div>
            <h2 className="font-display text-xl text-pixel-petal">Mega Puzzle Grid</h2>
        </div>

        <div className="flex gap-6 items-end font-mono text-pixel-coin">
          <div className="bg-[#2b0b45]/80 border-4 border-pixel-coin rounded px-5 py-3 shadow-[0_8px_0_#3b0f73]">
            <div className="text-[10px] font-display uppercase tracking-[0.5em] text-pixel-petal/70 mb-1">
              Time
            </div>
            <div
              className={`text-3xl flex items-center gap-2 ${
                time < 60 ? 'text-pixel-pop animate-pulse' : 'text-pixel-coin'
              }`}
            >
              <Timer className="w-5 h-5" />
              {formatTime(time)}
            </div>
          </div>
          <div className="bg-[#2b0b45]/80 border-4 border-pixel-pop rounded px-5 py-3 shadow-[0_8px_0_#3b0f73]">
            <div className="text-[10px] font-display uppercase tracking-[0.5em] text-pixel-petal/70 mb-1">
              Lives
            </div>
            <div className="flex gap-2">
              {[...Array(3)].map((_, index) => (
                <PixelHeart key={index} filled={index < lives} />
              ))}
            </div>
          </div>
        </div>
      </div>

        <div
          className={`w-full max-w-5xl bg-[#1f072f]/85 border-4 border-pixel-royal rounded-md shadow-[0_12px_0_#3b0f73] flex flex-col md:flex-row items-center justify-between gap-4 min-h-[100px] px-5 py-6 transition-all ${
            shake ? 'translate-x-2 border-pixel-pop' : ''
          }`}
        >
          {activeCell ? (
            <>
              <div className="flex items-center gap-4 w-full md:w-auto">
                <div className="bg-pixel-coin text-pixel-void font-display text-lg w-16 h-16 rounded-sm flex items-center justify-center shadow-[0_6px_0_#ad66eb]">
                  {activeCell}
                </div>
                <div>
                  <p className="text-xs font-display uppercase tracking-[0.3em] text-pixel-petal/70">
                    Input Required
                  </p>
                  <p className="font-display text-base text-pixel-glow">True or False?</p>
                </div>
              </div>
              <div className="flex gap-3 w-full md:w-auto">
                <button
                  onClick={() => handleGuess(true)}
                  className="flex-1 md:flex-none font-display text-xs tracking-[0.4em] uppercase bg-pixel-coin text-pixel-void px-8 py-3 rounded-sm border-4 border-pixel-glow shadow-[0_8px_0_#3b0f73] hover:-translate-y-1 transition"
                >
                  TRUE
                </button>
                <button
                  onClick={() => handleGuess(false)}
                  className="flex-1 md:flex-none font-display text-xs tracking-[0.4em] uppercase bg-pixel-pop text-pixel-void px-8 py-3 rounded-sm border-4 border-pixel-royal shadow-[0_8px_0_#3b0f73] hover:-translate-y-1 transition"
                >
                  FALSE
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 text-pixel-petal/70 font-display text-xs tracking-[0.4em] w-full justify-center md:justify-start">
              <ArrowRight className="animate-pulse" /> Select your next clue node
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
                  'bg-[#24083a]/80 border-pixel-royal text-pixel-petal hover:border-pixel-coin hover:shadow-[0_0_15px_rgba(173,102,235,0.5)]';

                if (isSolved) {
                  colorClass =
                    'bg-pixel-royal/80 border-pixel-coin text-pixel-glow cursor-default shadow-[0_0_15px_rgba(255,209,0,0.4)]';
                } else if (isActive) {
                  colorClass =
                    'bg-pixel-pop text-pixel-void border-pixel-coin ring-4 ring-pixel-coin/40 scale-105 z-10';
                } else if (isWrong) {
                  colorClass =
                    'bg-pixel-void border-pixel-pop text-pixel-pop shadow-[0_0_15px_rgba(254,149,246,0.4)]';
                }

                return (
                  <div
                    key={id}
                    onClick={() => handleCellClick(id)}
                    className={`relative aspect-[3/2] md:aspect-[3/1.5] rounded-sm transition-all duration-200 flex flex-col items-center justify-center p-2 cursor-pointer border-4 shadow-[0_6px_0_#3b0f73] text-center text-[10px] font-body ${colorClass}`}
                  >
                    <div
                      className={`absolute top-1 left-1 md:top-2 md:left-2 text-[9px] md:text-[11px] font-display px-1.5 py-0.5 tracking-[0.3em] rounded-sm ${
                        isSolved ? 'bg-pixel-coin text-pixel-void' : 'bg-black/30 text-pixel-petal/80'
                      }`}
                    >
                      {id}
                    </div>
                    {isSolved ? (
                      <div className="mt-4 w-full text-center overflow-hidden">
                        <div
                          className={`inline-block text-[10px] font-display px-1 rounded-sm mb-1 ${
                            cellData.isTrue ? 'text-pixel-glow' : 'text-pixel-pop'
                          }`}
                        >
                          **{cellData.isTrue ? 'TRUE' : 'FALSE'}**
                        </div>
                        <p className="text-[9px] md:text-[11px] leading-tight px-1 line-clamp-4">
                          {cellData.text.replace(/\*\*(TRUE|FALSE)\*\*/, '')}
                        </p>
                      </div>
                    ) : (
                      <div className="text-2xl font-display text-pixel-petal/15 select-none">?</div>
                    )}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>

        {(gameState === 'gameover' || gameState === 'won') && (
          <div className="fixed inset-0 bg-[#0b0215]/95 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
            <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="pixel-panel bg-gradient-to-b from-pixel-royal to-pixel-abyss text-left">
                <div className="text-center mb-6">
                  {gameState === 'won' ? (
                    <Trophy className="w-16 h-16 text-pixel-coin mx-auto mb-2 drop-shadow-[0_0_15px_rgba(255,209,0,0.7)]" />
                  ) : (
                    <AlertCircle className="w-16 h-16 text-pixel-pop mx-auto mb-2 drop-shadow-[0_0_15px_rgba(254,149,246,0.7)]" />
                  )}
                  <h2 className="font-display text-2xl text-pixel-glow uppercase">
                    {gameState === 'won' ? 'Victory Achieved!' : 'Game Over'}
                  </h2>
                  <p className="text-sm tracking-[0.4em] text-pixel-petal/70 uppercase mt-2">
                    {teamName}
                  </p>
                </div>
                <div className="space-y-3 font-body text-sm">
                  <div className="flex justify-between text-pixel-petal">
                    <span>Solved Boxes ({solvedCells.length})</span>
                    <span className="font-mono text-pixel-coin">+{currentScoreBreakdown.boxPoints}</span>
                  </div>
                  <div className="flex justify-between text-pixel-petal">
                    <span>Lives Bonus ({lives})</span>
                    <span className="font-mono text-pixel-coin">
                      +{currentScoreBreakdown.lifePoints}
                    </span>
                  </div>
                  <div className="flex justify-between text-pixel-petal">
                    <span>Time Bonus</span>
                    <span className="font-mono text-pixel-coin">
                      +{currentScoreBreakdown.timePoints}
                    </span>
                  </div>
                </div>
                <div className="bg-[#120524]/90 border-4 border-pixel-coin mt-6 p-4 rounded-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Star className="w-5 h-5 text-pixel-glow" />
                    <span className="font-display text-xs tracking-[0.4em] uppercase">
                      Total Score
                    </span>
                  </div>
                  <span className="text-3xl font-mono text-pixel-coin">
                    {currentScoreBreakdown.total}
                  </span>
                </div>
                <button
                  onClick={() => window.location.reload()}
                  className="mt-6 w-full font-display text-xs tracking-[0.4em] uppercase bg-pixel-pop text-pixel-void py-3 border-4 border-pixel-coin shadow-[0_8px_0_#3b0f73]"
                >
                  <RotateCcw className="inline-block w-4 h-4 mr-2" />
                  New Run
                </button>
              </div>

              <div className="pixel-panel bg-[#120524]/95 flex flex-col max-h-[600px]">
                <div className="flex items-center gap-3 mb-4">
                  <Crown className="w-6 h-6 text-pixel-coin" />
                  <h3 className="font-display text-xs tracking-[0.4em] uppercase text-pixel-glow">
                    Live Rankings
                  </h3>
                </div>
                <div className="overflow-y-auto flex-grow border-4 border-pixel-royal rounded-sm bg-[#1b0630]/80">
                  {leaderboard.length === 0 ? (
                    <div className="p-8 text-center text-pixel-petal/60 font-display text-xs tracking-[0.4em]">
                      No scores yet. Be the first!
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse font-body text-sm">
                      <thead className="bg-[#21073a] sticky top-0 text-[10px] font-display uppercase tracking-[0.4em] text-pixel-petal/60">
                        <tr>
                          <th className="p-4">#</th>
                          <th className="p-4">Crew</th>
                          <th className="p-4 text-right">Score</th>
                        </tr>
                      </thead>
                      <tbody className="text-pixel-petal divide-y divide-[#2e0a4b]">
                        {leaderboard.map((entry, index) => (
                          <tr
                            key={entry.id ?? `${entry.teamName}-${index}`}
                            className={
                              entry.teamName === teamName
                                ? 'bg-pixel-pop/20 text-pixel-pop'
                                : 'hover:bg-[#2d0a46]/70'
                            }
                          >
                            <td className="p-4 font-mono text-pixel-coin flex items-center gap-2">
                              <PixelCoin /> {index + 1}
                            </td>
                            <td className="p-4 flex items-center gap-2">
                              {index === 0 && (
                                <Crown className="w-3 h-3 text-pixel-coin fill-pixel-coin" />
                              )}
                              {entry.teamName}
                              {entry.status === 'lost' && (
                                <span className="text-[9px] bg-pixel-void text-pixel-pop px-1.5 rounded ml-2">
                                  Failed
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-right font-mono text-pixel-coin">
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
    </div>
  );
};

export default MegaPuzzleGame;

