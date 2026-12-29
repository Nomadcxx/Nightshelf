const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const { OLD_AFTER_DAYS, hideOnServer, isInProgress, isOld, isRemoved, progressKey } = loadModule('utils/inProgress.js')
const { buildShelfEntityActions, describeShelfEntity } = loadModule('utils/shelfEntityActions.js')

const onServer = { id: 'p1', libraryItemId: 'li_1', currentTime: 500, progress: 0.2 }
const onPhone = { id: 'local_1', localLibraryItemId: 'local_1', libraryItemId: 'li_1', currentTime: 500, progress: 0.2 }

test('a download and the book it came from share a key', () => {
  assert.equal(progressKey(onServer), progressKey(onPhone))
  assert.equal(progressKey({ libraryItemId: 'li_1', episodeId: 'ep', localEpisodeId: 'local_ep' }), 'li_1/ep')
  assert.equal(progressKey({ localLibraryItemId: 'local_1' }), 'local_1')
})

test('a removed title stays out until it is listened to again', () => {
  const removed = { li_1: 500 }
  assert.equal(isInProgress(onServer, {}), true)
  assert.equal(isInProgress(onServer, removed), false)
  assert.equal(isInProgress(onPhone, removed), false)
  assert.equal(isInProgress({ ...onServer, currentTime: 530 }, removed), true)
})

test('a title removed in another app is out here too', () => {
  assert.equal(isRemoved({ ...onServer, hideFromContinueListening: true }, {}), true)
  assert.equal(isRemoved(null, {}), false)
})

test('finished and untouched titles are not in progress, books being read are', () => {
  assert.equal(isInProgress({ ...onServer, isFinished: true }, {}), false)
  assert.equal(isInProgress({ libraryItemId: 'li_1', currentTime: 0, progress: 0 }, {}), false)
  assert.equal(isInProgress({ libraryItemId: 'li_1', currentTime: 0, progress: 0, ebookProgress: 0.1 }, {}), true)
})

test('the hold menu offers removal only for what is listed', () => {
  const descriptor = describeShelfEntity({ libraryItem: { id: 'li_1', mediaType: 'book', media: { metadata: { title: 'X' } } }, mediaProgress: onServer })
  const ids = (context) => buildShelfEntityActions(descriptor, context).map(({ id }) => id)
  assert.ok(ids({ inProgress: true }).includes('removeFromProgress'))
  assert.ok(ids({ inProgress: true }).includes('discardProgress'))
  assert.ok(!ids({}).includes('removeFromProgress'))
})

test('an episode counts as downloaded only when that episode is', () => {
  const item = { id: 'li_1', media: {}, localLibraryItem: { id: 'local_1', media: { episodes: [{ id: 'local_ep', serverEpisodeId: 'ep_1' }] } } }
  const describe = (id) => describeShelfEntity({ entityType: 'episode', libraryItem: item, episode: { id } })
  assert.equal(describe('ep_1').hasLocalCopy, true)
  assert.equal(describe('ep_1').localEpisodeId, 'local_ep')
  assert.equal(describe('ep_2').hasLocalCopy, false)
})

const makeGlobals = (patch) => {
  const globals = loadModule('store/globals.js', { '@/utils/placeholderCover': {}, '@/utils/coverFallback': {} })
  const state = globals.state()
  const saved = []
  const updates = []
  const commit = (name, payload) => (name.startsWith('user/') ? updates.push(payload) : globals.mutations[name](state, payload))
  const rootGetters = { 'user/getUserMediaProgress': (id) => (id === 'li_1' ? onServer : null) }
  const self = { $nativeHttp: { patch }, $localStore: { setRemovedFromProgress: async (value) => void saved.push(value) } }
  return { state, saved, updates, remove: (payload) => globals.actions.removeFromProgress.call(self, { state, commit, rootGetters }, payload) }
}

test('removing hides titles here and on the server in one request', async () => {
  const asked = []
  const run = makeGlobals(async (...request) => void asked.push(request))
  const downloadOnly = { id: 'local_2', localLibraryItemId: 'local_2', currentTime: 9, progress: 0.1 }
  await run.remove({ records: [onServer, downloadOnly], isConnected: true })
  assert.deepEqual(asked, [['/api/me/progress/batch/update', [hideOnServer(onServer)]]])
  assert.deepEqual(run.updates, [{ ...onServer, hideFromContinueListening: true }])
  assert.deepEqual(run.saved, [{ li_1: 500, local_2: 9 }])
})

test('hiding a title neither finishes it nor makes it look played today', () => {
  const nearlyDone = { ...onServer, currentTime: 3595, duration: 3600, lastUpdate: 1700000000000 }
  const sent = JSON.parse(JSON.stringify(hideOnServer(nearlyDone)))
  assert.equal(sent.lastUpdate, nearlyDone.lastUpdate)
  // The server finishes a book when the time left is under this, 10 seconds if it is missing.
  assert.ok(nearlyDone.duration - nearlyDone.currentTime > sent.markAsFinishedTimeRemaining)
  assert.deepEqual(Object.keys(sent).sort(), ['hideFromContinueListening', 'lastUpdate', 'libraryItemId', 'markAsFinishedTimeRemaining'])
})

test('old means unplayed for longer than the limit, and never a title with no date', () => {
  const now = 1.8e12
  const day = 86400000
  assert.equal(isOld({ lastUpdate: now - (OLD_AFTER_DAYS + 1) * day }, now), true)
  assert.equal(isOld({ lastUpdate: now - (OLD_AFTER_DAYS - 1) * day }, now), false)
  assert.equal(isOld({}, now), false)
})

test('removing works offline and when the server refuses', async (t) => {
  t.mock.method(console, 'error', () => {})
  const offline = makeGlobals(async () => assert.fail('nothing should be asked'))
  await offline.remove({ records: [onPhone], isConnected: false })
  assert.deepEqual(offline.state.removedFromProgress, { li_1: 500 })

  const refused = makeGlobals(async () => Promise.reject(new Error('404')))
  await refused.remove({ records: [onServer], isConnected: true })
  assert.deepEqual(refused.state.removedFromProgress, { li_1: 500 })
})

test('the library opens on all books', () => {
  assert.equal(makeGlobals().state.librarySection, 'all')
})
