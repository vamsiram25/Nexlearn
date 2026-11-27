/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fdf2f4',
          100: '#fbe4e8',
          200: '#f7ccd5',
          300: '#f0a4b4',
          400: '#e5708a',
          500: '#d44265',
          600: '#b82348',
          700: '#991538',
          800: '#800020', // Classic Rich Maroon
          900: '#66001a',
          950: '#3d000f',
        },
        maroon: {
          50: '#fff1f3',
          100: '#ffe4e8',
          200: '#fecdd6',
          300: '#fea3b4',
          400: '#fd6e88',
          500: '#f43f63',
          600: '#e11d48',
          700: '#be123c',
          800: '#800020',
          900: '#67001a',
          950: '#430010',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        cowtail: ['"CowtailBrush"', 'cursive', 'sans-serif'],
      },
      boxShadow: {
        'maroon-sm': '0 2px 8px -2px rgba(128, 0, 32, 0.15)',
        'maroon-md': '0 8px 24px -4px rgba(128, 0, 32, 0.20)',
        'maroon-lg': '0 16px 36px -6px rgba(128, 0, 32, 0.25)',
        'maroon-xl': '0 24px 50px -8px rgba(128, 0, 32, 0.35)',
      },
    },
  },
  plugins: [],
};
