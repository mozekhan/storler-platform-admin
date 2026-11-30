/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Admin uses a distinct color palette (slate/indigo) to visually
        // separate it from the Enterprise dashboard (purple)
        primary: {
          DEFAULT: '#4f46e5',
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#4f46e5',
          600: '#4338ca',
          700: '#3730a3',
        },
        success: '#16a34a',
        warning: '#ea580c',
        error: '#dc2626',
        danger: '#dc2626',
      },
    },
  },
  plugins: [],
};