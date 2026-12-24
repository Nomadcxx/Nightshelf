<template>
  <div class="w-full">
    <div v-if="isLoading" class="min-h-12 px-3 flex items-center gap-2 ">
      <widgets-loading-spinner size="la-sm" />
      <p class="text-sm text-on-surface-variant">Loading genres</p>
    </div>
    <ui-facet-strip v-else-if="chips.length" prompt="Genre" aria-label="Filter library by genre" :items="chips" :value="activeFilter" @select="select" />
  </div>
</template>

<script>
import { selectQuickGenres } from '@/utils/libraryGenreChips'

export default {
  props: {
    filterBy: {
      type: String,
      default: 'all'
    }
  },
  data() {
    return { counts: null }
  },
  watch: {
    /** The server lists genres by name; the ones worth a shortcut are the ones with books in them. */
    currentLibraryId: {
      immediate: true,
      async handler(id) {
        this.counts = null
        if (!id || !this.$store.state.user.user) return
        const stats = await this.$nativeHttp.get(`/api/libraries/${id}/stats`).catch(() => null)
        if (id !== this.currentLibraryId || !stats?.genresWithCount) return
        this.counts = Object.fromEntries(stats.genresWithCount.map(({ genre, count }) => [genre, count]))
      }
    }
  },
  computed: {
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    isLoading() {
      return Boolean(this.$store.state.user.user && this.currentLibraryId && !this.$store.state.libraries.filterData)
    },
    genres() {
      return this.$store.state.libraries.filterData?.genres || []
    },
    chips() {
      const items = [{ value: 'all', label: 'All' }]
      for (const genre of selectQuickGenres(this.genres, this.activeFilter, 12, this.counts)) {
        items.push({
          value: `genres.${this.$encode(genre)}`,
          label: genre
        })
      }
      return items
    },
    activeFilter() {
      return this.filterBy || this.$store.getters['user/getUserSetting']('mobileFilterBy') || 'all'
    }
  },
  methods: {
    select(value) {
      this.$emit('change', value)
    }
  }
}
</script>
