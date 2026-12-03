import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/app/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'var(--font-geist-sans)',
          'Geist',
          '-apple-system',
          'BlinkMacSystemFont',
          'PingFang SC',
          'Hiragino Sans GB',
          'Microsoft YaHei',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'var(--font-geist-mono)',
          'Geist Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      colors: {
        primary: {
          DEFAULT: '#171717',
          foreground: '#ffffff',
          dark: '#000000',
          soft: '#f2f2f2',
        },
        'on-primary': '#ffffff',
        ink: '#171717',
        body: '#4d4d4d',
        mute: '#8f8f8f',
        muted: '#8f8f8f',
        faint: '#a1a1a1',
        hairline: '#ebebeb',
        'hairline-soft': '#f2f2f2',
        canvas: '#fafafa',
        'canvas-elevated': '#ffffff',
        link: {
          DEFAULT: '#0070f3',
          deep: '#0761d1',
          soft: '#d3e5ff',
        },
        error: {
          DEFAULT: '#ee0000',
          deep: '#c50000',
          soft: '#fff0f0',
        },
        warning: {
          DEFAULT: '#f5a623',
          soft: '#ffefcf',
          deep: '#ab570a',
        },
        violet: {
          DEFAULT: '#7928ca',
          soft: '#d8ccf1',
        },
        cyan: {
          DEFAULT: '#50e3c2',
          soft: '#aaffec',
        },
        pink: '#ff0080',
        magenta: '#eb367f',
        border: 'hsl(var(--border))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        destructive: 'hsl(var(--destructive))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        sm: '6px',
        md: '12px',
        lg: '16px',
        'pill-category': '64px',
        pill: '100px',
      },
      boxShadow: {
        whisper: '0px 1px 1px rgba(0, 0, 0, 0.04)',
        floating: '0px 2px 2px rgba(0, 0, 0, 0.04), 0px 8px 16px -4px rgba(0, 0, 0, 0.08)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
