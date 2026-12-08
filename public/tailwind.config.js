/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'saas-dark': '#0f172a',
        'saas-card': '#1e293b',
        'saas-border': '#334155',
        'saas-accent': '#3b82f6',
        'saas-text': '#f8fafc',
        'saas-muted': '#94a3b8',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
