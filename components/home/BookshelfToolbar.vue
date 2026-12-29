<template>
  <div class="w-full">
    <div class="flex items-center gap-0.5 pl-6 pr-2 py-1">
      <div class="min-w-0 flex-1">
        <h1 v-if="!seriesBookPage" class="ns-title text-[2rem] truncate">{{ entityTitle }}</h1>
        <p class="text-on-surface-variant" :class="seriesBookPage ? 'text-lg' : ''">{{ countText }}</p>
      </div>
      <template v-if="showsAllItems">
        <ui-icon-btn borderless :aria-label="$strings.ButtonChangeLibraryView" :icon="libraryModeIcon" @click="showViewModeModal = true" />
        <ui-icon-btn :borderless="!hasFilters" :fill="hasFilters" :aria-label="$strings.ButtonFilterLibrary" icon="filter_alt" @click="showFilterModal = true" />
        <ui-icon-btn borderless :aria-label="$strings.ButtonSortLibrary" icon="sort" @click="showSortModal = true" />
      </template>
      <template v-if="seriesBookPage">
        <ui-icon-btn borderless :aria-label="$strings.ButtonChangeLibraryView" :icon="!bookshelfListView ? 'view_list' : 'grid_view'" @click="changeView" />
        <ui-icon-btn borderless :aria-label="$strings.LabelDownload" icon="download" @click="downloadSeries" />
      </template>
      <ui-icon-btn v-if="menuItems.length" borderless :aria-label="$strings.ButtonMoreOptions" icon="more_vert" @click="showMoreMenuDialog = true" />
    </div>

    <home-library-category-chips v-if="showsAllItems && isBookLibrary" :filter-by="settings.mobileFilterBy || 'all'" @change="applyCategoryChip" />

    <modals-order-modal v-model="showSortModal" :order-by.sync="settings.mobileOrderBy" :descending.sync="settings.mobileOrderDesc" @change="updateOrder" />
    <modals-filter-modal v-model="showFilterModal" :filter-by.sync="settings.mobileFilterBy" @change="updateFilter" />
    <modals-library-view-mode-modal v-model="showViewModeModal" :mode="libraryViewMode" @select="setLibraryViewMode" />
    <modals-dialog v-model="showMoreMenuDialog" :title="$strings.ButtonMoreOptions" :items="menuItems" @action="clickMenuAction" />
  </div>
</template>

