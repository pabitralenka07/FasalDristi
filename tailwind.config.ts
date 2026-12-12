/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    // 8px baseline spacing scale (with 0.5 = 4px for fine hairlines)
    spacing: {
      '0': '0px',
      '0.5': '4px',
      '1': '8px',
      '2': '16px',
      '3': '24px',
      '4': '32px',
      '5': '40px',
      '6': '48px',
      '7': '56px',
      '8': '64px',
      '9': '72px',
      '10': '80px',
      '12': '96px',
      '16': '128px',
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1E5631',
          dark: '#143D22',
          light: '#2E7D47',
          soft: '#DFECE2',
        },
        background: {
          DEFAULT: '#F2E9D8',
          card: '#FBF6EC',
          muted: '#E6DAC3',
        },
        text: {
          DEFAULT: '#18291E',
          muted: '#46594B',
        },
        verdict: {
          hold: {
            DEFAULT: '#1E5631',
            bg: '#DFECE2',
            text: '#143D22',
          },
          sell: {
            DEFAULT: '#C2410C',
            bg: '#FBECE5',
            text: '#7C2D12',
          },
          neutral: {
            DEFAULT: '#9A6700',
            bg: '#F4E4C1',
            text: '#5C3D00',
          },
        },
      },
      fontFamily: {
        sans: [
          '"Anek Latin"',
          '"Anek Odia"',
          '"Inter"',
          '"Noto Sans Oriya"',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'sans-serif',
        ],
        odia: [
          '"Anek Odia"',
          '"Anek Latin"',
          '"Noto Sans Oriya"',
          '"Inter"',
          'system-ui',
          'sans-serif',
        ],
      },
      fontSize: {
        base: ['16px', { lineHeight: '24px' }],
      },
      borderRadius: {
        xl: '0.75rem',
        card: '0.75rem',
      },
    },
  },
  plugins: [],
};
