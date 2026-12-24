const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const drawn = []
const mocks = { '@/utils/placeholderCover': { placeholderCover: (book) => (drawn.push(book), 'data:placeholder') } }
const { installCoverFallback, rememberBook } = loadModule('utils/coverFallback.js', mocks)
const cover = 'https://books.example/api/items/abc/cover'

let listener
installCoverFallback({ addEventListener: (_, fn) => (listener = fn) })
function fail(src) {
  const image = { tagName: 'IMG', src }
  listener({ target: image, stopImmediatePropagation() {} })
  return image.src
}

test('a failed cover tries the original file, then draws the book it belongs to', () => {
  rememberBook('abc', { title: 'Piranesi' })
  assert.equal(fail(`${cover}?ts=1`), `${cover}?ts=1&raw=1`)
  assert.equal(fail(cover), `${cover}?raw=1`)
  assert.equal(fail(`${cover}?ts=1&raw=1`), 'data:placeholder')
  assert.deepEqual(drawn.pop(), { title: 'Piranesi' })
  assert.equal(fail('http://localhost/_capacitor_content_/x/cover.jpg'), 'data:placeholder')
})

test('other images and the placeholder itself are left alone, so nothing loops', () => {
  for (const src of ['data:placeholder', 'https://books.example/api/authors/abc/image', '']) assert.equal(fail(src), src)
})

test('titles wrap to fit and report when they cannot', () => {
  const { fitLines } = loadModule('utils/placeholderCover.js')
  const measure = (text) => text.length
  assert.deepEqual(fitLines(measure, 'The Left Hand of Darkness', 9, 3), ['The Left', 'Hand of', 'Darkness'])
  assert.equal(fitLines(measure, 'The Left Hand of Darkness', 9, 2), null)
  assert.equal(fitLines(measure, 'Unabridgeable', 9, 3), null)
})
