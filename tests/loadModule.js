const fs = require('node:fs')
const path = require('node:path')
const { transformSync } = require('@babel/core')

const ROOT = path.join(__dirname, '..')

/** Load an ES module from the app into node, with `@/` resolved and any mocks applied. */
module.exports = function loadModule(file, mocks = {}) {
  const { code } = transformSync(fs.readFileSync(path.join(ROOT, file), 'utf8'), {
    filename: file,
    presets: [['@babel/preset-env', { targets: { node: 'current' } }]]
  })
  const module = { exports: {} }
  const localRequire = (id) => {
    if (id in mocks) return mocks[id]
    if (id.startsWith('@/')) return loadModule(id.slice(2) + (id.endsWith('.js') ? '' : '.js'), mocks)
    return require(id)
  }
  new Function('require', 'module', 'exports', code)(localRequire, module, module.exports)
  return module.exports
}
