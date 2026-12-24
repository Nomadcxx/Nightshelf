<template>
  <modals-modal v-model="show" sheet :title="$strings.HeaderEpisodes" :processing="processing">
    <button v-for="(episode, index) in episodes" :key="index" type="button" role="checkbox" class="ns-row ns-press !items-start !py-3" :aria-checked="itemEpisodeMap[episode.enclosure.url] || selectedEpisodes[String(index)] ? 'true' : 'false'" :disabled="itemEpisodeMap[episode.enclosure.url]" @click="selectEpisode(episode, index)">
      <ui-icon :name="itemEpisodeMap[episode.enclosure.url] ? 'download_done' : selectedEpisodes[String(index)] ? 'check_circle' : 'radio_button_unchecked'" :fill="!!selectedEpisodes[String(index)]" class="mt-0.5 text-primary" />
      <span class="flex-1 min-w-0">
        <span class="block font-bold break-words">{{ episode.episode ? `${episode.episode}. ` : '' }}{{ episode.title }}</span>
        <span v-if="episode.subtitle" class="block text-on-surface-variant line-clamp-2">{{ episode.subtitle }}</span>
        <span class="block text-sm text-on-surface-variant">{{ $getString('LabelPublishedDate', [episode.publishedAt ? $dateDistanceFromNow(episode.publishedAt) : $strings.LabelUnknown]) }}</span>
      </span>
    </button>
    <div class="sticky bottom-0 px-6 pt-3 pb-1 bg-surface-container-high"><ui-btn color="filled" class="w-full" :loading="processing" :disabled="!episodesSelected.length" @click="downloadEpisodes">{{ $getString('ButtonAddEpisodesToServer', [episodesSelected.length]) }}</ui-btn></div>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean,
    libraryItem: {
      type: Object,
      default: () => {}
    },
    episodes: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      processing: false,
      selectedEpisodes: {}
    }
  },
  watch: {
    show: {
      immediate: true,
      handler(newVal) {
        if (newVal) this.init()
      }
    }
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    allDownloaded() {
      return !this.episodes.some((episode) => !this.itemEpisodeMap[episode.enclosure.url])
    },
    episodesSelected() {
      return Object.keys(this.selectedEpisodes).filter((key) => !!this.selectedEpisodes[key])
    },
    itemEpisodes() {
      if (!this.libraryItem) return []
      return this.libraryItem.media.episodes || []
    },
    itemEpisodeMap() {
      var map = {}
      this.itemEpisodes.forEach((item) => {
        if (item.enclosure) map[item.enclosure.url] = true
      })
      return map
    }
  },
  methods: {
    downloadEpisodes() {
      const episodesToDownload = this.episodesSelected.map((episodeIndex) => this.episodes[Number(episodeIndex)])

      const payloadSize = JSON.stringify(episodesToDownload).length
      const sizeInMb = payloadSize / 1024 / 1024
      const sizeInMbPretty = sizeInMb.toFixed(2) + 'MB'
      console.log('Request size', sizeInMb)
      if (sizeInMb > 4.99) {
        return this.$toast.error(`Request is too large (${sizeInMbPretty}) should be < 5Mb`)
      }

      this.processing = true
      this.$nativeHttp
        .post(`/api/podcasts/${this.libraryItem.id}/download-episodes`, episodesToDownload)
        .then(() => {
          this.processing = false
          this.$toast.success('Started downloading episodes on server')
          this.show = false
        })
        .catch((error) => {
          var errorMsg = error.response && error.response.data ? error.response.data : 'Failed to download episodes'
          console.error('Failed to download episodes', error)
          this.processing = false
          this.$toast.error(errorMsg)

          this.selectedEpisodes = {}
        })
    },
    selectEpisode(episode, index) {
      if (this.itemEpisodeMap[episode.enclosure.url]) return
      this.selectedEpisodes[String(index)] = !this.selectedEpisodes[String(index)]
    },
    init() {
      this.episodes.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
      for (let i = 0; i < this.episodes.length; i++) {
        // this.selectedEpisodes[String(i)] = false
        this.$set(this.selectedEpisodes, String(i), false)
      }
    }
  },
  mounted() {}
}
</script>

