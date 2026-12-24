<template>
  <div class="w-full h-full flex flex-col">
    <div class="px-4 pt-6 pb-3 flex-none">
      <h1 class="ns-title text-[2rem] px-2 pb-4">{{ $strings.ButtonSearch }}</h1>
      <ui-text-input ref="input" v-model="search" prepend-icon="search" :placeholder="$strings.ButtonSearch" :aria-label="$strings.ButtonSearch" clearable class="w-full" @input="updateSearch" />
    </div>

    <div v-if="!lastSearch" class="flex-1 min-h-0 overflow-y-auto">
      <widgets-loading-spinner v-if="suggestionsLoading" class="mx-auto mt-8" />
      <bookshelf-shelf v-for="shelf in suggestionShelves" v-else :key="shelf.id" :shelf-id="shelf.id" :label="(shelf.labelStringKey && $strings[shelf.labelStringKey]) || shelf.label" :type="shelf.type" :entities="shelf.entities" />
    </div>

    <div v-else class="flex-1 min-h-0 overflow-y-auto px-6">
      <ui-facet-strip class="-mx-6 mb-4" :aria-label="$strings.ButtonSearch" :items="searchChipItems" :value="activeChip" @select="activeChip = $event" />
      <ui-state-message v-if="searchViewState !== 'ready'" :state="searchViewState" compact @retry="runLastSearch" />
      <section v-if="showGroup('books') && bookResults.length" class="mb-5">
        <h2 class="ns-section-title mb-1">{{ $strings.LabelBooks }}</h2>
        <nuxt-link v-for="item in bookResults" :key="item.libraryItem.id" :to="`/item/${item.libraryItem.id}`" class="block"><cards-item-search-card :library-item="item.libraryItem" :search="lastSearch" /></nuxt-link>
      </section>
      <section v-if="showGroup('podcasts') && podcastResults.length" class="mb-5">
        <h2 class="ns-section-title mb-1">{{ $strings.LabelPodcasts }}</h2>
        <nuxt-link v-for="item in podcastResults" :key="item.libraryItem.id" :to="`/item/${item.libraryItem.id}`" class="block"><cards-item-search-card :library-item="item.libraryItem" :search="lastSearch" /></nuxt-link>
      </section>
      <section v-if="showGroup('podcasts') && episodeResults.length" class="mb-5">
        <h2 class="ns-section-title mb-1">{{ $strings.HeaderEpisodes }}</h2>
        <nuxt-link v-for="item in episodeResults" :key="item.libraryItem.recentEpisode.id" :to="`/item/${item.libraryItem.id}/${item.libraryItem.recentEpisode.id}`" class="block"><cards-episode-search-card :episode="item.libraryItem.recentEpisode" :library-item="item.libraryItem" /></nuxt-link>
      </section>
      <section v-if="showGroup('series') && seriesResults.length" class="mb-5">
        <h2 class="ns-section-title mb-1">{{ $strings.LabelSeries }}</h2>
        <nuxt-link v-for="result in seriesResults" :key="result.series.id" :to="`/bookshelf/series/${result.series.id}`" class="block"><cards-series-search-card :series="result.series" :book-items="result.books" /></nuxt-link>
      </section>
      <section v-if="showGroup('authors') && authorResults.length" class="mb-5">
        <h2 class="ns-section-title mb-1">{{ $strings.LabelAuthors }}</h2>
        <cards-author-search-card v-for="author in authorResults" :key="author.id" :author="author" />
      </section>
      <section v-if="showGroup('narrators') && narratorResults.length" class="mb-5">
        <h2 class="ns-section-title mb-1">{{ $strings.LabelNarrators }}</h2>
        <nuxt-link v-for="narrator in narratorResults" :key="narrator.name" :to="`/bookshelf/library?filter=narrators.${$encode(narrator.name)}`" class="block"><cards-narrator-search-card :narrator="narrator.name" /></nuxt-link>
      </section>
      <section v-if="showGroup('tags') && tagResults.length" class="mb-5">
        <h2 class="ns-section-title mb-1">{{ $strings.LabelTags }}</h2>
        <nuxt-link v-for="tag in tagResults" :key="tag.name" :to="`/bookshelf/library?filter=tags.${$encode(tag.name)}`" class="block"><cards-tag-search-card :tag="tag.name" /></nuxt-link>
      </section>
    </div>
  </div>
</template>

<script>
import { SEARCH_CHIPS, visibleGroups } from '@/utils/searchChips'
import { resolveViewState } from '@/utils/appStates'

