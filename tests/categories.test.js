const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const { CATEGORIES, categoriesOf, clueIn, placeUnsorted, summarize, topicsIn } = loadModule('utils/categories.js')
const kept = new Map()
const savedBooks = {
  getSaved: async (id) => kept.get(id || kept.get('last')) || null,
  save: async (saved) => void kept.set(saved.libraryId, saved).set('last', saved.libraryId),
  clearSaved: async () => kept.clear()
}
const store = loadModule('store/categories.js', { '@/utils/savedBooks': savedBooks })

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

const unsorted = (authorName, clue = null) => ({ item: { media: { metadata: { authorName } } }, categories: ['unsorted'], clue })
const by = (authorName, ...categories) => ({ item: { media: { metadata: { authorName } } }, categories, clue: null })
const placed = (...entries) => placeUnsorted(entries).at(-1).categories

test('a book with no useful genre goes by its own words', () => {
  assert.equal(clueIn({ title: 'Untitled', description: 'A lone starship drifts.' }), 'sci-fi-fantasy')
  assert.equal(clueIn({ title: 'Untitled', description: 'One detective.' }), null, 'one ordinary word is not enough')
  assert.equal(clueIn({ title: 'Untitled', description: 'A detective hunts a serial killer.' }), 'mystery-thriller')
  assert.equal(clueIn({ title: 'Untitled', description: 'A dragon, and a detective in a murder.' }), 'mystery-thriller')
  assert.equal(clueIn({ title: 'Untitled', description: 'The dragon detective' }), null, 'a draw says nothing')
  assert.equal(clueIn({}), null)
})

test('or with the rest of its author, when they agree', () => {
  assert.deepEqual(placed(by('A. Writer', 'horror'), by('A Writer, Someone Else', 'horror', 'horror/ghosts'), unsorted('A. Writer')), ['horror'])
  assert.deepEqual(placed(by('A', 'horror'), unsorted('A')), ['unsorted'], 'one book is not a habit')
  assert.deepEqual(placed(by('A', 'horror'), by('A', 'history'), unsorted('A')), ['unsorted'])
  assert.deepEqual(placed(by('', 'horror'), by('', 'horror'), unsorted('')), ['unsorted'])
  assert.deepEqual(placed(by('A', 'horror'), by('A', 'horror'), unsorted('A', 'history')), ['history'])
  assert.deepEqual(placed(by('A', 'horror'), by('A', 'horror'), by('A', 'comedy')), ['comedy'], 'a real genre is left alone')
})

function run(get, { user = {}, library = 'lib' } = {}) {
  const state = store.state()
  const commit = (name, payload) => store.mutations[name](state, payload)
  const rootState = { libraries: { currentLibraryId: library }, user: { user } }
  const context = { state, commit, rootState }
  return { state, rootState, load: (options) => store.actions.load.call({ $nativeHttp: { get } }, context, options), forget: () => store.actions.forget(context) }
}
/** A server with this many books, newest first, noting what it is asked. */
function server(total) {
  const asked = []
  const get = async (url) => {
    const [, limit, page] = /limit=(\d+)&page=(\d+)/.exec(url).map(Number)
    asked.push(limit)
    const start = limit * page
    return { total: get.total, results: Array.from({ length: Math.max(0, Math.min(limit, get.total - start)) }, (_, i) => ({ id: get.total - start - i, addedAt: get.total - start - i, path: '/p', media: { metadata: { genres: ['Horror'], description: 'long' }, tags: [] } })) }
  }
  return Object.assign(get, { total, asked })
}
test.beforeEach(() => kept.clear())

test('a first read shows a few books early, then the whole library, once while it is fresh', async () => {
  const get = server(501)
  const seen = []
  const { state, load } = run((url) => (seen.push(state.entries.length), get(url)))
  await load()
  assert.deepEqual(seen, [0, 100, 500])
  assert.equal(state.entries.length, 501)
  assert.equal(state.isLoading, false)
  await load()
  assert.equal(get.asked.length, 3)
  await load({ force: true })
  assert.deepEqual(get.asked.slice(3), [500, 500], 'a refresh needs no early look')
  const { item } = kept.get('lib').books[0]
  assert.equal('description' in item.media.metadata || 'path' in item, false, 'what is saved is small')
})

test('the next start opens the saved list and only asks whether books came or went', async () => {
  const get = server(3)
  await run(get).load()
  get.asked.length = 0
  const again = run((url) => (assert.equal(again.state.entries.length, 3, 'shown before the server is asked'), get(url)))
  await again.load()
  assert.deepEqual(get.asked, [1])
  assert.equal(again.state.isLoading, false)

  get.total = 4
  get.asked.length = 0
  const later = run(get)
  await later.load()
  assert.deepEqual(get.asked, [1, 500])
  assert.equal(later.state.entries.length, 4)
  assert.equal(kept.get('lib').books.length, 4)

  kept.get('lib').readAt = 0
  get.asked.length = 0
  await run(get).load()
  assert.deepEqual(get.asked, [500], 'an old list is read again, for edited genres')
})

test('without a connection the last library opens, and is checked once there is one', async () => {
  const get = server(2)
  await run(get).load()
  get.asked.length = 0
  const offline = run(get, { user: null, library: '' })
  await offline.load()
  assert.equal(offline.state.entries.length, 2)
  assert.equal(offline.state.isLoading, false)
  assert.deepEqual(get.asked, [])
  offline.rootState.libraries.currentLibraryId = 'lib'
  offline.rootState.user.user = {}
  await offline.load()
  assert.deepEqual(get.asked, [1])
})

test('signing out forgets the books', async () => {
  const session = run(server(2))
  await session.load()
  await session.forget()
  assert.equal(session.state.entries.length, 0)
  assert.equal(kept.size, 0)
})

test('a failure is kept as one, and a library changed mid-read is not mixed in', async () => {
  const log = console.error
  console.error = () => {}
  const failed = run(async () => { throw new Error('down') })
  await failed.load()
  console.error = log
  assert.equal(failed.state.error.message, 'down')
  assert.equal(failed.state.isLoading, false)

  const get = server(1)
  const changed = run(async (url) => ((changed.state.libraryId = 'other'), get(url)))
  await changed.load()
  assert.equal(changed.state.entries.length, 0)
  assert.equal(kept.size, 0)
})
