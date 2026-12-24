import { Capacitor } from '@capacitor/core'
import { shortTitle } from '@/utils/bookTitle'
import { playPayload } from '@/utils/playable'

/** Title, cover, progress and playback for the book or episode in the `entity` prop. */
export default {
  computed: {
    item() {
      return this.entity?.libraryItem || this.entity || null
    },
    episode() {
      return this.entity?.recentEpisode || null
    },
    metadata() {
      return this.item?.media?.metadata || {}
    },
    title() {
      return this.episode?.title || shortTitle(this.metadata.title)
    },
    author() {
      return this.episode ? this.metadata.title || '' : this.metadata.authorName || this.metadata.author || ''
    },
    localCoverSrc() {
      const url = (this.item?.isLocal ? this.item : this.item?.localLibraryItem)?.coverContentUrl
      return url ? Capacitor.convertFileSrc(url) : null
    },
    coverSrc() {
      return this.localCoverSrc || this.$store.getters['globals/getLibraryItemCoverSrc'](this.item)
    },
    progress() {
      if (!this.item) return null
      if (this.item.isLocal) return this.$store.getters['globals/getLocalMediaProgressById'](this.item.id, this.episode?.id) || null
      return this.$store.getters['user/getUserMediaProgress'](this.item.id, this.episode?.id) || null
    },
    isOpen() {
      return !!this.item && this.$store.getters.getIsMediaStreaming(this.item.id, this.episode?.id)
    },
    isPlaying() {
      return this.isOpen && this.$store.state.playerIsPlaying
    },
    duration() {
      return (this.isOpen && this.$store.state.currentPlaybackSession.duration) || this.progress?.duration || this.episode?.duration || this.item?.media?.duration || 0
    },
    currentTime() {
      return this.isOpen ? this.$store.state.playbackTime : this.progress?.currentTime || 0
    },
    fraction() {
      return this.duration ? Math.min(1, this.currentTime / this.duration) : this.progress?.progress || 0
    },
    itemPath() {
      return this.episode ? `/item/${this.item.id}/${this.episode.id}` : `/item/${this.item.id}`
    }
  },
  methods: {
    async togglePlay() {
      if (this.isOpen) return this.$eventBus.$emit('toggle-playback')
      if (this.$store.state.playerIsStartingPlayback) return
      await this.$hapticsImpact()
      const payload = playPayload(this.entity)
      this.$store.commit('setPlayerIsStartingPlayback', payload.episodeId || payload.libraryItemId)
      this.$eventBus.$emit('play-item', payload)
    }
  }
}