export default {
  data() {
    return {
      search: null,
      searchTimeout: null,
      lastSearch: null,
      isFetching: false,
      searchError: null,
      activeChip: 'all',
      chips: SEARCH_CHIPS,
      suggestionShelves: [],
      suggestionsLoading: false,
      bookResults: [],
      podcastResults: [],
      episodeResults: [],
      seriesResults: [],
      authorResults: [],
      narratorResults: [],
      tagResults: []
    }
  },
  computed: {
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    totalResults() {
      return this.bookResults.length + this.seriesResults.length + this.authorResults.length + this.podcastResults.length + this.narratorResults.length + this.tagResults.length + this.episodeResults.length
    },
    searchChipItems() {
      const names = { all: this.$strings.LabelAll, books: this.$strings.LabelBooks, series: this.$strings.LabelSeries, authors: this.$strings.LabelAuthors, podcasts: this.$strings.LabelPodcasts, narrators: this.$strings.LabelNarrators, tags: this.$strings.LabelTags }
      return this.chips.map((chip) => ({ value: chip, label: names[chip.toLowerCase()] || chip }))
    },
    searchViewState() {
      // With no query typed the suggestion shelves own this space, so the
      // state panel must stay out of the way.
      if (!this.lastSearch) return 'ready'
      return resolveViewState({
        isLoading: this.isFetching,
        error: this.searchError,
        isOffline: !this.$store.state.networkConnected,
        itemCount: this.totalResults,
        hasQuery: true
      })
    }
  },
  watch: {
    currentLibraryId() {
      this.loadSuggestions()
    }
  },
  methods: {
    showGroup(name) {
      return visibleGroups(this.activeChip, [name]).includes(name)
    },
    async loadSuggestions() {
      if (!this.currentLibraryId || !this.$store.state.user.user) {
        this.suggestionShelves = []
        return
      }
      this.suggestionsLoading = true
      try {
        const categories = await this.$nativeHttp
          .get(`/api/libraries/${this.currentLibraryId}/personalized?limit=10&include=rssfeed,numEpisodesIncomplete`)
          .catch(() => null)
        if (!Array.isArray(categories)) {
          this.suggestionShelves = []
          return
        }
        this.suggestionShelves = categories
          .filter((c) => c.entities?.length)
          .slice(0, 3)
      } catch (error) {
        console.error('[search] Failed to load suggestions', error)
        this.suggestionShelves = []
      } finally {
        this.suggestionsLoading = false
      }
    },
    runLastSearch() {
      this.searchError = null
      const value = this.lastSearch
      this.lastSearch = null
      this.runSearch(value)
    },
    async runSearch(value) {
      if (this.isFetching && this.lastSearch === value) return

      this.lastSearch = value
      this.$store.commit('globals/setLastSearch', value)

      if (!this.lastSearch) {
        this.isFetching = false
        this.bookResults = []
        this.podcastResults = []
        this.episodeResults = []
        this.seriesResults = []
        this.authorResults = []
        this.narratorResults = []
        this.tagResults = []
        return
      }
      if (!this.currentLibraryId) {
        this.isFetching = false
        this.bookResults = []
        this.podcastResults = []
        this.episodeResults = []
        this.seriesResults = []
        this.authorResults = []
        this.narratorResults = []
        this.tagResults = []
        return
      }
      this.isFetching = true
      this.searchError = null
      const results = await this.$nativeHttp.get(`/api/libraries/${this.currentLibraryId}/search?q=${encodeURIComponent(value)}&limit=12`).catch((error) => {
        console.error('Search error', error)
        // A failed search must say so; silently showing "no results" tells the
        // user their library lacks something it may well contain.
        this.searchError = error || new Error('Search failed')
        return null
      })
      if (value !== this.lastSearch) return
      this.isFetching = false

      this.bookResults = results?.book || []
      this.podcastResults = results?.podcast || []
      this.episodeResults = results?.episodes || []
      this.seriesResults = results?.series || []
      this.authorResults = results?.authors || []
      this.narratorResults = results?.narrators || []
      this.tagResults = results?.tags || []
    },
    updateSearch(val) {
      val = (val || '').trim()
      clearTimeout(this.searchTimeout)
      this.searchTimeout = setTimeout(() => {
        this.runSearch(val)
      }, 500)
    },
    setFocus() {
      setTimeout(() => {
        if (this.$refs.input) {
          this.$refs.input.focus()
        }
      }, 100)
    }
  },
  mounted() {
    this.loadSuggestions()
    if (this.$store.state.globals.lastSearch) {
      this.search = this.$store.state.globals.lastSearch
      this.runSearch(this.search)
    } else {
      this.$nextTick(this.setFocus)
    }
  },
  beforeDestroy() {
    clearTimeout(this.searchTimeout)
  }
}
</script>

