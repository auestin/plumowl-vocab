/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Nunito"',
          '"Noto Sans TC"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Rounded"',
          '"Segoe UI"',
          'sans-serif',
        ],
      },
      colors: {
        owl: {
          50: '#FAF5FF',
          100: '#F3E8FF',
          200: '#E9D5FF',
          300: '#D8B4FE',
          400: '#C084FC',
          500: '#A855F7',
          600: '#9333EA',
          700: '#7E22CE',
          800: '#6B21A8',
          900: '#581C87',
        },
        duo: {
          green: '#58CC02',
          greenDark: '#46A302',
          blue: '#1CB0F6',
          blueDark: '#1899D6',
          red: '#FF4B4B',
          redDark: '#EA2B2B',
          orange: '#FF9600',
          orangeDark: '#E58000',
          yellow: '#FFC800',
          yellowDark: '#E5B400',
          purple: '#9333EA',
          purpleDark: '#7322BE',
        },
      },
      boxShadow: {
        'duo-purple': '0 4px 0 0 #6B21A8',
        'duo-green': '0 4px 0 0 #46A302',
        'duo-blue': '0 4px 0 0 #1899D6',
        'duo-red': '0 4px 0 0 #DC2626',
        'duo-orange': '0 4px 0 0 #D97706',
        'duo-gray': '0 4px 0 0 #CBD5E1',
        'duo-dark': '0 4px 0 0 #1E1B2E',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pop: {
          '0%': { transform: 'scale(0.92)' },
          '50%': { transform: 'scale(1.05)' },
          '100%': { transform: 'scale(1)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
      },
      animation: {
        float: 'float 3s ease-in-out infinite',
        pop: 'pop 0.28s ease-out',
        wiggle: 'wiggle 0.4s ease-in-out 2',
      },
    },
  },
  plugins: [],
};
