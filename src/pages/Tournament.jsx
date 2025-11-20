import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDatabase, ref, push, set, get } from 'firebase/database';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { Users, Plus, X, ArrowRight, Trophy, CheckCircle, AlertCircle } from 'lucide-react';
import { PixelBackdrop, PixelGround, CornerEmblems } from '../components/Layout';

const Tournament = () => {
  const navigate = useNavigate();
  const [tournamentName, setTournamentName] = useState('');
  const [numTeams, setNumTeams] = useState(2);
  const [teams, setTeams] = useState(['', '']);
  const [tournaments, setTournaments] = useState([]);
  const [db, setDb] = useState(null);
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  useEffect(() => {
    const initDb = async () => {
      try {
        const { fallbackFirebaseConfig } = await import('../config/firebase');

        const firebaseConfig =
          typeof globalThis !== 'undefined' && globalThis.__firebase_config
            ? typeof globalThis.__firebase_config === 'string'
              ? JSON.parse(globalThis.__firebase_config)
              : globalThis.__firebase_config
            : import.meta.env.VITE_FIREBASE_CONFIG
              ? JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG)
              : fallbackFirebaseConfig;

        // Ensure databaseURL is included
        const configWithDb = {
          ...firebaseConfig,
          databaseURL: firebaseConfig.databaseURL || 'https://mega-puzzle-game-default-rtdb.asia-southeast1.firebasedatabase.app',
        };

        const app = getApps().length ? getApp() : initializeApp(configWithDb);
        const database = getDatabase(app);
        setDb(database);
        console.log('Database initialized:', configWithDb.databaseURL);
      } catch (error) {
        console.error('Database init error:', error);
      }
    };
    initDb();
  }, []);

  useEffect(() => {
    if (!db) return;

    const loadTournaments = async () => {
      try {
        const tournamentsRef = ref(db, 'tournaments');
        const snapshot = await get(tournamentsRef);
        if (snapshot.exists()) {
          const data = snapshot.val();
          const tournamentList = Object.keys(data).map((key) => ({
            id: key,
            ...data[key],
          }));
          setTournaments(tournamentList);
        }
      } catch (error) {
        console.error('Error loading tournaments:', error);
      }
    };

    loadTournaments();
  }, [db]);

  const handleNumTeamsChange = (value) => {
    const num = Math.max(2, Math.min(50, parseInt(value, 10) || 2));
    setNumTeams(num);
    setTeams(Array(num).fill('').map((_, i) => teams[i] || ''));
  };

  const handleTeamChange = (index, value) => {
    const newTeams = [...teams];
    newTeams[index] = value;
    setTeams(newTeams);
  };

  const addTeamField = () => {
    setTeams([...teams, '']);
    setNumTeams(teams.length + 1);
  };

  const removeTeamField = (index) => {
    if (teams.length <= 2) return;
    const newTeams = teams.filter((_, i) => i !== index);
    setTeams(newTeams);
    setNumTeams(newTeams.length);
  };

  const handleCreateTournament = async () => {
    if (!tournamentName.trim() || !db) return;

    const validTeams = teams.filter((t) => t.trim()).map((t) => t.trim());
    if (validTeams.length < 2) {
      alert('Please enter at least 2 team names');
      return;
    }

    try {
      const tournamentsRef = ref(db, 'tournaments');
      const newTournamentRef = push(tournamentsRef);

      const tournamentData = {
        name: tournamentName.trim(),
        teams: validTeams.reduce((acc, teamName) => {
          acc[teamName] = {
            name: teamName,
            score: 0,
            status: 'pending',
            createdAt: Date.now(),
          };
          return acc;
        }, {}),
        createdAt: Date.now(),
      };

      await set(newTournamentRef, tournamentData);
      console.log('Tournament created successfully:', newTournamentRef.key);
      
      setNotification({
        show: true,
        message: `Tournament "${tournamentName}" created successfully!`,
        type: 'success',
      });
      
      setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 3000);
      
      setTournamentName('');
      setNumTeams(2);
      setTeams(['', '']);
      // Reload tournaments list
      const tournamentsListRef = ref(db, 'tournaments');
      const snapshot = await get(tournamentsListRef);
      if (snapshot.exists()) {
        const data = snapshot.val();
        const tournamentList = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));
        setTournaments(tournamentList);
      } else {
        console.log('No tournaments found in database (this is normal for a new database)');
      }
    } catch (error) {
      console.error('Error creating tournament:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        stack: error.stack,
      });
      
      setNotification({
        show: true,
        message: `Failed to create tournament: ${error.message}`,
        type: 'error',
      });
      
      setTimeout(() => setNotification({ show: false, message: '', type: 'error' }), 4000);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-pixel-abyss via-pixel-void to-black text-pixel-petal font-body overflow-hidden">
      <CornerEmblems />
      <PixelBackdrop />
      <PixelGround />

      {notification.show && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-fade-in">
          <div
            className={`pixel-panel px-6 py-4 flex items-center gap-3 ${
              notification.type === 'success'
                ? 'bg-pixel-coin/90 text-pixel-void'
                : 'bg-pixel-pop/90 text-pixel-void'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle className="w-6 h-6" />
            ) : (
              <AlertCircle className="w-6 h-6" />
            )}
            <span className="font-display text-sm uppercase tracking-wide">
              {notification.message}
            </span>
          </div>
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-4 md:p-8">
        <div className="pixel-panel max-w-4xl w-full px-8 py-10">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Trophy className="w-8 h-8 text-pixel-coin" />
            <h1 className="font-display text-2xl text-pixel-glow">Tournament Setup</h1>
          </div>

          <div className="space-y-6 mb-8">
            <div>
              <label className="block text-[11px] font-display text-pixel-coin tracking-[0.25em] mb-3 uppercase">
                Tournament Name
              </label>
              <input
                type="text"
                value={tournamentName}
                onChange={(e) => setTournamentName(e.target.value)}
                placeholder="e.g. Spring Championship 2024"
                className="w-full p-4 bg-[#2b0b45]/70 border-4 border-pixel-coin/70 text-pixel-petal font-mono uppercase tracking-wide rounded-md focus:border-pixel-coin focus:bg-[#40145f]/80 outline-none transition-all placeholder:text-pixel-petal/40"
                maxLength={50}
              />
            </div>

            <div>
              <label className="block text-[11px] font-display text-pixel-coin tracking-[0.25em] mb-3 uppercase">
                Number of Teams
              </label>
              <input
                type="number"
                value={numTeams}
                onChange={(e) => handleNumTeamsChange(e.target.value)}
                min="2"
                max="50"
                className="w-full p-4 bg-[#2b0b45]/70 border-4 border-pixel-coin/70 text-pixel-petal font-mono uppercase tracking-wide rounded-md focus:border-pixel-coin focus:bg-[#40145f]/80 outline-none transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-[11px] font-display text-pixel-coin tracking-[0.25em] uppercase">
                  Team Names
                </label>
                <button
                  onClick={addTeamField}
                  className="flex items-center gap-2 text-[10px] font-display text-pixel-pop uppercase tracking-[0.3em] hover:text-pixel-coin transition"
                >
                  <Plus className="w-4 h-4" /> Add Team
                </button>
              </div>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {teams.map((team, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={team}
                      onChange={(e) => handleTeamChange(index, e.target.value)}
                      placeholder={`Team ${index + 1}`}
                      className="flex-1 p-3 bg-[#2b0b45]/70 border-4 border-pixel-coin/70 text-pixel-petal font-mono uppercase tracking-wide rounded-md focus:border-pixel-coin focus:bg-[#40145f]/80 outline-none transition-all placeholder:text-pixel-petal/40"
                      maxLength={30}
                    />
                    {teams.length > 2 && (
                      <button
                        onClick={() => removeTeamField(index)}
                        className="p-2 text-pixel-pop hover:text-pixel-coin transition"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleCreateTournament}
              disabled={!tournamentName.trim() || teams.filter((t) => t.trim()).length < 2}
              className="flex-1 font-display tracking-widest text-xs uppercase bg-pixel-coin text-pixel-void py-4 rounded-md border-4 border-pixel-glow shadow-[0_8px_0_#ad66eb] hover:-translate-y-1 transition disabled:opacity-60 disabled:translate-y-0 disabled:shadow-none"
            >
              Create Tournament
            </button>
            <button
              onClick={() => navigate('/')}
              className="px-6 font-display tracking-widest text-xs uppercase bg-pixel-pop text-pixel-void py-4 rounded-md border-4 border-pixel-coin shadow-[0_8px_0_#3b0f73] hover:-translate-y-1 transition"
            >
              <ArrowRight className="w-4 h-4 inline-block mr-2" />
              Back
            </button>
          </div>

          {tournaments.length > 0 && (
            <div className="mt-8 pt-8 border-t-4 border-pixel-coin/30">
              <h2 className="font-display text-lg text-pixel-glow mb-4">Existing Tournaments</h2>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {tournaments.map((tournament) => (
                  <div
                    key={tournament.id}
                    className="bg-[#2b0b45]/70 border-4 border-pixel-royal/60 p-4 rounded-md flex items-center justify-between"
                  >
                    <div>
                      <p className="font-display text-sm text-pixel-coin">{tournament.name}</p>
                      <p className="text-[10px] text-pixel-petal/70 uppercase tracking-wide">
                        {Object.keys(tournament.teams || {}).length} Teams
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`/leaderboard?tournament=${tournament.id}`)}
                      className="text-[10px] font-display text-pixel-pop uppercase tracking-[0.3em] hover:text-pixel-coin transition"
                    >
                      View →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Tournament;

