import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        felt: {
          DEFAULT: '#1a3a2a',
          dark: '#0f2218',
          light: '#254a36',
        },
        gold: {
          DEFAULT: '#d4af37',
          light: '#e8c84a',
          dark: '#b8942e',
          muted: 'rgba(212, 175, 55, 0.15)',
        },
        night: {
          DEFAULT: '#0d1117',
          light: '#161b22',
          lighter: '#1c2333',
        },
      },
      fontFamily: {
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
        body: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'card-flip': {
          '0%': { transform: 'rotateY(180deg)', opacity: '0' },
          '50%': { opacity: '1' },
          '100%': { transform: 'rotateY(0deg)', opacity: '1' },
        },
        'scale-pop': {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.3)' },
          '100%': { transform: 'scale(1)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-suit': {
          '0%, 100%': { opacity: '0.3', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(1.1)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'glow': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(212, 175, 55, 0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(212, 175, 55, 0.6)' },
        },
      },
      animation: {
        'card-flip': 'card-flip 0.6s ease-out forwards',
        'scale-pop': 'scale-pop 0.3s ease-out',
        'fade-up': 'fade-up 0.4s ease-out forwards',
        'pulse-suit': 'pulse-suit 2s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'glow': 'glow 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;