<script>
export default {
  data() {
    return {
      showSortModal: false,
      showFilterModal: false,
      showViewModeModal: false,
      settings: {},
      totalEntities: 0,
      showMoreMenuDialog: false
    }
  },
  computed: {
    librarySection() {
      return this.$store.state.globals.librarySection
    },
    showsAllItems() {
      return this.page === 'library' && this.librarySection === 'all'
    },
    countText() {
      if (!this.totalEntities) return ''
      const count = this.$formatNumber(this.totalEntities)
      if (this.page === 'series' && !this.seriesBookPage) return this.$getString('LabelSeriesCount', [count])
      if (this.page === 'categories') return this.$getString('LabelCategoriesCount', [count])
      if (this.page === 'authors') return this.$getString('LabelAuthorsCount', [count])
      if (this.page === 'collections') return this.$getString('LabelCollectionsCount', [count])
      if (this.page === 'playlists') return this.$getString('LabelPlaylistsCount', [count])
      if (this.isPodcast) return this.$getString('LabelItemsCount', [this.$formatNumber(this.totalEntities)])
      return this.totalEntities === 1 ? this.$strings.LabelOneBook : this.$getString('LabelBooksCount', [this.$formatNumber(this.totalEntities)])
    },
    bookshelfListView: {
      get() {
        return this.$store.state.globals.bookshelfListView
      },
      set(val) {
        this.$localStore.setBookshelfListView(val)
        this.$store.commit('globals/setBookshelfListView', val)
      }
    },
    libraryViewMode() {
      return this.$store.state.globals.libraryViewMode || 'rails'
    },
    libraryModeIcon() {
      if (this.libraryViewMode === 'compact') return 'format_list_bulleted'
      if (this.libraryViewMode === 'grid') return 'grid_view'
      return 'view_list'
    },
    currentLibraryMediaType() {
      return this.$store.getters['libraries/getCurrentLibraryMediaType']
    },
    isBookLibrary() {
      return this.currentLibraryMediaType === 'book'
    },
    hasFilters() {
      return (this.$store.getters['user/getUserSetting']('mobileFilterBy') || 'all') !== 'all'
    },
    page() {
      var routeName = this.$route.name || ''
      return routeName.split('-')[1]
    },
    seriesBookPage() {
      return this.$route.name == 'bookshelf-series-id'
    },
    routeQuery() {
      return this.$route.query || {}
    },
    entityTitle() {
      if (this.page === 'library') {
        if (this.librarySection === 'progress') return this.$strings.LabelInProgress
        if (this.librarySection === 'downloaded') return this.$strings.LabelDownloaded
        return this.isPodcast ? this.$strings.LabelPodcasts : this.$strings.LabelBooks
      } else if (this.page === 'playlists') {
        return this.$strings.ButtonPlaylists
      } else if (this.page === 'series') {
        return this.$strings.LabelSeries
      } else if (this.page === 'collections') {
        return this.$strings.ButtonCollections
      } else if (this.page === 'categories') {
        return this.$strings.LabelCategories
      } else if (this.page === 'authors') {
        return this.$strings.LabelAuthors
      }
      return ''
    },
    isPodcast() {
      return this.$store.getters['libraries/getCurrentLibraryMediaType'] === 'podcast'
    },
    menuItems() {
      if (this.page === 'library' && this.librarySection === 'progress') {
        return this.totalEntities ? [{ text: this.$strings.ButtonClearOldTitles, value: 'clear_old_titles', icon: 'history' }] : []
      }
      if (!this.isBookLibrary || !(this.showsAllItems || this.seriesBookPage)) return []

      if (this.seriesBookPage) {
        return [
          {
            text: this.$strings.LabelCollapseSeries,
            value: 'collapse_subseries',
            icon: this.settings.collapseBookSeries ? 'check_box' : 'check_box_outline_blank'
          }
        ]
      } else {
        return [
          {
            text: this.$strings.LabelCollapseSeries,
            value: 'collapse_series',
            icon: this.settings.collapseSeries ? 'check_box' : 'check_box_outline_blank'
          }
        ]
      }
    }
  },
  methods: {
    clickMenuAction(action) {
      this.showMoreMenuDialog = false
      if (action === 'collapse_series') {
        this.settings.collapseSeries = !this.settings.collapseSeries
        this.saveSettings()
      } else if (action === 'collapse_subseries') {
        this.settings.collapseBookSeries = !this.settings.collapseBookSeries
        this.saveSettings()
      } else if (action === 'clear_old_titles') {
        this.$eventBus.$emit('clear-old-titles')
      }
    },
    updateOrder() {
      this.saveSettings()
    },
    updateFilter() {
      this.saveSettings()
    },
    applyCategoryChip(value) {
      this.settings.mobileFilterBy = value
      this.saveSettings()
    },
    saveSettings() {
      this.$store.dispatch('user/updateUserSettings', this.settings)
    },
    async init() {
      this.bookshelfListView = await this.$localStore.getBookshelfListView()
      const mode = await this.$localStore.getLibraryViewMode()
      this.$store.commit('globals/setLibraryViewMode', mode)
      this.settings = { ...this.$store.state.user.settings }
      this.bookshelfReady = true
    },
    settingsUpdated(settings) {
      for (const key in settings) {
        this.settings[key] = settings[key]
      }
    },
    setTotalEntities(total) {
      this.totalEntities = total
    },
    async changeView() {
      this.bookshelfListView = !this.bookshelfListView
      await this.$hapticsImpact()
    },
    async setLibraryViewMode(mode) {
      this.$store.commit('globals/setLibraryViewMode', mode)
      await this.$localStore.setLibraryViewMode(mode)
      await this.$hapticsImpact()
    },
    downloadSeries() {
      console.log('Download Series click')
      this.$eventBus.$emit('download-series-click')
    }
  },
  mounted() {
    this.init()
    this.$eventBus.$on('bookshelf-total-entities', this.setTotalEntities)
    this.$eventBus.$on('user-settings', this.settingsUpdated)
  },
  beforeDestroy() {
    this.$eventBus.$off('bookshelf-total-entities', this.setTotalEntities)
    this.$eventBus.$off('user-settings', this.settingsUpdated)
  }
}
</script>
