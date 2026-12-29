<template>
  <div class="w-full h-full">
    <bookshelf-item-list v-if="section !== 'all'" :section="section" />
    <div v-else-if="viewMode === 'rails'" class="w-full pb-4">
      <widgets-loading-spinner v-if="isLoading && !shelves.length" class="mx-auto mt-10" />
      <bookshelf-shelf v-for="shelf in shownShelves" :key="shelf.id" :shelf-id="shelf.id" :label="getShelfLabel(shelf)" :entities="shelf.entities" :type="shelf.type" />
      <ui-state-message v-if="!isLoading && !shelves.length" :state="loadError ? 'error' : 'empty'" @retry="fetchRails" />
    </div>
    <bookshelf-lazy-bookshelf v-else page="books" :view-mode="viewMode" />
  </div>
</template>

<script>
import { categoryOfFilter } from '@/utils/categoryFilter'
import { buildLibraryItemsQuery, getLibraryItemsTotal } from '@/utils/libraryItemsQuery'

export default {
  async asyncData({ store, query }) {
    if (query.filter) {
      await store.dispatch('user/updateUserSettings', { mobileFilterBy: query.filter })
      store.commit('globals/setLibrarySection', 'all')
    }
  },
  data() {
    return {
      shelves: [],
      isLoading: false,
      loadError: false,
      fetchRequestId: 0
    }
  },
  computed: {
    section() {
      return this.$store.state.globals.librarySection
    },
    shownShelves() {
      return this.$store.getters['globals/withoutRemoved'](this.shelves).filter((shelf) => shelf.entities.length)
    },
    showsRails() {
      return this.section === 'all' && this.viewMode === 'rails'
    },
    viewMode() {
      return this.$store.state.globals.libraryViewMode || 'rails'
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    filterBy() {
      return this.$store.getters['user/getUserSetting']('mobileFilterBy') || 'all'
    },
    orderBy() {
      return this.$store.getters['user/getUserSetting']('mobileOrderBy')
    },
    orderDesc() {
      return this.$store.getters['user/getUserSetting']('mobileOrderDesc')
    },
    collapseSeries() {
      return this.$store.getters['user/getUserSetting']('collapseSeries')
    },
    currentLibraryMediaType() {
      return this.$store.getters['libraries/getCurrentLibraryMediaType']
    },
    libraryItemsQuery() {
      return buildLibraryItemsQuery({
        filterBy: this.filterBy,
        orderBy: this.orderBy,
        orderDesc: this.orderDesc,
        collapseSeries: this.collapseSeries
      })
    }
  },
  watch: {
    showsRails(shown) {
      if (shown) this.fetchRails()
    },
    currentLibraryId() {
      if (this.showsRails) this.fetchRails()
    },
    libraryItemsQuery() {
      if (this.showsRails) this.fetchRails()
    }
  },
  methods: {
    getShelfLabel(shelf) {
      if (shelf.labelStringKey && this.$strings[shelf.labelStringKey]) return this.$strings[shelf.labelStringKey]
      return shelf.label
    },
    getAllItemsLabel() {
      const label = this.currentLibraryMediaType === 'podcast' ? this.$strings.LabelAllPodcasts : this.$strings.LabelAllBooks
      return label
    },
    emitTotalEntities(total) {
      this.$eventBus.$emit('bookshelf-total-entities', total)
    },
    async fetchRails() {
      const requestId = ++this.fetchRequestId
      if (!this.currentLibraryId) {
        this.shelves = []
        this.emitTotalEntities(0)
        return
      }
      this.isLoading = true

      const categoryId = categoryOfFilter(this.filterBy)
      const [categories, itemsPayload] = await Promise.all([
        this.$nativeHttp.get(`/api/libraries/${this.currentLibraryId}/personalized?limit=24&include=rssfeed,numEpisodesIncomplete`).catch(() => null),
        (categoryId
          ? this.$store.dispatch('categories/page', { categoryId, orderBy: this.orderBy, orderDesc: this.orderDesc, limit: 24 })
          : this.$nativeHttp.get(`/api/libraries/${this.currentLibraryId}/items?${this.libraryItemsQuery}`)
        ).catch(() => null)
      ])

      if (requestId !== this.fetchRequestId) return
      this.isLoading = false

      const total = getLibraryItemsTotal(itemsPayload)
      this.loadError = total === null
      if (total === null) {
        this.shelves = []
        this.emitTotalEntities(0)
        return
      }

      const allItemsShelf = itemsPayload.results.length
        ? [
            {
              id: 'all-library-items',
              label: this.getAllItemsLabel(),
              type: this.currentLibraryMediaType,
              entities: itemsPayload.results
            }
          ]
        : []

      if (this.filterBy && this.filterBy !== 'all') {
        this.shelves = allItemsShelf
      } else {
        const personalizedShelves = Array.isArray(categories) ? categories.filter((category) => category.entities?.length) : []
        this.shelves = [...allItemsShelf, ...personalizedShelves]
      }
      this.emitTotalEntities(total)
    }
  },
  async mounted() {
    const mode = await this.$localStore.getLibraryViewMode()
    this.$store.commit('globals/setLibraryViewMode', mode)
    if (this.showsRails && !this.isLoading && !this.shelves.length) this.fetchRails()
  }
}
</script>
