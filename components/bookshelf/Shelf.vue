<template>
  <section class="cover-rail">
    <div class="flex items-center justify-between gap-3 pl-5 pr-2 min-h-12">
      <h2 class="ns-section-title truncate">{{ label }}</h2>
      <button v-if="destination" type="button" class="btn btn-text !px-3 flex-none ns-press" :aria-label="`${$strings.ButtonShowAll}: ${label}`" @click="seeAll">{{ $strings.ButtonShowAll }}</button>
    </div>

    <div class="rail-strip flex max-w-full overflow-x-auto scrollbar-hide">
      <template v-for="(entity, index) in entities">
        <cards-lazy-book-card
          v-if="type === 'book' || type === 'podcast'"
          :key="entity.id"
          :index="index"
          :book-mount="entity"
          :width="bookWidth"
          :height="entityHeight"
          :book-cover-aspect-ratio="bookCoverAspectRatio"
          class="relative flex-none cover-rail-card"
        />
        <cards-lazy-book-card
          v-if="type === 'episode'"
          :key="entity.recentEpisode.id"
          :index="index"
          :book-mount="entity"
          :width="bookWidth"
          :height="entityHeight"
          :book-cover-aspect-ratio="bookCoverAspectRatio"
          class="relative flex-none cover-rail-card"
        />
        <cards-lazy-series-card
          v-else-if="type === 'series'"
          :key="entity.id"
          :index="index"
          :series-mount="entity"
          :width="bookWidth * 2"
          :height="entityHeight"
          :book-cover-aspect-ratio="bookCoverAspectRatio"
          class="relative flex-none cover-rail-card"
        />
        <cards-author-card
          v-else-if="type === 'authors'"
          :key="entity.id"
          :width="bookWidth / 1.25"
          :height="bookWidth"
          :author="entity"
          :size-multiplier="1"
          class="flex-none cover-rail-card"
        />
      </template>
      <!-- trailing spacer so the last card clears the page gutter -->
      <div class="rail-tail flex-none h-1" aria-hidden="true" />
    </div>
  </section>
</template>

<script>
export default {
  props: {
    shelfId: String,
    label: String,
    type: String,
    entities: {
      type: Array,
      default: () => []
    }
  },
  computed: {
    /** The full list this shelf is a taste of, or null where there is none. */
    destination() {
      const all = (settings) => ({ section: 'all', settings, to: '/bookshelf/library' })
      const finished = { mobileFilterBy: `progress.${this.$encode('finished')}` }
      const byId = {
        'continue-listening': { section: 'progress', to: '/bookshelf/library' },
        'continue-reading': { section: 'progress', to: '/bookshelf/library' },
        'local-books': { section: 'downloaded', to: '/bookshelf/library' },
        'local-podcasts': { section: 'downloaded', to: '/bookshelf/library' },
        'recently-added': all({ mobileFilterBy: 'all', mobileOrderBy: 'addedAt', mobileOrderDesc: true }),
        'listen-again': all(finished),
        'read-again': all(finished),
        'newest-episodes': { to: '/bookshelf/latest' },
        'all-library-items': { grid: true }
      }
      if (byId[this.shelfId]) return byId[this.shelfId]
      if (this.type === 'series') return { to: '/bookshelf/series' }
      if (this.type === 'authors') return { to: '/bookshelf/authors' }
      return null
    },
    bookWidth() {
      // Two and a half covers on a phone: big enough to recognise, with the next one showing.
      return this.isCoverSquareAspectRatio ? 140 : 112
    },
    bookHeight() {
      if (this.isCoverSquareAspectRatio) return this.bookWidth
      return this.bookWidth * 1.6
    },
    entityHeight() {
      return this.bookHeight
    },
    isCoverSquareAspectRatio() {
      return this.bookCoverAspectRatio === 1
    },
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    }
  },
  methods: {
    async seeAll() {
      const { section, settings, grid, to } = this.destination
      if (settings) await this.$store.dispatch('user/updateUserSettings', settings)
      if (section) this.$store.commit('globals/setLibrarySection', section)
      if (grid) {
        this.$store.commit('globals/setLibraryViewMode', 'grid')
        this.$localStore.setLibraryViewMode('grid')
      }
      if (to && this.$route.path !== to) this.$router.push(to)
    }
  }
}
</script>

<style scoped>
.cover-rail {
  padding-top: 16px;
}
.rail-strip {
  gap: 12px;
  /* Room for the two-line title and the author that hang below each cover. */
  padding: 4px 0 72px 20px;
  align-items: flex-start;
  scrollbar-width: none;
}
.rail-strip::-webkit-scrollbar {
  display: none;
}
.rail-tail {
  width: 8px;
}
</style>
