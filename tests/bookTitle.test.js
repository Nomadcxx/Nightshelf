const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const { shortTitle } = loadModule('utils/bookTitle.js')
const { selectQuickGenres } = loadModule('utils/libraryGenreChips.js')

test('drops a trailing (Unabridged) and nothing else', () => {
  assert.equal(shortTitle('Horus Rising (Unabridged)'), 'Horus Rising')
  assert.equal(shortTitle('Legion [unabridged] '), 'Legion')
  assert.equal(shortTitle('The Unabridged Journals'), 'The Unabridged Journals')
  assert.equal(shortTitle('(Unabridged)'), '(Unabridged)')
  assert.equal(shortTitle(null), '')
})

test('the genres with the most books come first when counts are known', () => {
  const genres = ['20th Century', 'Academy', 'Fantasy', 'Science Fiction']
  const counts = { Fantasy: 400, 'Science Fiction': 900, Academy: 2 }
  assert.deepEqual(Array.from(selectQuickGenres(genres, 'all', 3, counts)), ['Science Fiction', 'Fantasy', 'Academy'])
  assert.deepEqual(Array.from(selectQuickGenres(['Audiobook', 'Audiobooks', 'Fantasy'], 'all', 3)), ['Fantasy'])
  assert.deepEqual(Array.from(selectQuickGenres(genres, 'all', 2)), ['20th Century', 'Academy'])
})
