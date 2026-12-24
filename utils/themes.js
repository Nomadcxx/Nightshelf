/**
 * The single source of truth for Nightshelf's themes.
 *
 * Each theme names a handful of key colours. Every Material 3 colour role the
 * app paints with (surface containers, primary and its container, outlines and
 * so on) is derived from those by materialRoles(), so a new theme cannot ship
 * with a role missing or copied from another theme.
 *
 * The CSS in assets/tailwind.css is GENERATED from this file by
 * scripts/generate-theme-css.js. Do not hand-edit the generated block; change
 * the values here and re-run it. tests/themes.test.js fails if the committed
 * CSS has drifted, or if any theme's roles break WCAG AA.
 *
 * Roles are derived in OKLCH and written out as sRGB triplets, because
 * tailwind.config.js composes them as `rgb(var(--md-x) / <alpha-value>)` and
 * minSdk 24 allows WebViews that predate the oklch() function.
 */

export const DEFAULT_THEME = 'night'

/** OKLCH lightness each container step adds to the canvas. */
const SURFACE_STEPS = { lowest: -0.03, low: 0.025, container: 0.05, high: 0.085, highest: 0.125 }

const KEY_COLORS = {
  night: {
    label: 'Night',
    stringKey: 'LabelThemeNight',
    description: 'Deep navy with lilac',
    canvas: [33, 35, 55],
    ink: [235, 238, 250],
    primary: [164, 140, 242],
    tertiary: [4, 209, 249],
    success: [55, 244, 153],
    warning: [247, 198, 127],
    error: [241, 108, 117]
  },
  black: {
    label: 'Black',
    stringKey: 'LabelThemeBlack',
    description: 'Pure black, for OLED screens',
    canvas: [0, 0, 0],
    // Black has no hue of its own to tint the containers with.
    tint: [18, 17, 28],
    // A step of 0.025 above zero is indistinguishable from off.
    surfaceSteps: { lowest: 0, low: 0.16, container: 0.185, high: 0.225, highest: 0.27 },
    ink: [231, 231, 237],
    primary: [178, 151, 252],
    tertiary: [55, 210, 242],
    success: [51, 245, 160],
    warning: [252, 190, 98],
    error: [249, 111, 116]
  }
}

export function toOklch(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(A, B), h: Math.atan2(B, A) }
}

/** Back to sRGB, giving up chroma rather than hue when a colour is out of gamut. */
function toRgb({ l, c, h }) {
  for (let chroma = c; ; chroma -= 0.005) {
    const A = Math.max(0, chroma) * Math.cos(h)
    const B = Math.max(0, chroma) * Math.sin(h)
    const L = Math.pow(l + 0.3963377774 * A + 0.2158037573 * B, 3)
    const M = Math.pow(l - 0.1055613458 * A - 0.0638541728 * B, 3)
    const S = Math.pow(l - 0.0894841775 * A - 1.291485548 * B, 3)
    const linear = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S]
    if (chroma > 0 && linear.some((v) => v < -0.0005 || v > 1.0005)) continue
    return linear.map((v) => {
      const x = Math.min(1, Math.max(0, v))
      return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055))
    })
  }
}

/** A colour with its hue kept and its lightness and chroma restated. */
export function tone(rgb, l, maxChroma = 1) {
  const { c, h } = toOklch(rgb)
  return toRgb({ l, c: Math.min(c, maxChroma), h })
}

function atLeast(rgb, minLightness) {
  const { l, c, h } = toOklch(rgb)
  return l >= minLightness ? rgb : toRgb({ l: minLightness, c, h })
}

/** Derive the Material 3 dark-scheme roles from a theme's key colours. */
export function materialRoles(key) {
  const steps = key.surfaceSteps || SURFACE_STEPS
  const tint = key.tint || key.canvas
  const base = toOklch(key.canvas).l
  const surfaceAt = (step) => tone(tint, Math.max(0, base + step), 0.04)
  const highest = base + steps.highest

  const accent = (rgb) => ({
    main: atLeast(rgb, 0.78),
    on: tone(rgb, 0.22, 0.06),
    container: tone(rgb, Math.max(0.36, highest + 0.03), 0.1),
    onContainer: tone(rgb, 0.92, 0.05)
  })
  // A quieter partner to the accent; a cover gives it the main colour, so it never muddies.
  const secondary = key.secondary || key.primary
  const primary = accent(key.primary)
  const tertiary = accent(key.tertiary)
  const error = accent(key.error)

  return {
    surface: key.canvas,
    'surface-container-lowest': surfaceAt(steps.lowest),
    'surface-container-low': surfaceAt(steps.low),
    'surface-container': surfaceAt(steps.container),
    'surface-container-high': surfaceAt(steps.high),
    'surface-container-highest': surfaceAt(steps.highest),
    'on-surface': key.ink,
    // Both follow the surfaces up, so they hold their contrast on a lighter ground.
    'on-surface-variant': tone(tint, Math.max(0.8, highest + 0.42), 0.02),
    outline: tone(tint, Math.max(0.66, base + 0.32), 0.025),
    'outline-variant': tone(tint, highest + 0.07, 0.03),
    primary: primary.main,
    'on-primary': primary.on,
    'primary-container': primary.container,
    'on-primary-container': primary.onContainer,
    'secondary-container': tone(secondary, Math.max(0.33, highest + 0.03), 0.045),
    'on-secondary-container': tone(secondary, 0.93, 0.03),
    tertiary: tertiary.main,
    'on-tertiary': tertiary.on,
    'tertiary-container': tertiary.container,
    'on-tertiary-container': tertiary.onContainer,
    error: error.main,
    'on-error': error.on,
    'error-container': error.container,
    'on-error-container': error.onContainer,
    'inverse-surface': tone(tint, 0.92, 0.01),
    'inverse-on-surface': tone(tint, 0.27, 0.02),
    success: key.success,
    warning: key.warning
  }
}

export const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

export const THEMES = Object.fromEntries(
  Object.entries(KEY_COLORS).map(([id, key]) => [
    id,
    {
      id,
      label: key.label,
      stringKey: key.stringKey,
      description: key.description,
      // The canvas, so the system bar can never be left in another theme's colour.
      statusBar: toHex(key.canvas),
      roles: materialRoles(key)
    }
  ])
)

export const THEME_IDS = Object.keys(THEMES)

/**
 * Normalise a stored theme id.
 *
 * 'dark' and 'light' are upstream Audiobookshelf values; 'terminal', 'graphite'
 * and 'ember' shipped in earlier Nightshelf versions. All of them, and anything
 * unrecognised, land on the default rather than leaving the app with no palette.
 */
export function migrateTheme(theme) {
  if (theme && Object.prototype.hasOwnProperty.call(THEMES, theme)) return theme
  return DEFAULT_THEME
}
