const test = require('node:test')
const assert = require('node:assert/strict')
const { removeShelfEntity, shelfColumns } = require('./loadModule')('utils/shelfEntities.js')

test('removing an item keeps the slots that have not loaded yet', () => {
  const entities = new Array(100)
  for (let i = 0; i < 20; i++) entities[i] = { id: `book-${i}` }
  const { entities: next } = removeShelfEntity(entities, 'book-3', { 0: true }, 20)
  assert.equal(next.length, 99)
  assert.equal(next[3].id, 'book-4')
  assert.equal(next[18].id, 'book-19')
  assert.equal(next[19], undefined)
  assert.equal(entities.length, 100, 'the original is left alone')
})

test('pages from the removed item onwards are fetched again', () => {
  const entities = Array.from({ length: 80 }, (_, i) => ({ id: `book-${i}` }))
  const { pagesLoaded } = removeShelfEntity(entities, 'book-45', { 0: true, 1: true, 2: true, 3: true }, 20)
  assert.deepEqual(pagesLoaded, { 0: true, 1: true })
})

test('an item that is not loaded is reported, not guessed at', () => {
  assert.equal(removeShelfEntity(new Array(10), 'book-1', {}, 20), null)
})

test('columns fill the width exactly, gutters included', () => {
  for (const width of [320, 360, 412, 600, 915, 1280]) {
    const { columns, width: card } = shelfColumns(width, { edge: 16, gap: 8 })
    const used = columns * card + (columns - 1) * 8 + 32
    assert.ok(used <= width && width - used < columns, `${width}px uses ${used}px`)
  }
  assert.equal(shelfColumns(412, { edge: 16, gap: 8 }).columns, 3)
  assert.equal(shelfColumns(915, { edge: 16, gap: 8 }).columns, 7)
  assert.equal(shelfColumns(412, { edge: 16, gap: 8, wide: true }).columns, 2)
})
