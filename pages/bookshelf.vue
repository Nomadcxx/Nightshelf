<template>
  <div class="w-full h-full flex flex-col">
    <template v-if="$route.name !== 'bookshelf'">
      <home-library-tabs v-if="!hasBackBar" />
      <home-bookshelf-toolbar v-if="!ownHeading" class="flex-none" />
    </template>
    <div id="bookshelf-wrapper" class="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden relative">
      <nuxt-child />
    </div>
    <div v-if="$route.name === 'bookshelf-library'" class="ns-segments flex-none px-3 py-2">
      <button v-for="section in sections" :key="section.id" type="button" class="ns-press !min-h-[56px]" :aria-pressed="section.id === $store.state.globals.librarySection ? 'true' : 'false'" @click="select(section.id)">{{ section.text }}</button>
    </div>
  </div>
</template>

<script>
export default {
  computed: {
    /** Screens opened from a list, which carry Back and a title in place of the tabs. */
    hasBackBar() {
      return this.$route.name === 'bookshelf-series-id' || this.$route.name === 'bookshelf-categories-id'
    },
    ownHeading() {
      return this.$route.name === 'bookshelf-categories-id' || this.$route.name === 'bookshelf-latest' || this.$route.name === 'bookshelf-add-podcast'
    },
    sections() {
      const isPodcast = this.$store.getters['libraries/getCurrentLibraryMediaType'] === 'podcast'
      return [
        { id: 'progress', text: this.$strings.LabelInProgress },
        { id: 'downloaded', text: this.$strings.LabelDownloaded },
        { id: 'all', text: isPodcast ? this.$strings.LabelAllPodcasts : this.$strings.LabelAllBooks }
      ]
    }
  },
  methods: {
    async select(section) {
      this.$store.commit('globals/setLibrarySection', section)
      await this.$hapticsImpact()
    }
  }
}
</script>
