import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0a0a0a',
        surface: '#111111',
        border: 'rgba(255,255,255,0.07)',
        border2: 'rgba(255,255,255,0.12)',
        text: '#f0ede8',
        muted: '#666',
        muted2: '#444',
        accent: '#c8f060',
        blue: '#4f9eff',
        amber: '#f0a030',
        coral: '#ff6b4a',
        teal: '#2dd4a0',
        pink: '#e06090',
        gold: '#d4a843',
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        mono: ['DM Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
