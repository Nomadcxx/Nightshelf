<template>
  <header v-if="title" class="flex items-center gap-1 flex-none h-16 px-2">
    <ui-icon-btn icon="arrow_back" borderless :aria-label="$strings.ButtonBack" @click="back" />
    <h1 class="ns-title text-2xl truncate">{{ title }}</h1>
  </header>
</template>

<script>
import { UNSORTED, getCategory } from '@/utils/categories'

/** Back and a title, for screens opened from another one. The five main screens carry their own heading. */
export default {
  computed: {
    title() {
      const titles = {
        account: this.$strings.HeaderAccount,
        stats: this.$strings.ButtonUserStats,
        settings: this.$strings.HeaderSettings,
        logs: this.$strings.ButtonLogs,
        downloading: this.$strings.MessageDownloading.replace(/\s*\{0\}/, ''),
        'localMedia-folders': this.$strings.ButtonLocalMedia,
        'localMedia-folders-id': this.$strings.ButtonLocalMedia,
        'localMedia-item-id': this.$strings.ButtonLocalMedia,
        'media-id-history': this.$strings.ButtonHistory,
        'collection-id': this.$strings.ButtonCollections,
        'playlist-id': this.$strings.ButtonPlaylists,
        'bookshelf-categories-id': this.$route.params.id === UNSORTED ? this.$strings.LabelUnsorted : getCategory(this.$route.params.id)?.name,
        'bookshelf-series-id': this.$store.state.globals.series?.name
      }
      return titles[this.$route.name] || null
    }
  },
  methods: {
    back() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/bookshelf')
    }
  }
}
</script>
