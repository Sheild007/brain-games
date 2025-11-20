/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Press Start 2P"', '"Arcade Gamer"', 'var(--font-display)', 'cursive'],
        body: ['Lora', '"VT323"', 'var(--font-body)', 'serif'],
        mono: ['"VT323"', 'var(--font-mono)', 'monospace'],
        pixel: ['"Press Start 2P"', '"VT323"', 'monospace'],
      },
      boxShadow: {
        neon: '0 10px 25px rgba(15, 23, 42, 0.35)',
        'pixel-glow': '0 0 25px rgba(173, 102, 235, 0.65)',
        'pixel-panel': '0 12px 0 #3b0f73, 0 16px 25px rgba(0,0,0,0.55)',
      },
      colors: {
        pixel: {
          dusk: '#491c5b',
          blush: '#ad66eb',
          petal: '#e7bfe4',
          neon: '#8d23e6',
          abyss: '#3b0f73',
          royal: '#6141ac',
          void: '#550197',
          lilac: '#9e73f1',
          pop: '#fe95f6',
          coin: '#ffd100',
          glow: '#fedf75',
        },
      },
    },
  },
  plugins: [],
}

