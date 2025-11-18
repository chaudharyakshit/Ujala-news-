/***** Tailwind Config *****/
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    screens: {
      phone: { max: '600px' },
      tablet: { min: '601px', max: '1024px' },
      laptop: { min: '1025px', max: '1366px' },
      desktop: { min: '1367px', max: '1920px' },
      ultra: { min: '1921px' },
      // keep Tailwind defaults too
      sm: '640px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1536px',
    },
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'Noto Sans', 'Apple Color Emoji', 'Segoe UI Emoji'],
        serif: ['Merriweather', 'Georgia', 'ui-serif', 'serif'],
      },
      colors: {
        primary: '#9E1B21', // brand red
        accent: '#FFCC00', // AJ gold accent
      },
    },
  },
  plugins: [],
};
