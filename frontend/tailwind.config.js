/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#0B0F17',
          surface: '#111827',
          elevated: '#161F30',
        },
        dossier: {
          border: '#1F2937',
          borderHover: '#374151',
          text: '#F3F4F6',
          muted: '#9CA3AF',
          dim: '#6B7280',
        },
        amber: {
          dossier: '#D97706',
          glow: '#F59E0B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        dossier: '0 0 0 1px #1F2937, 0 12px 32px -12px rgba(0, 0, 0, 0.75)',
        amberGlow: '0 0 24px -8px rgba(245, 158, 11, 0.35)',
      },
      backgroundImage: {
        'grid-subtle':
          'linear-gradient(to right, rgba(31, 41, 55, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(31, 41, 55, 0.35) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid-subtle': '40px 40px',
      },
    },
  },
  plugins: [],
};
