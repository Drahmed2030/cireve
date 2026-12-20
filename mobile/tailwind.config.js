/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0F1115', alabaster: '#F6F3EE', ivory: '#FAF8F5',
        gold: { DEFAULT: '#D4AF6A', glow: '#E8C988', deep: '#9C7A3C' }, sage: '#4E6B5C',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Amiri', 'serif'],
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
