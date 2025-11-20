/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Space Grotesk', 'var(--font-sans)', 'system-ui', 'sans-serif'],
        sans: ['Space Grotesk', 'var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        neon: '0 10px 25px rgba(15, 23, 42, 0.35)',
      },
    },
  },
  plugins: [],
}

