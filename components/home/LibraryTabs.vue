<template>
  <nav class="ns-chips px-3 py-2 flex-none" :aria-label="$strings.LabelLibrarySections">
    <nuxt-link v-for="tab in tabs" :key="tab.route" :to="tab.to" replace class="ns-chip ns-press" :class="{ 'is-current': tab.route === $route.name }" :aria-current="tab.route === $route.name ? 'page' : null">{{ tab.text }}</nuxt-link>
  </nav>
</template>

<script>
export default {
  computed: {
    tabs() {
      const { $strings } = this
      const isPodcast = this.$store.getters['libraries/getCurrentLibraryMediaType'] === 'podcast'
      const tabs = isPodcast
        ? [
            { to: '/bookshelf/library', route: 'bookshelf-library', text: $strings.LabelPodcasts },
            { to: '/bookshelf/latest', route: 'bookshelf-latest', text: $strings.ButtonLatest }
          ]
        : [
            { to: '/bookshelf/library', route: 'bookshelf-library', text: $strings.LabelBooks },
            { to: '/bookshelf/categories', route: 'bookshelf-categories', text: $strings.LabelCategories },
            { to: '/bookshelf/series', route: 'bookshelf-series', text: $strings.LabelSeries },
            { to: '/bookshelf/authors', route: 'bookshelf-authors', text: $strings.LabelAuthors },
            { to: '/bookshelf/collections', route: 'bookshelf-collections', text: $strings.ButtonCollections }
          ]
      if (isPodcast && this.$store.getters['user/getIsAdminOrUp']) tabs.push({ to: '/bookshelf/add-podcast', route: 'bookshelf-add-podcast', text: $strings.ButtonAdd })
      if (this.$store.state.libraries.numUserPlaylists) tabs.push({ to: '/bookshelf/playlists', route: 'bookshelf-playlists', text: $strings.ButtonPlaylists })
      return tabs
    }
  }
}
</script>
