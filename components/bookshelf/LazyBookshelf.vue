<template>
  <div id="bookshelf" class="w-full max-w-full" :class="{ 'is-view-changing': isViewChanging }" :style="{ '--view-fade-ms': viewFadeMs + 'ms' }">
    <div v-for="shelf in totalShelves" :id="`shelf-${shelf - 1}`" :key="shelf" class="w-full relative" :style="{ height: shelfHeight + 'px' }" />

    <!-- Loading, offline, error, empty and no-matches are five different
         situations. Previously a failed fetch left this blank forever, because
         `initialized` never flipped. -->
    <div v-if="viewState !== 'ready'" class="w-full absolute top-0 left-0 right-0">
      <ui-state-message :state="viewState" :title-key="emptyTitleKey" @retry="retryFetch" />
      <div v-if="viewState === 'noResults' && hasFilter" class="w-full flex justify-center pb-8">
        <ui-btn @click="clearFilter">{{ $strings.ButtonClearFilter }}</ui-btn>
      </div>
    </div>
  </div>
</template>

<script>
import bookshelfCardsHelpers from '@/mixins/bookshelfCardsHelpers'
import { resolveViewState } from '@/utils/appStates'
import { categoryOfFilter } from '@/utils/categoryFilter'
import { removeShelfEntity, shelfColumns } from '@/utils/shelfEntities'
import { shouldAnimateViewChange, viewTransitionDuration } from '@/utils/viewTransition'

