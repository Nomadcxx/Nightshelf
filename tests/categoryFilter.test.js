const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const { booksInCategory, categoryChips, categoryFilter, categoryOfFilter } = loadModule('utils/categoryFilter.js')
const { categoriesOf } = loadModule('utils/categories.js')

const book = (id, genre, title = id, rest = {}) => ({ item: { id, media: { metadata: { title, ...rest } }, addedAt: rest.addedAt }, categories: categoriesOf({ genres: [genre] }) })
const SPELLINGS = ['SciFi', 'Sci-fi', 'Science Fiction & Fantasy', 'Science Fiction', 'Space Opera']
const entries = Object.freeze([...SPELLINGS.map((genre, i) => book(`s${i}`, genre)), book('h', 'History'), book('u', 'Audiobook')])

test('every spelling of science fiction is one chip that finds all of them', () => {
  const chips = categoryChips(entries)
  assert.deepEqual(chips.map(({ label }) => label), ['Science fiction & fantasy', 'History'])
  assert.equal(booksInCategory(entries, categoryOfFilter(chips[0].value)).length, SPELLINGS.length)
})

test('a filter that is on always has a chip to turn it off', () => {
  assert.deepEqual(categoryChips(entries, 'genres.Space%20Opera')[0], { value: 'genres.Space%20Opera', label: 'Space Opera' })
  assert.equal(categoryChips([], categoryFilter('horror'))[0].label, 'Horror')
  assert.equal(categoryChips(entries, 'authors.x').length, 2)
  assert.equal(categoryChips(entries, 'genres.%E0%A4%A').length, 2)
})

test('only category filters are answered on the phone', () => {
  assert.equal(categoryOfFilter('category.history'), 'history')
  assert.equal(categoryOfFilter('genres.History'), null)
  assert.equal(categoryOfFilter('all'), null)
  assert.equal(categoryOfFilter(null), null)
})

test('books sort as the library does, with blanks last either way', () => {
  const list = [book('a', 'History', 'The Bee', { titleIgnorePrefix: 'Bee', publishedYear: '1990' }), book('b', 'History', 'Ant', { publishedYear: '2005' }), book('c', 'History', 'Cat')]
  const ids = (options) => booksInCategory(list, 'history', options).map(({ id }) => id).join('')
  assert.equal(ids({ orderBy: 'media.metadata.title' }), 'bca')
  assert.equal(ids({ orderBy: 'media.metadata.title', ignorePrefix: true }), 'bac')
  assert.equal(ids({ orderBy: 'media.metadata.publishedYear' }), 'abc')
  assert.equal(ids({ orderBy: 'media.metadata.publishedYear', orderDesc: true }), 'bac')
  assert.equal(ids({ orderBy: 'progress', orderDesc: true, progressOf: ({ id }) => ({ a: { lastUpdate: 1 }, c: { lastUpdate: 2 } })[id] }), 'cab')
  assert.equal(ids({ orderBy: 'random' }).length, 3)
})

test('pages of a category join up into the whole list', async () => {
  const store = loadModule('store/categories.js', { '@/utils/savedBooks': {} })
  const many = Object.freeze(Array.from({ length: 45 }, (_, i) => book(`b${i}`, 'History')))
  const state = { ...store.state(), libraryId: 'lib', entries: many, readAt: 1 }
  const context = { state, dispatch: async () => {}, rootState: { libraries: { currentLibraryId: 'lib' } }, rootGetters: { getServerSetting: () => false, 'user/getUserMediaProgress': () => null } }
  const ask = (page) => store.actions.page(context, { categoryId: 'history', orderBy: 'random', orderDesc: false, limit: 20, page })
  const pages = [await ask(0), await ask(1), await ask(2)]
  assert.equal(pages[0].total, 45)
  assert.equal(new Set(pages.flatMap(({ results }) => results.map(({ id }) => id))).size, 45)

  state.readAt = 0
  await assert.rejects(ask(0))
})
