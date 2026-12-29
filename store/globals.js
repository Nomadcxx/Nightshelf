import { rememberBook } from '@/utils/coverFallback'
import { placeholderCover } from '@/utils/placeholderCover'
import { THEMES, migrateTheme, toHex } from '@/utils/themes'
import { normalizeMotionPreference, resolveMotionMode } from '@/utils/motionPreference'
import { CONTINUE_SHELVES, isRemoved, progressKey } from '@/utils/inProgress'

export const state = () => ({
  theme: 'night',
  // Colours that cover-coloured screens want behind the system bars, newest last.
  /** Cover schemes of the screens showing one, topmost last. */
  screenSchemes: [],
  /** Cover scheme of the bar above the navigation bar, while it is showing. */
  miniScheme: null,
  // Which part of the library was last open: progress, downloaded or all.
  librarySection: 'all',
  isModalOpen: false,
  itemDownloads: [],
  bookshelfListView: false,
  libraryViewMode: 'rails',
  // App preference: SYSTEM | FULL | REDUCED. Persisted via localStore.
  motionPreference: 'SYSTEM',
  // Latest reading of the OS `prefers-reduced-motion` media query.
  osPrefersReducedMotion: false,
  series: null,
  localMediaProgress: [],
  /** Titles taken out of In progress on this phone, and how many seconds in each one was. Persisted via localStore. */
  removedFromProgress: {},
  lastSearch: null,
  jumpForwardSecondsOptions: [5, 10, 15, 30, 60, 120, 300],
  jumpBackwardsSecondsOptions: [5, 10, 15, 30, 60, 120, 300],
  libraryIcons: ['database', 'audiobookshelf', 'books-1', 'books-2', 'book-1', 'microphone-1', 'microphone-3', 'radio', 'podcast', 'rss', 'headphones', 'music', 'file-picture', 'rocket', 'power', 'star', 'heart'],
  selectedPlaylistItems: [],
  showPlaylistsAddCreateModal: false,
  showSelectLocalFolderModal: false,
  localFolderSelectData: null,
  hapticFeedback: 'LIGHT',
  showRSSFeedOpenCloseModal: false,
  rssFeedEntity: null,
  // Long-press Peek. Held globally rather than on the card because a virtualised
  // shelf can recycle the card that opened it while the overlay is still up.
  peekSession: null
})