export default {
  props: {
    page: String,
    seriesId: String,
    viewMode: String
  },
  mixins: [bookshelfCardsHelpers],
  data() {
    return {
      routeFullPath: null,
      entitiesPerShelf: 2,
      bookshelfHeight: 0,
      bookshelfWidth: 0,
      bookshelfMarginLeft: 0,
      shelvesPerPage: 0,
      currentPage: 0,
      booksPerFetch: 20,
      initialized: false,
      currentSFQueryString: null,
      isFetchingEntities: false,
      entities: [],
      totalEntities: 0,
      totalShelves: 0,
      entityComponentRefs: {},
      entityIndexesMounted: [],
      pagesLoaded: {},
      isFirstInit: false,
      // Bumped by every reset. A response that belongs to an older one is dropped
      // instead of being written into the new list.
      generation: 0,
      retryTimer: null,
      localLibraryItems: [],
      fetchError: null,
      isViewChanging: false,
      viewChangeTimer: null
    }
  },
  watch: {
    showBookshelfListView(newVal, oldVal) {
      // One crossfade over the whole container. A transition group across a
      // thousand recycled cards would be both slow and visually chaotic.
      if (
        shouldAnimateViewChange({
          from: oldVal === undefined ? null : String(oldVal),
          to: String(newVal),
          motionMode: this.motionMode,
          itemCount: this.entities.length
        })
      ) {
        this.runViewChange()
      } else {
        this.resetEntities()
      }
    },
    seriesId() {
      this.resetEntities()
    }
  },
  computed: {
    motionMode() {
      return this.$store.getters['globals/motionMode']
    },
    viewFadeMs() {
      return viewTransitionDuration(this.motionMode)
    },
    viewState() {
      return resolveViewState({
        isLoading: !this.initialized && this.isFetchingEntities,
        error: this.fetchError,
        isOffline: !this.$store.state.networkConnected,
        itemCount: this.entities.length,
        hasFilter: this.hasFilter
      })
    },
    emptyTitleKey() {
      if (this.viewState !== 'empty') return null
      if (this.page === 'collections') return 'MessageNoCollections'
      if (this.page === 'series') return 'MessageNoSeries'
      if (this.page === 'playlists') return 'MessageNoUserPlaylists'
      return 'MessageBookshelfEmpty'
    },
    user() {
      return this.$store.state.user.user
    },
    isBookEntity() {
      return this.entityName === 'books' || this.entityName === 'series-books'
    },
    bookshelfListView() {
      return this.$store.state.globals.bookshelfListView
    },
    showBookshelfListView() {
      if (this.page === 'books' && this.viewMode) return this.viewMode === 'compact'
      return this.isBookEntity && this.bookshelfListView
    },
    sortingIgnorePrefix() {
      return this.$store.getters['getServerSetting']('sortingIgnorePrefix')
    },
    entityName() {
      return this.page
    },
    hasFilter() {
      if (this.page === 'series' || this.page === 'collections' || this.page === 'playlists') return false
      return this.filterBy !== 'all'
    },
    orderBy() {
      return this.$store.getters['user/getUserSetting']('mobileOrderBy')
    },
    orderDesc() {
      return this.$store.getters['user/getUserSetting']('mobileOrderDesc')
    },
    filterBy() {
      return this.$store.getters['user/getUserSetting']('mobileFilterBy')
    },
    collapseSeries() {
      return this.$store.getters['user/getUserSetting']('collapseSeries')
    },
    collapseBookSeries() {
      return this.$store.getters['user/getUserSetting']('collapseBookSeries')
    },
    isCoverSquareAspectRatio() {
      return this.bookCoverAspectRatio === 1
    },
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    columns() {
      return shelfColumns(this.bookshelfWidth, { edge: this.shelfEdge, gap: this.shelfGap, wide: !this.isBookEntity })
    },
    entityWidth() {
      if (this.showBookshelfListView) return this.bookshelfWidth - this.shelfEdge * 2
      return this.columns.width
    },
    entityHeight() {
      if (this.showBookshelfListView) return 88
      if (this.isBookEntity && !this.isCoverSquareAspectRatio) return this.entityWidth * 1.6
      return this.entityWidth
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    currentLibraryMediaType() {
      return this.$store.getters['libraries/getCurrentLibraryMediaType']
    },
    shelfHeight() {
      if (this.showBookshelfListView) return this.entityHeight + 8
      // Room below the cover for a two-line title, then the author, then what it is sorted by.
      const sortLine = ['mtimeMs', 'birthtimeMs', 'addedAt', 'media.duration', 'size', 'media.numTracks'].includes(this.orderBy) && this.page === 'books'
      return this.entityHeight + (this.isBookEntity ? 84 : 66) + (sortLine ? 18 : 0)
    },
    shelfEdge() {
      if (typeof window === 'undefined') return 14
      const parsed = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--shelf-edge'))
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 14
    },
    shelfGap() {
      // Read from the same token the rails use, so density is tuned in one
      // place. This was a bare 24 baked into the layout maths, which meant the
      // gap could not be changed without changing items-per-row.
      if (typeof window === 'undefined') return 8
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--shelf-gap')
      const parsed = parseFloat(raw)
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 8
    },
    totalEntityCardWidth() {
      if (this.showBookshelfListView) return this.entityWidth
      // Includes the inter-card gutter
      return this.entityWidth + this.shelfGap
    },
  },
  methods: {
    clearFilter() {
      this.$store.dispatch('user/updateUserSettings', {
        mobileFilterBy: 'all'
      })
    },
    async fetchEntities(page) {
      const startIndex = page * this.booksPerFetch

      const generation = this.generation
      this.isFetchingEntities = true

      if (!this.initialized) {
        this.currentSFQueryString = this.buildSearchParams()
      }

      const entityPath = this.entityName === 'books' || this.entityName === 'series-books' ? `items` : this.entityName
      const sfQueryString = this.currentSFQueryString ? this.currentSFQueryString + '&' : ''
      const fullQueryString = `?${sfQueryString}limit=${this.booksPerFetch}&page=${page}&minified=1&include=rssfeed,numEpisodesIncomplete`

      const categoryId = this.entityName === 'books' ? categoryOfFilter(this.filterBy) : null
      const request = categoryId
        ? this.$store.dispatch('categories/page', { categoryId, orderBy: this.orderBy, orderDesc: this.orderDesc, limit: this.booksPerFetch, page })
        : this.$nativeHttp.get(`/api/libraries/${this.currentLibraryId}/${entityPath}${fullQueryString}`)
      const payload = await request.catch((error) => {
        console.error('failed to fetch books', error)
        return null
      })

      // The filter, sort or library changed while this was in flight.
      if (generation !== this.generation || this._isDestroyed) return

      this.isFetchingEntities = false
      if (!payload?.results) {
        // Recorded rather than swallowed: without this the shelf stays
        // uninitialised and shows a blank page with no explanation.
        this.fetchError = new Error('Failed to load library')
        // Forget the page so it is asked for again, on the next scroll or here.
        this.$delete(this.pagesLoaded, page)
        if (this.initialized) this.scheduleRetry()
        return
      }
      if (payload.results) {
        this.fetchError = null
        if (!this.initialized) {
          this.initialized = true
          this.totalEntities = payload.total
          this.totalShelves = Math.ceil(this.totalEntities / this.entitiesPerShelf)
          this.entities = new Array(this.totalEntities)
          this.$eventBus.$emit('bookshelf-total-entities', this.totalEntities)
        }

        for (let i = 0; i < payload.results.length; i++) {
          const index = i + startIndex
          this.entities[index] = payload.results[i]
          if (this.entityComponentRefs[index]) {
            this.entityComponentRefs[index].setEntity(this.entities[index])

            if (this.isBookEntity) {
              const localLibraryItem = this.localLibraryItems.find((lli) => lli.libraryItemId == this.entities[index].id)
              if (localLibraryItem) {
                this.entityComponentRefs[index].setLocalLibraryItem(localLibraryItem)
              }
            }
          }
        }
      }
    },
    async loadPage(page) {
      if (!this.currentLibraryId) {
        console.error('[LazyBookshelf] loadPage current library id not set')
        return
      }
      this.pagesLoaded[page] = true
      await this.fetchEntities(page)
    },
    scheduleRetry() {
      clearTimeout(this.retryTimer)
      this.retryTimer = setTimeout(() => this.handleScroll(this.currScrollTop || 0), 5000)
    },
    mountEntites(fromIndex, toIndex) {
      for (let i = fromIndex; i < toIndex; i++) {
        if (!this.entityIndexesMounted.includes(i)) {
          this.cardsHelpers.mountEntityCard(i)
        }
      }
    },
    handleScroll(scrollTop) {
      this.currScrollTop = scrollTop
      if (!this.initialized || !this.totalShelves) return
      var firstShelfIndex = Math.floor(scrollTop / this.shelfHeight)
      var lastShelfIndex = Math.ceil((scrollTop + this.bookshelfHeight) / this.shelfHeight)
      lastShelfIndex = Math.min(this.totalShelves - 1, lastShelfIndex)

      var firstBookIndex = firstShelfIndex * this.entitiesPerShelf
      var lastBookIndex = lastShelfIndex * this.entitiesPerShelf + this.entitiesPerShelf
      lastBookIndex = Math.min(this.totalEntities, lastBookIndex)

      var firstBookPage = Math.floor(firstBookIndex / this.booksPerFetch)
      var lastBookPage = Math.floor((lastBookIndex - 1) / this.booksPerFetch)
      if (!this.pagesLoaded[firstBookPage]) {
        this.loadPage(firstBookPage)
      }
      if (!this.pagesLoaded[lastBookPage]) {
        this.loadPage(lastBookPage)
      }

      // Destroy cards out of view. Removing only the element keeps the component,
      // its listeners and its store subscriptions alive for the whole session.
      this.entityIndexesMounted = this.entityIndexesMounted.filter((_index) => {
        if (_index >= firstBookIndex && _index < lastBookIndex) return true
        this.entityComponentRefs[_index]?.destroy()
        delete this.entityComponentRefs[_index]
        return false
      })
      this.mountEntites(firstBookIndex, lastBookIndex)
    },
    destroyEntityComponents() {
      Object.values(this.entityComponentRefs).forEach((card) => card.destroy())
      this.entityComponentRefs = {}
      this.entityIndexesMounted = []
    },
    setDownloads() {
      if (this.entityName === 'books') {
        this.entities = []
        // TOOD: Sort and filter here
        this.totalEntities = this.entities.length
        this.totalShelves = Math.ceil(this.totalEntities / this.entitiesPerShelf)
      } else {
        // TODO: Support offline series and collections
        this.entities = []
        this.totalEntities = 0
        this.totalShelves = 0
      }
      this.$eventBus.$emit('bookshelf-total-entities', this.totalEntities)
    },
    runViewChange() {
      clearTimeout(this.viewChangeTimer)
      this.isViewChanging = true
      // Rebuild while the container is faded out, then release it. The rebuild
      // is synchronous enough that a single timer covers both halves.
      this.viewChangeTimer = setTimeout(async () => {
        await this.resetEntities()
        this.isViewChanging = false
        this.viewChangeTimer = null
      }, this.viewFadeMs)
    },
    retryFetch() {
      this.fetchError = null
      this.resetEntities()
    },
    async resetEntities() {
      const generation = ++this.generation
      clearTimeout(this.retryTimer)
      this.isFetchingEntities = false
      this.destroyEntityComponents()
      this.pagesLoaded = {}
      this.entities = []
      this.totalShelves = 0
      this.totalEntities = 0
      this.currentPage = 0
      this.initialized = false
      this.fetchError = null

      this.initSizeData()
      if (this.user) {
        await this.loadPage(0)
        if (generation !== this.generation || this._isDestroyed) return
        // The shelf rows are rendered from totalShelves, so wait for them.
        await this.$nextTick()
        this.handleScroll(window['bookshelf-wrapper']?.scrollTop || 0)
      }
    },
    /** Redraw the cards in view after an item has left the list. */
    async rebuildInView() {
      this.destroyEntityComponents()
      this.totalShelves = Math.ceil(this.totalEntities / this.entitiesPerShelf)
      await this.$nextTick()
      this.handleScroll(this.currScrollTop || 0)
    },
    initSizeData() {
      var bookshelf = document.getElementById('bookshelf')
      if (!bookshelf) {
        console.error('Failed to init size data')
        return
      }
      const { clientWidth } = bookshelf
      // The scroller, not the shelf: the shelf is as tall as the whole library.
      this.bookshelfHeight = document.getElementById('bookshelf-wrapper')?.clientHeight || bookshelf.clientHeight
      this.bookshelfWidth = clientWidth
      this.entitiesPerShelf = this.showBookshelfListView ? 1 : this.columns.columns
      this.shelvesPerPage = Math.ceil(this.bookshelfHeight / this.shelfHeight) + 2
      this.bookshelfMarginLeft = this.shelfEdge

      const entitiesPerPage = this.shelvesPerPage * this.entitiesPerShelf
      this.booksPerFetch = Math.ceil(entitiesPerPage / 20) * 20 // Round up to the nearest 20

      if (this.totalEntities) {
        this.totalShelves = Math.ceil(this.totalEntities / this.entitiesPerShelf)
      }
    },
    async init() {
      if (this.isFirstInit) return
      if (!this.user) {
        // Offline support not available
        await this.resetEntities()
        this.$eventBus.$emit('bookshelf-total-entities', 0)
        return
      }

      this.localLibraryItems = await this.$db.getLocalLibraryItems(this.currentLibraryMediaType)
      console.log('Local library items loaded for lazy bookshelf', this.localLibraryItems.length)

      this.isFirstInit = true
      await this.resetEntities()

      // Set last scroll position for this bookshelf page
      if (this.$store.state.lastBookshelfScrollData[this.page] && window['bookshelf-wrapper']) {
        const { path, scrollTop } = this.$store.state.lastBookshelfScrollData[this.page]
        if (path === this.routeFullPath) {
          // Exact path match with query so use scroll position
          window['bookshelf-wrapper'].scrollTop = scrollTop
        }
      }
    },
    scroll(e) {
      if (!e || !e.target) return
      if (!this.user) return
      var { scrollTop } = e.target
      this.handleScroll(scrollTop)
    },
    buildSearchParams() {
      if (this.page === 'search' || this.page === 'collections') {
        return ''
      } else if (this.page === 'series') {
        // Sort by name ascending
        let searchParams = new URLSearchParams()
        searchParams.set('sort', 'name')
        searchParams.set('desc', 0)
        return searchParams.toString()
      }

      let searchParams = new URLSearchParams()
      if (this.page === 'series-books') {
        searchParams.set('filter', `series.${this.$encode(this.seriesId)}`)
        if (this.collapseBookSeries) {
          searchParams.set('collapseseries', 1)
        }
      } else {
        if (this.filterBy && this.filterBy !== 'all') {
          searchParams.set('filter', this.filterBy)
        }
        if (this.orderBy) {
          searchParams.set('sort', this.orderBy)
          searchParams.set('desc', this.orderDesc ? 1 : 0)
        }
        if (this.collapseSeries) {
          searchParams.set('collapseseries', 1)
        }
      }
      return searchParams.toString()
    },
    checkUpdateSearchParams() {
      const newSearchParams = this.buildSearchParams()
      let currentQueryString = window.location.search
      if (currentQueryString && currentQueryString.startsWith('?')) currentQueryString = currentQueryString.slice(1)

      if (newSearchParams === '' && !currentQueryString) {
        return false
      }
      if (newSearchParams !== this.currentSFQueryString || newSearchParams !== currentQueryString) {
        const queryString = newSearchParams ? `?${newSearchParams}` : ''
        let newurl = window.location.protocol + '//' + window.location.host + window.location.pathname + queryString
        window.history.replaceState({ path: newurl }, '', newurl)

        this.routeFullPath = window.location.pathname + (window.location.search || '') // Update for saving scroll position
        return true
      }

      return false
    },
    settingsUpdated(settings) {
      const wasUpdated = this.checkUpdateSearchParams()
      if (wasUpdated) {
        this.resetEntities()
      }
    },
    libraryChanged() {
      if (this.currentLibraryMediaType !== 'book' && (this.page === 'series' || this.page === 'collections' || this.page === 'series-books')) {
        this.$router.replace('/bookshelf')
        return
      }

      if (this.hasFilter) {
        this.clearFilter()
      } else {
        this.resetEntities()
      }
    },
    libraryItemAdded(libraryItem) {
      // TODO: Check if item would be on this shelf
      this.resetEntities()
    },
    libraryItemUpdated(libraryItem) {
      if (this.entityName === 'books' || this.entityName === 'series-books') {
        var indexOf = this.entities.findIndex((ent) => ent && ent.id === libraryItem.id)
        if (indexOf >= 0) {
          this.entities[indexOf] = libraryItem
          if (this.entityComponentRefs[indexOf]) {
            this.entityComponentRefs[indexOf].setEntity(libraryItem)

            if (this.isBookEntity) {
              var localLibraryItem = this.localLibraryItems.find((lli) => lli.libraryItemId == libraryItem.id)
              if (localLibraryItem) {
                this.entityComponentRefs[indexOf].setLocalLibraryItem(localLibraryItem)
              }
            }
          }
        }
      }
    },
    libraryItemRemoved(libraryItem) {
      if (this.entityName === 'books' || this.entityName === 'series-books') {
        const result = removeShelfEntity(this.entities, libraryItem.id, this.pagesLoaded, this.booksPerFetch)
        // An item that has not been loaded still shortens the list by one, and
        // there is no telling where, so start over from the server.
        if (!result) return this.resetEntities()
        this.entities = result.entities
        this.pagesLoaded = result.pagesLoaded
        this.totalEntities = this.entities.length
        this.$eventBus.$emit('bookshelf-total-entities', this.totalEntities)
        this.rebuildInView()
      }
    },
    libraryItemsAdded(libraryItems) {
      // TODO: Check if item would be on this shelf
      this.resetEntities()
    },
    libraryItemsUpdated(libraryItems) {
      libraryItems.forEach((ab) => {
        this.libraryItemUpdated(ab)
      })
    },
    localLibraryItemRemoved(id) {
      this.localLibraryItems = this.localLibraryItems.filter((item) => item.id !== id)
      Object.values(this.entityComponentRefs).forEach((card) => card.localLibraryItem?.id === id && card.setLocalLibraryItem(null))
    },
    screenOrientationChange() {
      setTimeout(() => {
        console.log('LazyBookshelf Screen orientation change')
        this.resetEntities()
      }, 50)
    },
    initListeners() {
      const bookshelf = document.getElementById('bookshelf-wrapper')
      if (bookshelf) {
        bookshelf.addEventListener('scroll', this.scroll)
      }

      this.$eventBus.$on('library-changed', this.libraryChanged)
      this.$eventBus.$on('user-settings', this.settingsUpdated)
      this.$eventBus.$on('local-library-item-removed', this.localLibraryItemRemoved)

      this.$socket.$on('item_updated', this.libraryItemUpdated)
      this.$socket.$on('item_added', this.libraryItemAdded)
      this.$socket.$on('item_removed', this.libraryItemRemoved)
      this.$socket.$on('items_updated', this.libraryItemsUpdated)
      this.$socket.$on('items_added', this.libraryItemsAdded)

      if (screen.orientation) {
        // Not available on ios
        screen.orientation.addEventListener('change', this.screenOrientationChange)
      } else {
        document.addEventListener('orientationchange', this.screenOrientationChange)
      }
    },
    removeListeners() {
      const bookshelf = document.getElementById('bookshelf-wrapper')
      if (bookshelf) {
        bookshelf.removeEventListener('scroll', this.scroll)
      }

      this.$eventBus.$off('library-changed', this.libraryChanged)
      this.$eventBus.$off('user-settings', this.settingsUpdated)
      this.$eventBus.$off('local-library-item-removed', this.localLibraryItemRemoved)

      this.$socket.$off('item_updated', this.libraryItemUpdated)
      this.$socket.$off('item_added', this.libraryItemAdded)
      this.$socket.$off('item_removed', this.libraryItemRemoved)
      this.$socket.$off('items_updated', this.libraryItemsUpdated)
      this.$socket.$off('items_added', this.libraryItemsAdded)

      if (screen.orientation) {
        // Not available on ios
        screen.orientation.removeEventListener('change', this.screenOrientationChange)
      } else {
        document.removeEventListener('orientationchange', this.screenOrientationChange)
      }
    }
  },
  updated() {
    this.routeFullPath = window.location.pathname + (window.location.search || '')
  },
  mounted() {
    this.routeFullPath = window.location.pathname + (window.location.search || '')

    this.init()
    this.initListeners()
  },
  beforeDestroy() {
    this.removeListeners()
    // A pending view change would otherwise rebuild entities into a component
    // that no longer exists.
    clearTimeout(this.viewChangeTimer)
    clearTimeout(this.retryTimer)
    this.destroyEntityComponents()

    // Set bookshelf scroll position for specific bookshelf page and query
    if (window['bookshelf-wrapper']) {
      this.$store.commit('setLastBookshelfScrollData', { scrollTop: window['bookshelf-wrapper'].scrollTop || 0, path: this.routeFullPath, name: this.page })
    }
  }
}
</script>

<style scoped>
#bookshelf {
  transition: opacity var(--view-fade-ms, 220ms) var(--ease-night-move);
}

#bookshelf.is-view-changing {
  opacity: 0;
}
</style>
