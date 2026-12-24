const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const drawn = []
const sizes = {}
const asked = []
const request = async ({ method, url }) => {
  asked.push(`${method} ${url}`)
  const size = sizes[/items\/([^/]+)/.exec(url)[1]]
  if (size === undefined) throw new Error('unreachable')
  return { status: 200, headers: { 'Content-Length': String(size) } }
}
const mocks = { '@/utils/placeholderCover': { placeholderCover: (book) => (drawn.push(book), 'data:placeholder') }, '@capacitor/core': { CapacitorHttp: { request } } }
const { installCoverFallback, rememberBook, smallOriginal } = loadModule('utils/coverFallback.js', mocks)
const coverOf = (id) => `https://books.example/api/items/${id}/cover`

let listener
installCoverFallback({ addEventListener: (_, fn) => (listener = fn) })
function failing(src) {
  const image = { tagName: 'IMG', src }
  listener({ target: image, stopImmediatePropagation() {} })
  return image
}
const fail = (src) => failing(src).src
const settle = () => new Promise((resolve) => setImmediate(resolve))

test('a failed cover draws its book, then shows the original if that is small', async () => {
  rememberBook('small', { title: 'Piranesi' })
  sizes.small = 50000
  const image = failing(`${coverOf('small')}?ts=1`)
  assert.equal(image.src, 'data:placeholder')
  assert.deepEqual(drawn.pop(), { title: 'Piranesi' })
  await settle()
  assert.equal(image.src, `${coverOf('small')}?ts=1&raw=1`)
  assert.equal(fail(image.src), 'data:placeholder')
  assert.equal(await smallOriginal(image.src), null, 'an original that fails has nothing behind it')
})

test('a large original is never downloaded, and is only asked about once', async () => {
  sizes.large = 8e6
  const first = failing(coverOf('large'))
  const second = failing(coverOf('large'))
  await settle()
  assert.equal(first.src, 'data:placeholder')
  assert.equal(second.src, 'data:placeholder')
  assert.deepEqual(asked.filter((entry) => entry.includes('large')), [`HEAD ${coverOf('large')}?raw=1`])
})

test('an image that has moved on to another book is left alone, and a lost connection is tried again', async () => {
  sizes.moved = 10
  const image = failing(coverOf('moved'))
  image.src = 'https://books.example/api/items/next/cover'
  await settle()
  assert.equal(image.src, 'https://books.example/api/items/next/cover')

  assert.equal(await smallOriginal(coverOf('away')), null)
  sizes.away = 10
  assert.equal(await smallOriginal(coverOf('away')), `${coverOf('away')}?raw=1`)
})

test('the larger copy for the player falls back to the everyday one', () => {
  assert.equal(fail(`${coverOf('abc')}?ts=1&width=1000&token=t`), `${coverOf('abc')}?ts=1&token=t`)
  assert.equal(fail(`${coverOf('abc')}?ts=1&width=1000`), `${coverOf('abc')}?ts=1`)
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
