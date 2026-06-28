/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#f0f4ff',
          100: '#dce7ff',
          200: '#bdd1ff',
          300: '#90afff',
          400: '#5c84ff',
          500: '#3a5cff',
          600: '#2138f5',
          700: '#1a27e1',
          800: '#1c23b6',
          900: '#1c238f',
        },
        accent: {
          50:  '#fdf3f3',
          100: '#fbe8e8',
          200: '#f8d4d4',
          300: '#f2aaaa',
          400: '#e97878',
          500: '#dc4f4f',
          600: '#c93030',
          700: '#a82424',
        },
        sage: {
          50:  '#f0faf5',
          100: '#dcf2e7',
          200: '#bae5d1',
          300: '#88cdb0',
          400: '#53b088',
          500: '#2f9368',
        },
        neutral: {
          50:  '#f8f9fc',
          100: '#f1f3f9',
          200: '#e4e8f2',
          300: '#ccd2e3',
          400: '#9aa3be',
          500: '#6b758f',
          600: '#4c5570',
          700: '#343d5a',
          800: '#222843',
          900: '#141930',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px 0 rgba(58,92,255,0.07)',
        card: '0 4px 24px 0 rgba(20,25,48,0.08)',
        glow: '0 0 0 3px rgba(58,92,255,0.15)',
      },
      borderRadius: {
        xl2: '1.25rem',
        xl3: '1.5rem',
      },
    },
  },
  plugins: [],
};
