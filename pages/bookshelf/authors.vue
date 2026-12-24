<template>
  <div class="px-4 pt-2 pb-6">
    <ui-state-message v-if="viewState !== 'ready'" :state="viewState" @retry="init" />
    <div class="grid gap-x-3 gap-y-6 justify-items-center" style="grid-template-columns: repeat(auto-fill, minmax(104px, 1fr))">
      <cards-author-card v-for="author in authors" :key="author.id" :author="author" :width="104" />
    </div>
  </div>
</template>

<script>
import { resolveViewState } from '@/utils/appStates'

export default {
  data() {
    return {
      loading: true,
      loadError: null,
      authors: [],
      loadedLibraryId: null
    }
  },
  computed: {
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    viewState() {
      return resolveViewState({
        isLoading: this.loading,
        error: this.loadError,
        isOffline: !this.$store.state.networkConnected,
        itemCount: this.authors.length
      })
    }
  },
  methods: {
    async init() {
      if (!this.currentLibraryId) {
        return
      }
      this.loading = true
      this.loadError = null
      this.loadedLibraryId = this.currentLibraryId
      // The failure was previously swallowed into an empty array, so a server
      // that could not be reached looked exactly like a library with no
      // authors in it. Keep the empty list, but remember why it is empty.
      this.authors = await this.$nativeHttp
        .get(`/api/libraries/${this.currentLibraryId}/authors`)
        .then((response) => response.authors)
        .catch((error) => {
          console.error('Failed to load authors', error)
          this.loadError = error
          return []
        })
      this.$eventBus.$emit('bookshelf-total-entities', this.authors.length)
      this.loading = false
    },
    authorAdded(author) {
      if (!this.authors.some((au) => au.id === author.id)) {
        this.authors.push(author)
        this.$eventBus.$emit('bookshelf-total-entities', this.authors.length)
      }
    },
    authorUpdated(author) {
      this.authors = this.authors.map((au) => {
        if (au.id === author.id) {
          return author
        }
        return au
      })
    },
    authorRemoved(author) {
      this.authors = this.authors.filter((au) => au.id !== author.id)
      this.$eventBus.$emit('bookshelf-total-entities', this.authors.length)
    },
    libraryChanged(libraryId) {
      if (libraryId !== this.loadedLibraryId) {
        if (this.$store.getters['libraries/getCurrentLibraryMediaType'] === 'book') {
          this.init()
        } else {
          this.$router.replace('/bookshelf')
        }
      }
    }
  },
  mounted() {
    this.init()
    this.$socket.$on('author_added', this.authorAdded)
    this.$socket.$on('author_updated', this.authorUpdated)
    this.$socket.$on('author_removed', this.authorRemoved)
    this.$eventBus.$on('library-changed', this.libraryChanged)
  },
  beforeDestroy() {
    this.$socket.$off('author_added', this.authorAdded)
    this.$socket.$off('author_updated', this.authorUpdated)
    this.$socket.$off('author_removed', this.authorRemoved)
    this.$eventBus.$off('library-changed', this.libraryChanged)
  }
}
</script>