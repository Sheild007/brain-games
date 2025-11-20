import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Game from './pages/Game';
import Tournament from './pages/Tournament';
import Leaderboard from './pages/Leaderboard';

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Game />} />
      <Route path="/tournament" element={<Tournament />} />
      <Route path="/leaderboard" element={<Leaderboard />} />
    </Routes>
  );
};

export default App;
