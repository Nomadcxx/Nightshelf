import { materialRoles, toOklch, tone } from '@/utils/themes'

/**
 * Two Material schemes from one cover: the "field" the artwork sits on, and the
 * darker "deck" the controls sit on. Both share one accent.
 *
 * A cover supplies hue and richness only. Lightness is always set here, so text
 * and controls stay readable whatever the artwork looks like;
 * tests/coverScheme.test.js holds that to WCAG AA.
 */

/** Below this a colour reads as grey and its hue is noise. */
const GREY = 0.025

const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

/**
 * The cover's main colour and its best accent, from RGBA pixels.
 * Returns null when there is nothing opaque to read.
 */
export function coverKeyColors(pixels) {
  const hues = Array.from({ length: 18 }, () => ({ weight: 0, vivid: 0, r: 0, g: 0, b: 0, best: null, bestChroma: 0 }))
  let count = 0
  let coloured = 0
  const mean = [0, 0, 0]

  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue
    const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]]
    count++
    mean[0] += rgb[0]
    mean[1] += rgb[1]
    mean[2] += rgb[2]

    const { l, c, h } = toOklch(rgb)
    if (c < GREY) continue
    coloured++
    const bin = hues[Math.floor((((h / (2 * Math.PI)) % 1) + 1) * hues.length) % hues.length]
    bin.weight++
    bin.r += rgb[0]
    bin.g += rgb[1]
    bin.b += rgb[2]
    // Bright and saturated is what reads as an accent.
    bin.vivid += c * l
    if (c * l > bin.bestChroma) {
      bin.bestChroma = c * l
      bin.best = rgb
    }
  }
  if (!count) return null

  const average = mean.map((v) => Math.round(v / count))
  const main = hues.reduce((a, b) => (b.weight > a.weight ? b : a))
  // A cover that is nearly all black or white has no colour to take a field from.
  const field = coloured / count > 0.2 ? [main.r, main.g, main.b].map((v) => Math.round(v / main.weight)) : average

  // The accent comes from another part of the wheel when the cover has one with
  // enough of it to notice; otherwise from the field's own hue.
  const other = hues.filter((bin) => bin !== main && bin.weight / count > 0.015).reduce((a, b) => (b.vivid > (a?.vivid || 0) ? b : a), null)
  const accent = other && other.vivid / count > 0.004 ? other.best : main.best
  return { field, accent: accent || null }
}

/**
 * @param {{field: number[], accent: number[]|null}} key from coverKeyColors
 * @param {{primary: number[], tertiary: number[], error: number[], success: number[], warning: number[], surface: number[]}} theme
 *        the active theme's roles, for colours a cover does not decide
 */
export function coverScheme(key, theme) {
  const { l, c } = toOklch(key.field)
  const grey = c < GREY
  const accent = key.accent ? tone(key.accent, clamp(toOklch(key.accent).l, 0.8, 0.9), 0.16) : theme.primary
  const shared = { ink: [250, 247, 242], secondary: tone(key.field, l, grey ? 0.01 : 1), primary: accent, tertiary: accent, success: accent, warning: theme.warning, error: theme.error }

  const fieldColor = tone(key.field, clamp(l, 0.27, 0.35), grey ? 0.01 : 0.11)
  // On the black theme the lower half stays off, which is what that theme is for.
  const isBlack = theme.surface.every((v) => v === 0)
  const deckColor = isBlack ? theme.surface : tone(key.field, 0.215, grey ? 0.006 : 0.045)

  return {
    field: materialRoles({ ...shared, canvas: fieldColor }),
    deck: materialRoles({
      ...shared,
      canvas: deckColor,
      tint: tone(key.field, 0.3, grey ? 0.006 : 0.05),
      ...(isBlack ? { surfaceSteps: { lowest: 0, low: 0.16, container: 0.185, high: 0.225, highest: 0.27 } } : null)
    })
  }
}

/** Roles as an inline style, so everything inside an element is painted with them. */
export function schemeVars(roles) {
  if (!roles) return null
  const vars = { color: 'rgb(var(--md-on-surface))' }
  for (const [name, rgb] of Object.entries(roles)) vars[`--md-${name}`] = rgb.join(' ')
  return vars
}
