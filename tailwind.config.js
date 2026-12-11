/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/components/ExitIntentPopup.tsx',
    './src/components/ContactAuditModal.tsx',
    './src/components/slide-action-button.tsx',
    './src/components/popup-icons.tsx',
  ],
  important: '.cx-popup-scope',
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        codnestx: {
          navy: '#060821',
          blue: '#1998DC',
          deep: '#0170BA',
          surface: '#F6FAFE',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
