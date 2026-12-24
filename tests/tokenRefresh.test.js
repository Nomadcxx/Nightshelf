const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

/** A server that, like Audiobookshelf, honours each refresh token exactly once. */
function createClient({ refreshStatus = 200 } = {}) {
  const server = { valid: 'access-2', refreshTokens: new Set(['refresh-1']), refreshCalls: 0 }
  const state = { user: { serverConnectionConfig: { id: 's1', address: 'https://example.test', token: 'access-1' } } }
  const db = { refreshToken: 'refresh-1' }
  const logouts = []
  const CapacitorHttp = {
    request: async ({ headers }) => (headers.Authorization === `Bearer ${server.valid}` ? { status: 200, data: 'ok' } : { status: 401 }),
    post: async ({ headers }) => {
      server.refreshCalls++
      await new Promise((resolve) => setTimeout(resolve, 5))
      if (refreshStatus !== 200) return { status: refreshStatus }
      if (!server.refreshTokens.delete(headers['x-refresh-token'])) return { status: 401 }
      server.refreshTokens.add('refresh-2')
      return { status: 200, data: { user: { accessToken: 'access-2', refreshToken: 'refresh-2' } } }
    }
  }
  const store = {
    state,
    getters: {
      get 'user/getToken'() {
        return state.user.serverConnectionConfig?.token
      }
    },
    commit: (type, value) => {
      if (type === 'user/setAccessToken') state.user.serverConnectionConfig = { ...state.user.serverConnectionConfig, token: value }
      if (type === 'user/setServerConnectionConfig') state.user.serverConnectionConfig = value
    },
    dispatch: async (type) => logouts.push(type)
  }
  const $db = {
    getRefreshToken: async () => db.refreshToken,
    setServerConnectionConfig: async (config) => {
      db.refreshToken = config.refreshToken
      return { ...config }
    },
    clearRefreshToken: async () => {
      db.refreshToken = null
    }
  }
  global.window = { location: { pathname: '/connect' } }
  let nativeHttp
  loadModule('plugins/nativeHttp.js', { '@capacitor/core': { CapacitorHttp } }).default({ store, $db, $socket: {} }, (_, value) => (nativeHttp = value))
  return { nativeHttp, server, logouts }
}

test('requests refused together share one refresh and stay signed in', async () => {
  const { nativeHttp, server, logouts } = createClient()
  const results = await Promise.all(['/a', '/b', '/c', '/d'].map((url) => nativeHttp.get(url)))
  assert.deepEqual(results, ['ok', 'ok', 'ok', 'ok'])
  assert.equal(server.refreshCalls, 1)
  assert.deepEqual(logouts, [])
})

test('a request refused after the refresh finished retries with the new token', async () => {
  const { nativeHttp, server } = createClient()
  await nativeHttp.get('/a')
  const config = { id: 's1', address: 'https://example.test' }
  const late = await nativeHttp.handleTokenRefresh('GET', 'https://example.test/late', undefined, { Authorization: 'Bearer access-1' }, {}, config)
  assert.equal(late, 'ok')
  assert.equal(server.refreshCalls, 1)
})

test('a server hiccup during refresh keeps the user signed in', async () => {
  const { nativeHttp, logouts } = createClient({ refreshStatus: 503 })
  await assert.rejects(nativeHttp.get('/a'))
  assert.deepEqual(logouts, [])
})

test('a rejected refresh token signs out once, however many requests were waiting', async () => {
  const { nativeHttp, logouts } = createClient({ refreshStatus: 401 })
  const results = await Promise.allSettled(['/a', '/b', '/c'].map((url) => nativeHttp.get(url)))
  assert.ok(results.every((result) => result.status === 'rejected'))
  assert.deepEqual(logouts, ['user/logout'])
})

test('axios requests queued behind a refused refresh are settled, not left hanging', async () => {
  let onError
  const $axios = Object.assign(async () => 'retried', { onRequest() {}, onError: (fn) => (onError = fn) })
  const store = { getters: {}, dispatch: () => new Promise((resolve) => setTimeout(() => resolve(null), 5)) }
  loadModule('plugins/axios.js').default({ $axios, store, $db: {} })
  const refused = (url) => onError({ config: { url, headers: {} }, response: { status: 401 } })
  const results = await Promise.allSettled([refused('/a'), refused('/b'), refused('/c')])
  assert.ok(results.every((result) => result.status === 'rejected'))
})
