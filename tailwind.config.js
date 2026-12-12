/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1f4e79',
          800: '#0b2e4a',
          900: '#051626',
        },
        steel: {
          DEFAULT: '#475569',
          50: '#eef2f6',
        },
        gold: {
          DEFAULT: '#d4a017',
          50: '#fdf8e8',
          200: '#faefc5',
          700: '#8e6b0e',
        },
        success: {
          DEFAULT: '#1e7a3a',
          50: '#e8f5ec',
          200: '#8fd0a6',
        },
        warning: {
          DEFAULT: '#b45309',
        },
        danger: {
          DEFAULT: '#b91c1c',
        },
        muted: '#eef2f6',
        background: '#f5f7fa',
        'text-primary': '#0f172a',
        'text-secondary': '#475569',
      },
      fontFamily: {
        heading: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '8px',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out',
      },
    },
  },
  plugins: [],
}
