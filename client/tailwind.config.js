/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0a1628',
          900: '#0f2138',
          800: '#16304f',
          700: '#1e3f63',
        },
        teal: {
          600: '#0d9488',
          500: '#14b8a6',
          400: '#2dd4bf',
        },
        amber: {
          500: '#f59e0b',
          400: '#fbbf24',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
