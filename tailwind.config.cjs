module.exports = { content: ['./*.tsx','./src/**/*.{ts,tsx}'],

        theme: {
          extend: {
            colors: {
              ocean: { ...require('tailwindcss/colors').sky,
                300: '#4fd1c5',
                500: '#0ea5e9',
                800: '#0369a1',
                900: '#0c4a6e',
              },
              sand: '#fef3c7',
              coral: '#fb7185',
            },
            fontFamily: {
              sans: ['Varela Round', 'ui-rounded', 'system-ui', 'sans-serif'],
            },
            animation: {
              'float': 'float 3s ease-in-out infinite',
              'bounce-gentle': 'bounce-gentle 2s infinite',
              'swim-across': 'swim-across 3s linear forwards',
              'bubble-rise': 'bubble-rise 2s ease-in infinite',
            },
            keyframes: {
              float: {
                '0%, 100%': { transform: 'translateY(0)' },
                '50%': { transform: 'translateY(-10px)' },
              },
              'bounce-gentle': {
                '0%, 100%': { transform: 'translateY(-5%)', animationTimingFunction: 'cubic-bezier(0.8, 0, 1, 1)' },
                '50%': { transform: 'translateY(0)', animationTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)' },
              },
              'swim-across': {
                '0%': { transform: 'translateX(-120%) rotate(-5deg)' },
                '25%': { transform: 'translateX(-50%) rotate(5deg)' },
                '50%': { transform: 'translateX(0%) rotate(-5deg) scale(1.1)' },
                '75%': { transform: 'translateX(50%) rotate(5deg)' },
                '100%': { transform: 'translateX(120%) rotate(-5deg)' },
              },
              'bubble-rise': {
                '0%': { transform: 'translateY(0) scale(0.5)', opacity: '0' },
                '50%': { opacity: '1' },
                '100%': { transform: 'translateY(-100px) scale(1.5)', opacity: '0' },
              }
            }
          },
        },
      }
    