export const getters = {
  /** Hex of the colour the screen on top wants behind the status bar, or null for the theme's own. */
  chromeColor: (state) => {
    const schemes = state.screenSchemes[state.screenSchemes.length - 1]?.schemes
    return schemes ? toHex(schemes.field.surface) : null
  },
  /** Roles for whatever opens over the screen on top, or null for the theme's own. */
  screenScheme: (state) => state.screenSchemes[state.screenSchemes.length - 1]?.schemes.deck || null,
  /** Roles for the navigation bar: it belongs to the book directly above it. */
  navScheme: (state, getters) => state.miniScheme || getters.screenScheme,
  /** What is next to each system bar. The bottom one is the navigation bar's colour unless a screen covers it. */
  systemBarColors: (state, getters) => {
    const { statusBar, roles } = THEMES[migrateTheme(state.theme)]
    const covered = state.screenSchemes[state.screenSchemes.length - 1]?.owner === 'player'
    const bottom = covered ? getters.screenScheme.surface : (getters.navScheme || roles)['surface-container']
    return { top: getters.chromeColor || statusBar, bottom: toHex(bottom) }
  },
  // Single source of truth for whether spatial motion runs: 'full' or 'reduced'.
  // Components and the root data-motion attribute both read this, so the app
  // preference and the OS request can never disagree in different places.
  motionMode: (state) => resolveMotionMode(state.motionPreference, state.osPrefersReducedMotion),
  prefersReducedMotion: (state) => resolveMotionMode(state.motionPreference, state.osPrefersReducedMotion) === 'reduced',
  getDownloadItem:
    (state) =>
    (libraryItemId, episodeId = null) => {
      return state.itemDownloads.find((i) => {
        // if (episodeId && !i.episodes.some(e => e.id == episodeId)) return false
        if (episodeId && i.episodeId !== episodeId) return false
        return i.libraryItemId == libraryItemId
      })
    },
  getLibraryItemCoverSrc:
    (state, getters, rootState, rootGetters) =>
    (libraryItem, width = null) => {
      const media = libraryItem?.media
      const metadata = media?.metadata || {}
      const book = {
        title: metadata.title,
        author: metadata.authorName || metadata.author || (metadata.authors || []).map((author) => author.name).join(', '),
        ratio: rootGetters['libraries/getBookCoverAspectRatio']
      }
      if (!media?.coverPath || libraryItem.isLocal) return placeholderCover(book)

      // Absolute URL covers (should no longer be used)
      if (media.coverPath.startsWith('http:') || media.coverPath.startsWith('https:')) return media.coverPath

      const serverAddress = rootGetters['user/getServerAddress']
      if (!serverAddress) return placeholderCover(book)
      rememberBook(libraryItem.id, book)

      const lastUpdate = libraryItem.updatedAt || Date.now()

      if (process.env.NODE_ENV !== 'production') {
        // Testing
        // return `http://localhost:3333/api/items/${libraryItem.id}/cover?ts=${lastUpdate}`
      }

      const url = new URL(`${serverAddress}/api/items/${libraryItem.id}/cover`)
      const urlQuery = new URLSearchParams()
      urlQuery.append('ts', lastUpdate)
      if (width) urlQuery.append('width', width)
      if (rootGetters.getDoesServerImagesRequireToken) {
        urlQuery.append('token', rootGetters['user/getToken'])
      }
      return `${url}?${urlQuery}`
    },
  getLibraryItemCoverSrcById:
    (state, getters, rootState, rootGetters) =>
    (libraryItemId, placeholder = null) => {
      if (!placeholder) placeholder = `${rootState.routerBasePath}/book_placeholder_nightshelf.svg`
      if (!libraryItemId) return placeholder
      const serverAddress = rootGetters['user/getServerAddress']
      if (!serverAddress) return placeholder

      const url = new URL(`${serverAddress}/api/items/${libraryItemId}/cover`)
      if (rootGetters.getDoesServerImagesRequireToken) {
        return `${url}?token=${rootGetters['user/getToken']}`
      }
      return url.toString()
    },
  /** Progress of a book or episode as shelves and lists hold it, or null. */
  progressOf: (state, getters, rootState, rootGetters) => (entity) => {
    const id = entity.libraryItem?.id || entity.id
    const isLocal = entity.libraryItem ? entity.libraryItem.isLocal : entity.isLocal
    const find = isLocal ? getters.getLocalMediaProgressById : rootGetters['user/getUserMediaProgress']
    return find(id, entity.recentEpisode?.id) || null
  },
  /** Shelves without the titles taken out of In progress since they were loaded. */
  withoutRemoved: (state, getters) => (shelves) =>
    shelves.map((shelf) => {
      if (!CONTINUE_SHELVES.includes(shelf.id)) return shelf
      return { ...shelf, entities: shelf.entities.filter((entity) => !isRemoved(getters.progressOf(entity), state.removedFromProgress)) }
    }),
  getLocalMediaProgressById:
    (state) =>
    (localLibraryItemId, episodeId = null) => {
      return state.localMediaProgress.find((lmp) => {
        if (episodeId != null && lmp.localEpisodeId != episodeId) return false
        return lmp.localLibraryItemId == localLibraryItemId
      })
    },
  getLocalMediaProgressByServerItemId:
    (state) =>
    (libraryItemId, episodeId = null) => {
      return state.localMediaProgress.find((lmp) => {
        if (episodeId != null && lmp.episodeId != episodeId) return false
        return lmp.libraryItemId == libraryItemId
      })
    }
}

export const actions = {
  async loadLocalMediaProgress({ state, commit }) {
    const mediaProgress = await this.$db.getAllLocalMediaProgress()
    commit('setLocalMediaProgress', mediaProgress)
  },
  async loadRemovedFromProgress({ commit }) {
    commit('setRemovedFromProgress', await this.$localStore.getRemovedFromProgress())
  },
  /** Takes a title out of In progress and leaves its place alone. The server is told when it can be. */
  async removeFromProgress({ state, commit, rootGetters }, { record, isConnected }) {
    commit('setRemovedFromProgress', { ...state.removedFromProgress, [progressKey(record)]: record.currentTime || 0 })
    await this.$localStore.setRemovedFromProgress(state.removedFromProgress)

    const onServer = record.libraryItemId && rootGetters['user/getUserMediaProgress'](record.libraryItemId, record.episodeId)
    if (!isConnected || !onServer) return
    try {
      const user = await this.$nativeHttp.get(`/api/me/progress/${onServer.id}/remove-from-continue-listening`)
      const updated = user?.mediaProgress?.find((progress) => progress.id === onServer.id)
      if (updated) commit('user/updateUserMediaProgress', updated, { root: true })
    } catch (error) {
      // It is still out of the list on this phone.
      console.error('Server did not take the title out of continue listening', error)
    }
  }
}

