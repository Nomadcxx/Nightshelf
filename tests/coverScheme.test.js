const test = require('node:test')
const assert = require('node:assert/strict')
const { loadRegistry } = require('../scripts/generate-theme-css.js')
const loadModule = require('./loadModule')

const themes = loadRegistry()
const { coverKeyColors, coverScheme } = loadModule('utils/coverScheme.js', { '@/utils/themes': themes })

const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}
const pixels = (...colors) => colors.flatMap(([rgb, count]) => Array.from({ length: count }, () => [...rgb, 255]).flat())

test('text and controls are readable on any cover, in every theme', () => {
  const steps = [0, 51, 102, 153, 204, 255]
  const failures = []
  for (const id of themes.THEME_IDS) {
    const roles = themes.THEMES[id].roles
    for (const r of steps) for (const g of steps) for (const b of steps) {
      const field = [r, g, b]
      for (const accent of [null, field, [255, 0, 0], [0, 0, 255], [255, 255, 0]]) {
        const scheme = coverScheme({ field, accent }, roles)
        for (const part of ['field', 'deck']) {
          const c = scheme[part]
          for (const [ink, paper, least] of [
            ['on-surface', 'surface', 4.5], ['on-surface-variant', 'surface', 4.5], ['primary', 'surface', 4.5], ['on-primary', 'primary', 4.5],
            ['on-surface', 'surface-container-highest', 4.5], ['on-secondary-container', 'secondary-container', 4.5], ['on-surface-variant', 'surface-container', 4.5],
            ['outline', 'surface', 3], ['error', 'surface', 3],
            // The selected tab: navigation is only ever painted with the deck.
            ...(part === 'deck' ? [['primary', 'secondary-container', 4.5]] : [])
          ]) {
            const ratio = contrast(c[ink], c[paper])
            if (ratio < least) failures.push(`${id} ${part} ${field}/${accent}: ${ink} on ${paper} ${ratio.toFixed(2)}`)
          }
        }
      }
    }
  }
  assert.deepEqual(failures.slice(0, 10), [], `${failures.length} pairs fail`)
})

test('the field takes the most common colour and the accent comes from elsewhere', () => {
  const key = coverKeyColors(pixels([[20, 50, 110], 80], [[240, 180, 60], 20]))
  assert.deepEqual(key.field, [20, 50, 110])
  assert.deepEqual(key.accent, [240, 180, 60])
})

test('grey covers have no accent and fully transparent ones no colours', () => {
  assert.equal(coverKeyColors(pixels([[120, 120, 120], 50])).accent, null)
  assert.equal(coverKeyColors([10, 20, 30, 0, 10, 20, 30, 0]), null)
})

test('the black theme keeps its lower half switched off', () => {
  assert.deepEqual(coverScheme({ field: [200, 40, 40], accent: null }, themes.THEMES.black.roles).deck.surface, [0, 0, 0])
})
