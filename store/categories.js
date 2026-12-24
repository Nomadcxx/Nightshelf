import { categoriesOf } from '@/utils/categories'

const PAGE_SIZE = 500
/** Read before the full pages on a first visit, so a slow connection still shows something soon. */
const PREVIEW_SIZE = 100
/** Coming back within this time shows what was read before without asking again. */
const FRESH_MS = 5 * 60 * 1000

/** Every book in the current library with the categories it falls in, read when first browsed. */
export const state = () => ({
  libraryId: null,
  /** Frozen: thousands of books that only ever change all together. */
  entries: Object.freeze([]),
  isLoading: false,
  error: null,
  loadedAt: 0
})

export const actions = {
  /** The server only filters by one exact genre, so grouping has to be done here, over all books. */
  async load({ state, commit, rootState }, { force = false } = {}) {
    const libraryId = rootState.libraries.currentLibraryId
    if (!libraryId) return
    const isSame = state.libraryId === libraryId
    if (isSame && !force && (state.isLoading || Date.now() - state.loadedAt < FRESH_MS)) return

    commit('start', { libraryId, keep: isSame })
    // A first read fills the page as it goes; a refresh swaps in at the end.
    const showProgress = !state.entries.length
    const read = async (limit, page) => {
      const { results, total } = await this.$nativeHttp.get(`/api/libraries/${libraryId}/items?minified=1&sort=addedAt&desc=1&limit=${limit}&page=${page}`)
      const entries = results.map((item) => {
        const { metadata, tags } = item.media
        const categories = categoriesOf({ genres: metadata.genres, tags })
        // The longest field by far, and nothing here shows it.
        delete metadata.description
        return { item, categories }
      })
      return { entries, total }
    }
    try {
      if (showProgress) {
        const { entries, total } = await read(PREVIEW_SIZE, 0)
        if (state.libraryId !== libraryId) return
        const isLast = entries.length >= total
        commit('setEntries', { entries: Object.freeze(entries), isLast })
        if (isLast) return
      }
      const all = []
      for (let page = 0; ; page++) {
        const { entries, total } = await read(PAGE_SIZE, page)
        if (state.libraryId !== libraryId) return
        all.push(...entries)
        const isLast = !entries.length || all.length >= total
        if (showProgress || isLast) commit('setEntries', { entries: Object.freeze([...all]), isLast })
        if (isLast) return
      }
    } catch (error) {
      console.error('[categories] Failed to load books', error)
      if (state.libraryId === libraryId) commit('fail', error)
    }
  }
}

export const mutations = {
  start(state, { libraryId, keep }) {
    if (!keep) {
      state.entries = Object.freeze([])
      state.loadedAt = 0
    }
    state.libraryId = libraryId
    state.isLoading = true
    state.error = null
  },
  setEntries(state, { entries, isLast }) {
    state.entries = entries
    if (!isLast) return
    state.isLoading = false
    state.loadedAt = Date.now()
  },
  fail(state, error) {
    state.isLoading = false
    state.error = error
  }
}
