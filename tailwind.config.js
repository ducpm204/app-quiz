const tokens = [
  'bg',
  'surface',
  'soft',
  'ink',
  'muted',
  'border',
  'primary',
  'primary-soft',
  'jade',
  'jade-soft',
  'gold',
  'gold-soft',
  'danger',
  'on-primary',
  'nav',
];

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: Object.fromEntries(tokens.map((name) => [name, `rgb(var(--c-${name}) / <alpha-value>)`])),
      fontFamily: {
        body: ['ManropeMedium'],
        'body-bold': ['ManropeBold'],
        display: ['ManropeExtraBold'],
      },
      borderRadius: {
        base: '6px',
        md: '6px',
        lg: '8px',
        xl: '8px',
      },
    },
  },
  plugins: [],
};
