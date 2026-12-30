/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#061121',
          900: '#0B1F3A',
          800: '#102A4C',
          700: '#173A68',
        },
        ocean: {
          500: '#0D6EFD',
          600: '#0F52BA',
          700: '#0A3E91',
        },
        turquoise: {
          400: '#22D3EE',
          500: '#00B8D9',
          600: '#0891B2',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 30px rgba(11, 31, 58, 0.08)',
        elevated: '0 20px 50px -12px rgba(11, 31, 58, 0.22)',
      },
    },
  },
  plugins: [],
}
