/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        medical: {
          blue: '#0877C9',
          blueDark: '#065A99',
          blueLight: '#E8F4FD',
          green: '#16A36A',
          greenDark: '#118053',
          greenLight: '#E7F8F0',
          bg: '#F5F8FC',
        },
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
