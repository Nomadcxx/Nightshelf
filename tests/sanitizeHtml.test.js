const test = require('node:test')
const assert = require('node:assert/strict')
const { serializeSafe, safeHref, linkTimestamps } = require('./loadModule')('utils/sanitizeHtml.js')

const text = (value) => ({ nodeType: 3, nodeValue: value, childNodes: [] })
const el = (name, attrs, ...childNodes) => ({ nodeType: 1, nodeName: name.toUpperCase(), childNodes, getAttribute: (key) => attrs[key] ?? null })
const body = (...children) => el('body', {}, ...children)

test('formatting is kept, attributes are not', () => {
  assert.equal(serializeSafe(body(el('p', { onclick: 'x()', style: 'x' }, text('Hi '), el('b', {}, text('there'))))), '<p>Hi <b>there</b></p>')
})

test('scripts and embedded documents go, contents included', () => {
  assert.equal(serializeSafe(body(el('script', {}, text('alert(1)')), el('iframe', { src: 'x' }), el('svg', {}, el('a', {}, text('x'))), text('ok'))), 'ok')
})

test('unknown elements leave only their text, and images leave nothing', () => {
  assert.equal(serializeSafe(body(el('custom-x', {}, text('words')), el('img', { src: 'x', onerror: 'y' }))), 'words')
})

test('text is escaped, so it cannot become markup', () => {
  assert.equal(serializeSafe(body(text('<img src=x onerror=1>'))), '&#60;img src=x onerror=1&#62;')
})

test('only web and mail links survive', () => {
  assert.equal(safeHref('javascript:alert(1)'), null)
  assert.equal(safeHref(' JaVaScRiPt:alert(1)'), null)
  assert.equal(safeHref('data:text/html,x'), null)
  assert.equal(safeHref('https://example.test/a'), 'https://example.test/a')
  assert.match(serializeSafe(body(el('a', { href: 'https://e.test/"x' }, text('l')))), /href="https:\/\/e\.test\/&#34;x"/)
  assert.equal(serializeSafe(body(el('a', { href: 'javascript:x' }, text('l')))), 'l')
})

test('timestamps in text become seek buttons, those in links do not', () => {
  assert.equal(linkTimestamps('At 1:02:03 go'), 'At <button type="button" class="time-marker" data-time="3723">1:02:03</button> go')
  assert.equal(linkTimestamps('<a href="https://e.test/12:34">x</a>'), '<a href="https://e.test/12:34">x</a>')
})
