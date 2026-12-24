const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const { CATEGORIES, categoriesOf, summarize, topicsIn } = loadModule('utils/categories.js')
const store = loadModule('store/categories.js')

const top = (...genres) => categoriesOf({ genres }).filter((id) => !id.includes('/')).sort()
const all = (...genres) => categoriesOf({ genres })

test('every spelling of a genre lands in one category', () => {
  for (const genre of ['SciFi', 'Sci-Fi', 'Science Fiction', 'science fiction', 'Science Fiction & Fantasy', 'Science Fiction and Fantasy', 'SciFi - Audiobook', 'Fiction {Science Fiction}', 'Ciencia ficción', 'Hard SciFi']) {
    assert.deepEqual(top(genre), ['sci-fi-fantasy'], genre)
  }
})

test('lists written as one label are read as lists', () => {
  assert.ok(all('Space Opera, Military SF, Science Fiction').includes('sci-fi-fantasy/space-opera'))
  assert.ok(all('Science Fiction & Fantasy:Fantasy:Epic').includes('sci-fi-fantasy/epic-fantasy'))
  assert.deepEqual(top('Horror;Science Fiction & Fantasy'), ['horror', 'sci-fi-fantasy'])
  assert.deepEqual(top('Mystery, Thriller & Suspense'), ['mystery-thriller'])
})

test('military depends on what it stands beside', () => {
  assert.deepEqual(top('Science Fiction', 'Military'), ['sci-fi-fantasy'])
  assert.ok(all('Science Fiction', 'Military').includes('sci-fi-fantasy/military-sci-fi'))
  assert.deepEqual(top('Military'), ['history'])
  assert.deepEqual(top('History, Military'), ['history'])
})

test('words that look alike stay apart', () => {
  assert.deepEqual(top('Political Science'), ['politics-society'])
  assert.deepEqual(top('Alternate History'), ['sci-fi-fantasy'])
  assert.deepEqual(top('Historical Fiction'), ['fiction'])
  assert.deepEqual(top('Time Travel'), ['sci-fi-fantasy'])
  assert.deepEqual(top('Travel'), ['travel-sport'])
  assert.ok(!all('Science Fiction & Fantasy').some((id) => id.includes('/')), 'says neither which half')
})

test('a book with nothing to go on is unsorted, not lost', () => {
  assert.deepEqual(top('Audiobook'), ['unsorted'])
  assert.deepEqual(categoriesOf({ genres: [], tags: null }), ['unsorted'])
  assert.deepEqual(categoriesOf(), ['unsorted'])
  assert.deepEqual(top('Fiction'), ['fiction'])
  assert.deepEqual(top('Fiction', 'Horror'), ['horror'])
  assert.deepEqual(categoriesOf({ genres: ['Audiobook'], tags: ['Fantasy'] }), ['sci-fi-fantasy', 'sci-fi-fantasy/fantasy'])
})

test('the genres LibraForge writes are understood', () => {
  for (const [genre, category] of [['Cultivation', 'sci-fi-fantasy'], ['Dungeon Core', 'sci-fi-fantasy'], ['Vampires', 'sci-fi-fantasy'], ['Military Sci-Fi', 'sci-fi-fantasy'], ['Crime', 'mystery-thriller'], ['Police Procedural', 'mystery-thriller'], ['Ghosts', 'horror'], ['Humor', 'comedy'], ['Young Adult', 'teen']]) {
    assert.deepEqual(top(genre), [category], genre)
  }
  assert.deepEqual(top('True Crime'), ['politics-society'])
})

test('ids are unique', () => {
  const ids = CATEGORIES.flatMap(({ id, topics = [] }) => [id, ...topics.map((entry) => `${id}/${entry.id}`)])
  assert.equal(new Set(ids).size, ids.length)
})

const entry = (id, ...genres) => ({ item: { id, media: { coverPath: '/c', metadata: { genres }, tags: [] } }, categories: categoriesOf({ genres }) })

test('summaries count each book once, put unsorted last and share out the covers', () => {
  const entries = [entry(1, 'Audiobook'), entry(2, 'Audiobook'), entry(3, 'SciFi', 'Sci-Fi'), entry(4, 'Horror', 'Sci-Fi'), entry(5, 'Horror')]
  const tiles = summarize(entries, 1)
  assert.deepEqual(Array.from(tiles, ({ id, count }) => `${id} ${count}`), ['sci-fi-fantasy 2', 'horror 2', 'unsorted 2'])
  assert.deepEqual(Array.from(tiles, ({ covers }) => covers[0].id), [3, 4, 1])
})

test('topics that hold the whole category, or one book, are not offered', () => {
  const entries = [entry(1, 'Sci-Fi', 'Space Opera'), entry(2, 'Sci-Fi', 'Space Opera'), entry(3, 'Sci-Fi', 'LitRPG')]
  assert.deepEqual(Array.from(topicsIn(entries, 'sci-fi-fantasy'), ({ id }) => id), ['space-opera'])
})

function run(get, state = store.state()) {
  const commit = (name, payload) => store.mutations[name](state, payload)
  const rootState = { libraries: { currentLibraryId: 'lib' } }
  return { state, rootState, load: (options) => store.actions.load.call({ $nativeHttp: { get } }, { state, commit, rootState }, options) }
}
const page = (count, total) => ({ total, results: Array.from({ length: count }, (_, id) => ({ id, media: { metadata: { genres: ['Horror'], description: 'long' }, tags: [] } })) })

test('a first read shows a few books early, then the whole library, once while it is fresh', async () => {
  const urls = []
  const seen = []
  const { state, load } = run(async (url) => {
    seen.push(state.entries.length)
    urls.push(url)
    const limit = +/limit=(\d+)/.exec(url)[1]
    const start = limit * +/page=(\d+)/.exec(url)[1]
    return page(Math.min(limit, 501 - start), 501)
  })
  await load()
  assert.deepEqual(seen, [0, 100, 500])
  assert.equal(state.entries.length, 501)
  assert.equal(state.isLoading, false)
  assert.equal('description' in state.entries[0].item.media.metadata, false)
  await load()
  assert.equal(urls.length, 3)
  await load({ force: true })
  assert.equal(urls.length, 5, 'a refresh needs no early look')
  assert.equal(state.entries.length, 501)
})

test('a failure is kept as one, and a library changed mid-read is not mixed in', async () => {
  const log = console.error
  console.error = () => {}
  const failed = run(async () => { throw new Error('down') })
  await failed.load()
  console.error = log
  assert.equal(failed.state.error.message, 'down')
  assert.equal(failed.state.isLoading, false)

  const changed = run(async () => ((changed.state.libraryId = 'other'), page(1, 1)))
  await changed.load()
  assert.equal(changed.state.entries.length, 0)
})
