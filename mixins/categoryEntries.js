import { resolveViewState } from '@/utils/appStates'

/** The books behind the category screens, kept in step with the current library. */
export default {
  computed: {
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
    '$store.state.libraries.currentLibraryId'() {
      if (this.$store.getters['libraries/getCurrentLibraryMediaType'] === 'book') this.loadCategories()
      else this.$router.replace('/bookshelf')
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
