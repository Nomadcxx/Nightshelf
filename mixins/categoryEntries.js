import { resolveViewState } from '@/utils/appStates'

/** The books behind the category screens, kept in step with the current library. */
export default {
  computed: {
    libraryId() {
      return this.$store.getters['libraries/getCurrentLibrary']?.id
    },
    entries() {
      return this.$store.state.categories.entries
    },
    viewState() {
      const { isLoading, error, loadedAt } = this.$store.state.categories
      return resolveViewState({
        isLoading: isLoading || (!loadedAt && !error),
        error: this.entries.length ? null : error,
        isOffline: !this.$store.state.networkConnected,
        itemCount: this.entries.length
      })
    }
  },
  watch: {
    // Also changes when a connection is made after opening offline.
    libraryId(id) {
      if (this.$store.getters['libraries/getCurrentLibraryMediaType'] === 'podcast') this.$router.replace('/bookshelf')
      else if (id) this.loadCategories()
    }
  },
  methods: {
    loadCategories(options) {
      return this.$store.dispatch('categories/load', options)
    }
  },
  created() {
    this.loadCategories()
  }
}
