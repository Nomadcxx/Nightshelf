const defaultTheme = require('tailwindcss/defaultTheme')

const role = (name) => `rgb(var(--md-${name}) / <alpha-value>)`

// Material 3 colour roles, defined per theme in utils/themes.js and redefined on
// cover-coloured surfaces by utils/coverScheme.js.
const ROLES = [
  'surface',
  'surface-container-lowest',
  'surface-container-low',
  'surface-container',
  'surface-container-high',
  'surface-container-highest',
  'on-surface',
  'on-surface-variant',
  'outline',
  'outline-variant',
  'primary',
  'on-primary',
  'primary-container',
  'on-primary-container',
  'secondary-container',
  'on-secondary-container',
  'tertiary',
  'on-tertiary',
  'tertiary-container',
  'on-tertiary-container',
  'error',
  'on-error',
  'error-container',
  'on-error-container',
  'inverse-surface',
  'inverse-on-surface',
  'warning'
]

module.exports = {
  content: ['components/**/*.vue', 'layouts/**/*.vue', 'pages/**/*.vue', 'mixins/**/*.js', 'plugins/**/*.js'],
  theme: {
    extend: {
      screens: {
        short: { raw: '(max-height: 500px)' }
      },
      colors: {
        ...Object.fromEntries(ROLES.map((name) => [name, role(name)])),
        // Upstream Audiobookshelf's names, kept so its components still merge cleanly.
        bg: role('surface'),
        'bg-hover': role('surface-container-high'),
        fg: role('on-surface'),
        'fg-muted': role('on-surface-variant'),
        secondary: role('surface-container'),
        border: role('outline-variant'),
        accent: role('primary'),
        info: role('tertiary'),
        success: role('primary')
      },
      borderRadius: {
        DEFAULT: '8px',
        md: '12px',
        lg: '20px',
        xl: '28px',
        '3xl': '28px'
      },
      cursor: {
        none: 'none'
      },
      fontFamily: {
        sans: ['Figtree', ...defaultTheme.fontFamily.sans]
      },
      fontSize: {
        '1.5xl': '1.375rem'
      },
      spacing: {
        18: '4.5rem'
      },
      maxWidth: {
        24: '6rem'
      },
      minWidth: {
        4: '1rem',
        8: '2rem',
        10: '2.5rem',
        12: '3rem',
        16: '4rem'
      },
      minHeight: {
        12: '3rem',
        14: '3.5rem',
        16: '4rem'
      }
    }
  },
  plugins: []
}
