import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getDatabase, ref, onValue, get } from 'firebase/database';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { Crown, ArrowLeft } from 'lucide-react';
import { PixelBackdrop, PixelGround, CornerEmblems, PixelCoin } from '../components/Layout';

const Leaderboard = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tournaments, setTournaments] = useState([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState(searchParams.get('tournament') || '');
  const [leaderboard, setLeaderboard] = useState([]);
  const [tournamentName, setTournamentName] = useState('');
  const [db, setDb] = useState(null);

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

        const tournamentsRef = ref(database, 'tournaments');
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
        console.error('Database init error:', error);
      }
    };
    initDb();
  }, []);

  useEffect(() => {
    if (!db || !selectedTournamentId) return;

    const scoresRef = ref(db, `tournaments/${selectedTournamentId}/teams`);
    const unsubscribe = onValue(
      scoresRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const teamsData = snapshot.val();
          const teamsList = Object.keys(teamsData).map((teamName) => ({
            name: teamName,
            ...teamsData[teamName],
          }));

          teamsList.sort((a, b) => (b.score || 0) - (a.score || 0));
          setLeaderboard(teamsList);

          const tournamentRef = ref(db, `tournaments/${selectedTournamentId}`);
          get(tournamentRef).then((tournamentSnapshot) => {
            if (tournamentSnapshot.exists()) {
              setTournamentName(tournamentSnapshot.val().name || '');
            }
          });
        } else {
          setLeaderboard([]);
        }
      },
      (error) => {
        console.error('Error loading leaderboard:', error);
      },
    );

    return () => unsubscribe();
  }, [db, selectedTournamentId]);

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-pixel-abyss via-pixel-void to-black text-pixel-petal font-body overflow-hidden">
      <CornerEmblems />
      <PixelBackdrop />
      <PixelGround />

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-4 md:p-8">
        <div className="pixel-panel max-w-5xl w-full px-8 py-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Crown className="w-8 h-8 text-pixel-coin" />
              <h1 className="font-display text-2xl text-pixel-glow">Live Leaderboard</h1>
            </div>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 font-display text-xs tracking-[0.3em] uppercase text-pixel-pop hover:text-pixel-coin transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
          </div>

          <div className="mb-6">
            <label className="block text-[11px] font-display text-pixel-coin tracking-[0.25em] mb-3 uppercase">
              Select Tournament
            </label>
            <select
              value={selectedTournamentId}
              onChange={(e) => setSelectedTournamentId(e.target.value)}
              className="w-full p-4 bg-[#2b0b45]/70 border-4 border-pixel-coin/70 text-pixel-petal font-mono uppercase tracking-wide rounded-md focus:border-pixel-coin focus:bg-[#40145f]/80 outline-none transition-all"
            >
              <option value="">-- Select Tournament --</option>
              {tournaments.map((tournament) => (
                <option key={tournament.id} value={tournament.id}>
                  {tournament.name}
                </option>
              ))}
            </select>
          </div>

          {selectedTournamentId && tournamentName && (
            <div className="mb-4">
              <h2 className="font-display text-lg text-pixel-glow">{tournamentName}</h2>
            </div>
          )}

          {selectedTournamentId && (
            <div className="border-4 border-pixel-royal rounded-md bg-[#1b0630]/80 overflow-hidden">
              {leaderboard.length === 0 ? (
                <div className="p-12 text-center text-pixel-petal/60 font-display text-sm tracking-[0.4em]">
                  No scores yet. Teams will appear here as they play!
                </div>
              ) : (
                <table className="w-full text-left border-collapse font-body text-sm">
                  <thead className="bg-[#21073a] sticky top-0 text-[10px] font-display uppercase tracking-[0.4em] text-pixel-petal/60">
                    <tr>
                      <th className="p-4">Rank</th>
                      <th className="p-4">Team</th>
                      <th className="p-4 text-right">Score</th>
                      <th className="p-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-pixel-petal divide-y divide-[#2e0a4b]">
                    {leaderboard.map((entry, index) => (
                      <tr
                        key={entry.name}
                        className={`${
                          index === 0
                            ? 'bg-pixel-coin/20 text-pixel-coin'
                            : 'hover:bg-[#2d0a46]/70'
                        }`}
                      >
                        <td className="p-4 font-mono text-pixel-coin flex items-center gap-2">
                          {index === 0 ? (
                            <Crown className="w-4 h-4 text-pixel-coin fill-pixel-coin" />
                          ) : (
                            <PixelCoin />
                          )}
                          {index + 1}
                        </td>
                        <td className="p-4 font-display text-sm">{entry.name}</td>
                        <td className="p-4 text-right font-mono text-pixel-coin text-lg">
                          {entry.score || 0}
                        </td>
                        <td className="p-4 text-center">
                          <span
                            className={`text-[10px] font-display uppercase tracking-[0.3em] px-2 py-1 rounded ${
                              entry.status === 'won'
                                ? 'bg-pixel-coin/30 text-pixel-coin'
                                : entry.status === 'lost'
                                  ? 'bg-pixel-pop/30 text-pixel-pop'
                                  : 'bg-pixel-royal/30 text-pixel-petal'
                            }`}
                          >
                            {entry.status || 'pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {!selectedTournamentId && (
            <div className="text-center py-12 text-pixel-petal/60 font-display text-sm tracking-[0.4em]">
              Select a tournament to view the leaderboard
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;

