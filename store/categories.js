import { categoriesOf, clueIn, placeUnsorted } from '@/utils/categories'
import { booksInCategory } from '@/utils/categoryFilter'
import { clearSaved, getSaved, save } from '@/utils/savedBooks'

/** The last sorted list asked for, so its pages agree and are not sorted again for each. */
let sortedList = {}

const PAGE_SIZE = 500
/** Read before the full pages on a first visit, so a slow connection still shows something soon. */
const PREVIEW_SIZE = 100
/** Coming back within this time shows what was read before without asking again. */
const FRESH_MS = 5 * 60 * 1000
/** Added and removed books are noticed on any visit. Edited ones only by reading everything again, which this limits. */
const REREAD_MS = 6 * 60 * 60 * 1000

/** What is kept of a book: all a card needs, and what its longest field gave away. */
function slim(item) {
  const { path, relPath, media, ...rest } = item
  const { description, ...metadata } = media.metadata
  return { item: { ...rest, media: { ...media, metadata } }, clue: clueIn(media.metadata) }
}

const sorted = (books) => Object.freeze(placeUnsorted(books.map((book) => ({ ...book, categories: categoriesOf({ genres: book.item.media.metadata.genres, tags: book.item.media.tags }) }))))

/** Every book in the current library with the categories it falls in, worked out on the phone. */
export const state = () => ({
  libraryId: null,
  /** Frozen: thousands of books that only ever change all together. */
  entries: Object.freeze([]),
  isLoading: false,
  error: null,
  loadedAt: 0,
  /** When every book was last read, which a saved list brings with it. */
  readAt: 0
})

export const actions = {
  /** The server only filters by one exact genre, so grouping has to be done here, over all books. */
  async load({ state, commit, rootState }, { force = false } = {}) {
    // Until the server has answered there may be no current library, only the one saved last.
    const current = rootState.libraries.currentLibraryId
    const isSame = !!current && state.libraryId === current
    if (isSame && !force && (state.isLoading || Date.now() - state.loadedAt < FRESH_MS)) return

    if (!isSame && (current || !state.entries.length)) {
      commit('start', { libraryId: current || null, keep: false })
      const saved = await getSaved(current)
      if (state.libraryId !== (current || null)) return
      if (saved) commit('restore', { ...saved, entries: sorted(saved.books) })
    }
    if (!current || !rootState.user.user) return commit('wait')

    const libraryId = current
    commit('start', { libraryId, keep: true })
    const read = (limit, page) => this.$nativeHttp.get(`/api/libraries/${libraryId}/items?minified=1&sort=addedAt&desc=1&limit=${limit}&page=${page}`)
    // A first read fills the page as it goes; a refresh swaps in at the end.
    const showProgress = !state.entries.length
    try {
      if (showProgress) {
        const { results } = await read(PREVIEW_SIZE, 0)
        if (state.libraryId !== libraryId) return
        commit('show', sorted(results.map(slim)))
      } else if (!force && Date.now() - state.readAt < REREAD_MS) {
        const { results, total } = await read(1, 0)
        if (state.libraryId !== libraryId) return
        if (total === state.entries.length && results[0]?.addedAt === state.entries[0].item.addedAt) return commit('finish', state.readAt)
      }
      const books = []
      for (let page = 0; ; page++) {
        const { results, total } = await read(PAGE_SIZE, page)
        if (state.libraryId !== libraryId) return
        books.push(...results.map(slim))
        const isLast = !results.length || books.length >= total
        if (showProgress || isLast) commit('show', sorted(books))
        if (isLast) break
      }
      const readAt = Date.now()
      commit('finish', readAt)
      await save({ libraryId, books, readAt })
    } catch (error) {
      console.error('[categories] Failed to load books', error)
      if (state.libraryId === libraryId) commit('fail', error)
    }
  },
  /**
   * One page of a category's books, shaped like the server's answer for a
   * filtered library. Waits until every book is known, or fails like a request.
   */
  async page({ state, dispatch, rootState, rootGetters }, { categoryId, orderBy, orderDesc, limit, page = 0 }) {
    await dispatch('load')
    // Someone else may have started that load; a saved list can be used while it runs.
    while (state.isLoading && !state.readAt) await new Promise((resolve) => setTimeout(resolve, 100))
    if (!state.readAt || state.libraryId !== rootState.libraries.currentLibraryId) throw state.error || new Error('The library has not been read yet')

    const { entries } = state
    // The first page starts a new list, so progress is current and random is random again.
    const isSame = sortedList.entries === entries && sortedList.categoryId === categoryId && sortedList.orderBy === orderBy && sortedList.orderDesc === orderDesc
    if (!page || !isSame) {
      const books = booksInCategory(entries, categoryId, {
        orderBy,
        orderDesc,
        ignorePrefix: !!rootGetters.getServerSetting('sortingIgnorePrefix'),
        progressOf: (item) => rootGetters['user/getUserMediaProgress'](item.id)
      })
      sortedList = { entries, categoryId, orderBy, orderDesc, books }
    }
    const { books } = sortedList
    return { results: books.slice(page * limit, (page + 1) * limit).map((book) => ({ ...book })), total: books.length }
  },
  /** On signing out: the next person to sign in may not be allowed the same books. */
  async forget({ commit }) {
    commit('start', { libraryId: null, keep: false })
    commit('wait')
    await clearSaved()
  }
}

export const mutations = {
  start(state, { libraryId, keep }) {
    if (!keep) {
      state.entries = Object.freeze([])
      state.loadedAt = 0
      state.readAt = 0
    }
    state.libraryId = libraryId
    state.isLoading = true
    state.error = null
  },
  restore(state, { libraryId, entries, readAt }) {
    state.libraryId = libraryId
    state.entries = entries
    state.readAt = readAt
  },
  show(state, entries) {
    state.entries = entries
  },
  finish(state, readAt) {
    state.isLoading = false
    state.loadedAt = Date.now()
    state.readAt = readAt
  },
  /** Nothing to ask yet; the pages load again once there is a library. */
  wait(state) {
    state.isLoading = false
  },
  fail(state, error) {
    state.isLoading = false
    state.error = error
  }
}
