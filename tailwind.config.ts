import type { Config } from 'tailwindcss';

// DeepWorkDesk is dark by design. The screen is meant to fade into the
// background while you work, so almost everything is quiet greys and the accent
// blue only shows up on the things that matter, the timer ring and the primary
// action. Colours live here and mirror the CSS variables in app/globals.css so
// each shade has one source of truth.
const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0C1015',
        surface: '#151A20',
        border: '#252D38',
        ink: '#E8EFF5',
        muted: '#8A9AB0',
        // The two modes of the app.
        focus: '#0EA5E9',
        rest: '#22C55E',
        timerbg: '#1E2A38',
        // Focus rating scale.
        high: '#22C55E',
        mid: '#F59E0B',
        low: '#EF4444',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