export const mutations = {
  setRemovedFromProgress(state, removed) {
    state.removedFromProgress = removed || {}
  },
  setLibrarySection(state, section) {
    state.librarySection = section
  },
  setScreenScheme(state, { owner, schemes }) {
    const others = state.screenSchemes.filter((entry) => entry.owner !== owner)
    state.screenSchemes = schemes ? [...others, { owner, schemes }] : others
  },
  setMiniScheme(state, scheme) {
    state.miniScheme = scheme
  },
  setTheme(state, theme) {
    state.theme = theme
  },
  setIsModalOpen(state, val) {
    state.isModalOpen = val
  },
  setPeekSession(state, session) {
    state.peekSession = session || null
  },
  clearPeekSession(state) {
    state.peekSession = null
  },
  addUpdateItemDownload(state, downloadItem) {
    var index = state.itemDownloads.findIndex((i) => i.id == downloadItem.id)
    if (index >= 0) {
      state.itemDownloads.splice(index, 1, downloadItem)
    } else {
      state.itemDownloads.push(downloadItem)
    }
  },
  updateDownloadItemPart(state, downloadItemPart) {
    const downloadItem = state.itemDownloads.find((i) => i.id == downloadItemPart.downloadItemId)
    if (!downloadItem) {
      console.error('updateDownloadItemPart: Download item not found for itemPart', JSON.stringify(downloadItemPart))
      return
    }

    let totalBytes = 0
    let totalBytesDownloaded = 0
    downloadItem.downloadItemParts = downloadItem.downloadItemParts.map((dip) => {
      let newDip = dip.id == downloadItemPart.id ? downloadItemPart : dip

      totalBytes += newDip.completed ? Number(newDip.bytesDownloaded) : Number(newDip.fileSize)
      totalBytesDownloaded += Number(newDip.bytesDownloaded)

      return newDip
    })

    if (totalBytes > 0) {
      downloadItem.itemProgress = Math.min(1, totalBytesDownloaded / totalBytes)
      console.log(`updateDownloadItemPart: filename=${downloadItemPart.filename}, totalBytes=${totalBytes}, downloaded=${totalBytesDownloaded}, itemProgress=${downloadItem.itemProgress}`)
    } else {
      downloadItem.itemProgress = 0
    }
  },
  removeItemDownload(state, id) {
    state.itemDownloads = state.itemDownloads.filter((i) => i.id != id)
  },
  setBookshelfListView(state, val) {
    state.bookshelfListView = val
  },
  setLibraryViewMode(state, val) {
    state.libraryViewMode = ['rails', 'grid', 'compact'].includes(val) ? val : 'rails'
  },
  setMotionPreference(state, val) {
    state.motionPreference = normalizeMotionPreference(val)
  },
  setOsPrefersReducedMotion(state, val) {
    state.osPrefersReducedMotion = !!val
  },
  setSeries(state, val) {
    state.series = val
  },
  setLocalMediaProgress(state, val) {
    state.localMediaProgress = val
  },
  updateLocalMediaProgress(state, prog) {
    if (!prog || !prog.id) {
      return
    }
    var index = state.localMediaProgress.findIndex((lmp) => lmp.id == prog.id)
    if (index >= 0) {
      state.localMediaProgress.splice(index, 1, prog)
    } else {
      state.localMediaProgress.push(prog)
    }
  },
  removeLocalMediaProgress(state, id) {
    state.localMediaProgress = state.localMediaProgress.filter((lmp) => lmp.id != id)
  },
  removeLocalMediaProgressForItem(state, llid) {
    state.localMediaProgress = state.localMediaProgress.filter((lmp) => lmp.localLibraryItemId !== llid)
  },
  setLastSearch(state, val) {
    state.lastSearch = val
  },
  setSelectedPlaylistItems(state, items) {
    state.selectedPlaylistItems = items
  },
  setShowPlaylistsAddCreateModal(state, val) {
    state.showPlaylistsAddCreateModal = val
  },
  showSelectLocalFolderModal(state, data) {
    state.localFolderSelectData = data
    state.showSelectLocalFolderModal = true
  },
  setShowSelectLocalFolderModal(state, val) {
    state.showSelectLocalFolderModal = val
  },
  setHapticFeedback(state, val) {
    state.hapticFeedback = val || 'LIGHT'
  },
  setShowRSSFeedOpenCloseModal(state, val) {
    state.showRSSFeedOpenCloseModal = val
  },
  setRSSFeedOpenCloseModal(state, entity) {
    state.rssFeedEntity = entity
    state.showRSSFeedOpenCloseModal = true
  }
}
