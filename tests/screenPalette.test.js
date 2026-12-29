const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const globals = loadModule('store/globals.js', { '@/utils/placeholderCover': {}, '@/utils/coverFallback': {} })
const { THEMES, toHex } = loadModule('utils/themes.js')
const { coverScheme } = loadModule('utils/coverScheme.js')

const { getters, mutations } = globals
const barsOf = (state) => {
  const screenScheme = getters.screenScheme(state)
  return { screenScheme, bars: getters.systemBarColors(state, { screenScheme, chromeColor: getters.chromeColor(state) }) }
}

for (const theme of Object.keys(THEMES)) {
  const { roles, statusBar } = THEMES[theme]
  const schemes = coverScheme({ field: [200, 40, 20], accent: null }, roles)

  test(`${theme}: a screen without a book is the theme from top to foot`, () => {
    const state = { ...globals.state(), theme }
    const { screenScheme, bars } = barsOf(state)
    assert.equal(screenScheme, null)
    assert.deepEqual(bars, { top: statusBar, bottom: toHex(roles['surface-container']) })
  })

  test(`${theme}: a book's screen is its cover from top to foot, and leaves nothing behind`, () => {
    const state = { ...globals.state(), theme }
    mutations.setScreenScheme(state, { owner: 'item', schemes })
    const { screenScheme, bars } = barsOf(state)
    assert.equal(screenScheme, schemes.deck)
    assert.deepEqual(bars, { top: toHex(schemes.field.surface), bottom: toHex(schemes.deck['surface-container']) })
    mutations.setScreenScheme(state, { owner: 'item', schemes: null })
    assert.equal(barsOf(state).screenScheme, null)
  })
}
