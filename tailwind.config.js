// Every colour reads a CSS variable from src/styles/tokens.css.
// To re-theme the app, edit that file only.
const channel = (name) => `rgb(var(--color-${name}) / <alpha-value>)`
const solid = (name) => `var(--color-${name})`

const status = (name) => ({
  DEFAULT: channel(name),
  soft: solid(`${name}-soft`),
  strong: solid(`${name}-strong`),
})

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['var(--font-sans)'] },
      colors: {
        accent: { ...status('accent'), tint: solid('accent-tint') },
        success: status('success'),
        warning: status('warning'),
        info: status('info'),
        danger: status('danger'),
        canvas: channel('canvas'),
        shell: channel('shell'),
        surface: channel('surface'),
        ink: channel('ink'),
        subtle: channel('subtle'),
        muted: channel('muted'),
        line: channel('line'),
        track: channel('track'),
      },
      borderRadius: { shell: '36px', card: '28px' },
      boxShadow: { shell: '0 30px 60px -30px rgb(16 24 32 / 0.25)' },
    },
  },
  plugins: [],
}
