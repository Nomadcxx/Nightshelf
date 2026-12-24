const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const { playPayload } = loadModule('utils/playable.js')
const { chapterAt, prettyDuration } = loadModule('utils/duration.js')
const { wavePath, clampFraction } = loadModule('utils/wave.js')

test('a downloaded book plays from the device and keeps the server id', () => {
  assert.deepEqual(playPayload({ id: 'a', localLibraryItem: { id: 'local_a' } }), { libraryItemId: 'local_a', episodeId: null, serverLibraryItemId: 'a' })
  assert.deepEqual(playPayload({ id: 'a' }), { libraryItemId: 'a', episodeId: null })
  assert.deepEqual(playPayload({ id: 'local_a', isLocal: true, libraryItemId: 'a' }), { libraryItemId: 'local_a', episodeId: null, serverLibraryItemId: 'a' })
})

test('an episode streams unless that episode is the one downloaded', () => {
  const localLibraryItem = { id: 'local_p', media: { episodes: [{ id: 'local_e1', serverEpisodeId: 'e1' }] } }
  assert.deepEqual(playPayload({ id: 'p', localLibraryItem, recentEpisode: { id: 'e1' } }), { libraryItemId: 'local_p', episodeId: 'local_e1', serverLibraryItemId: 'p', serverEpisodeId: 'e1' })
  assert.deepEqual(playPayload({ id: 'p', localLibraryItem, recentEpisode: { id: 'e2' } }), { libraryItemId: 'p', episodeId: 'e2' })
})

test('the chapter changes exactly on its boundary', () => {
  const chapters = [{ start: 0, end: 10.004 }, { start: 10.004, end: 20 }]
  assert.equal(chapterAt(chapters, 9.99).index, 0)
  assert.equal(chapterAt(chapters, 10).index, 1)
  assert.equal(chapterAt(chapters, 20), null)
  assert.equal(chapterAt([], 5), null)
})

test('durations read the way people say them', () => {
  assert.deepEqual([45, 59.7, 720, 3600, 20400, -5, undefined].map(prettyDuration), ['45 sec', '1 min', '12 min', '1 h', '5 h 40 min', '0 sec', '0 sec'])
})

test('the wave never draws invalid numbers', () => {
  assert.deepEqual([-1, 0.5, 2, NaN].map(clampFraction), [0, 0.5, 1, 0])
  assert.doesNotMatch(wavePath({ from: 0, to: 100, y: 32, amplitude: 15, wavelength: 52, phase: 1 }), /NaN|undefined/)
})
