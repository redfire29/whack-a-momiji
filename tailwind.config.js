/** @type {import('tailwindcss').Config} */
const plugin = require('tailwindcss/plugin')

module.exports = {
  content: [],
  darkMode: 'class',
  theme: {
    extend: {
      screens: {},
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
      },
      keyframes: {},
    },
  },
  plugins: [
    plugin(({ addVariant }) => {
      addVariant("js", ".js &");
      addVariant("nojs", ".no-js &");
    }),
  ],
}

