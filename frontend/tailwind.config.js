/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        medical: {
          darkest: '#080d1a',
          darker: '#0d1527',
          dark: '#131e36',
          card: '#16223d',
          border: '#1f3056',
          borderLight: '#2b4170',
          cyan: '#00d2eb',
          cyanGlow: '#00d2eb33',
          blue: '#2563eb',
          light: '#f1f5f9',
          muted: '#94a3b8',
          accent: '#06b6d4',
          alert: '#f59e0b',
          danger: '#ef4444',
          success: '#10b981',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      }
    },
  },
  plugins: [],
}

