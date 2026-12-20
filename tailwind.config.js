/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0D0C0B',
        alabaster: '#F6F3EE',
        espresso: '#1B1917',
        ivory: '#FAF8F5',
        gold: { DEFAULT: '#D4AF6A', glow: '#E8C988', deep: '#9C7A3C' },
        copper: '#B86B43',
        sage: '#4E6B5C',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Playfair Display"', 'Amiri', 'serif'],
        serifalt: ['"Playfair Display"', 'serif'],
        sans: ['Inter', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        arabic: ['"IBM Plex Sans Arabic"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 28px rgba(232,201,136,.35), 0 0 2px rgba(232,201,136,.9)',
      },
    },
  },
  plugins: [],
}
