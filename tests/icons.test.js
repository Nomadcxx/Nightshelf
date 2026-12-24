const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { icons } = require('./loadModule')('assets/icons/material-symbols.js')

const ROOT = path.join(__dirname, '..')

function sources(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) return sources(file)
    return /\.(vue|js)$/.test(file) ? [file] : []
  })
}

test('every icon the app names exists', () => {
  const missing = []
  for (const file of ['components', 'pages', 'layouts', 'utils', 'mixins'].flatMap(sources)) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8')
    const used = new Set()
    // <ui-icon name="x"> and icon="x" on the controls that take one
    for (const [, name] of text.matchAll(/<ui-icon\b[^>]*?\sname="([^"]+)"/g)) used.add(name)
    for (const [, name] of text.matchAll(/\s(?:prepend-|append-)?icon="([^"]+)"/g)) used.add(name)
    // Names in a bound expression, and in `icon: 'x'` data
    for (const [, expression] of text.matchAll(/<(?:ui-icon\b[^>]*?\s:name|ui-icon-btn\b[^>]*?\s:icon)="([^"]+)"/g)) {
      for (const [, name] of expression.matchAll(/[?:]\s*'([a-z_0-9]+)'/g)) used.add(name)
    }
    for (const [, line] of text.matchAll(/\bicon:\s*([^,\n]+)/g)) {
      for (const [, name] of line.matchAll(/'([a-z_0-9]+)'/g)) used.add(name)
    }
    for (const name of used) if (!icons[name]) missing.push(`${name} (${file})`)
  }
  assert.deepEqual(missing, [])
})
