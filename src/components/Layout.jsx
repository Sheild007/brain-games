import React from 'react';
import gdgLogo from '../assets/GDG logo.svg';
import skylineSvg from '../assets/2.svg';

export const PixelBackdrop = () => (
  <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
    <div className="absolute top-6 left-6 w-32 h-16 rounded-sm bg-gradient-to-br from-pixel-pop to-pixel-coin opacity-80 pixel-cloud" />
    <div className="absolute top-10 right-12 w-40 h-20 rounded-sm bg-gradient-to-br from-pixel-lilac to-pixel-petal opacity-70 pixel-cloud" />
    <div className="absolute top-1/4 right-10 w-6 h-40 bg-gradient-to-b from-pixel-coin to-pixel-neon shadow-[0_0_20px_rgba(255,209,0,0.45)] pixel-grid" />
    <div className="absolute top-1/3 left-16 w-8 h-44 bg-gradient-to-b from-pixel-pop to-pixel-void shadow-[0_0_20px_rgba(254,149,246,0.45)] pixel-grid" />
  </div>
);

export const PixelGround = () => (
  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 z-0">
    <div className="h-1/2 pixel-bricks border-t-4 border-pixel-void" />
    <div className="relative h-1/2 bg-gradient-to-b from-pixel-coin to-pixel-glow">
      <div className="absolute inset-0 pixel-grid opacity-40" />
      <div className="absolute inset-x-0 -top-3 h-3 bg-pixel-pop shadow-[0_-6px_0_#8d23e6]" />
    </div>
  </div>
);

export const CornerEmblems = () => (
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
      className="absolute top-2 right-8 w-48 max-w-[60vw] drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]"
      loading="lazy"
    />
  </div>
);

export const PixelHeart = ({ filled }) => (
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

export const PixelCoin = () => (
  <div className="w-4 h-4 bg-pixel-coin rounded-full border-2 border-pixel-glow shadow-[0_0_8px_rgba(255,223,117,0.8)]" />
);

