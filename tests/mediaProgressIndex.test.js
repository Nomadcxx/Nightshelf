const test = require('node:test')
const assert = require('node:assert/strict')
const { indexMediaProgress, findMediaProgress } = require('./loadModule')('utils/mediaProgressIndex.js')

const records = [
  { id: 'a', libraryItemId: 'li_1' },
  { id: 'b', libraryItemId: 'li_2', episodeId: 'ep_1' },
  { id: 'c', libraryItemId: 'li_2', episodeId: 'ep_2' }
]
// The lookup this replaced, kept as the definition of correct.
const linear = (id, episodeId) => records.find((r) => (episodeId && r.episodeId !== episodeId ? false : r.libraryItemId === id))

test('the index answers exactly as the old linear search did', () => {
  const index = indexMediaProgress(records, 'libraryItemId', 'episodeId')
  for (const args of [['li_1'], ['li_2'], ['li_2', 'ep_1'], ['li_2', 'ep_2'], ['li_2', 'nope'], ['li_9']]) {
    assert.equal(findMediaProgress(index, ...args)?.id, linear(...args)?.id, args.join('/'))
  }
})
