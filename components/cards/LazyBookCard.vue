<template>
  <div
    ref="card"
    :id="`book-card-${index}`"
    role="button"
    tabindex="0"
    :aria-label="shelfCardLabel"
    :style="{ width: width + 'px', minWidth: width + 'px', height: height + 'px' }"
    class="ns-card ns-cover-surface"
    :class="{ 'is-pressed': isPressed, 'is-active': isPressPending || isPressed }"
    @click="clickCard"
    @pointerdown="onPressPointerDown"
    @pointermove="onPressPointerMove"
    @pointerup="onPressPointerUp"
    @pointercancel="onPressPointerCancel"
    @lostpointercapture="onPressLostCapture"
    @contextmenu="onPressContextMenu"
    @keydown="onPressKeydown"
  >
    <div class="ns-card__art">
      <img ref="cover" :src="bookCoverSrc" alt="" decoding="async" class="ns-image-fade" :class="{ 'is-decoded': imageReady }" @load="imageReady = true" />
      <p v-if="!imageReady" class="ns-card__name">{{ title }}</p>
    </div>

    <div class="ns-card__badges">
      <span v-if="showError" class="ns-badge is-error"><ui-icon name="error" :size="18" /></span>
      <span v-if="showHasLocalDownload" class="ns-badge"><ui-icon name="download_done" :size="18" /></span>
      <span v-if="rssFeed" class="ns-badge"><ui-icon name="rss_feed" :size="18" /></span>
      <span v-if="badge" class="ns-badge ml-auto" :class="{ 'is-new': numEpisodesIncomplete }">{{ badge }}</span>
      <span v-if="itemIsFinished && !collapsedSeries" class="ns-badge" :class="{ 'ml-auto': !badge }"><ui-icon name="check" :size="18" /></span>
    </div>

    <button v-if="recentEpisode" type="button" class="absolute inset-0 m-auto w-14 h-14 rounded-full grid place-items-center bg-primary text-on-primary" :aria-label="`${streamIsPlaying ? $strings.ButtonPause : $strings.ButtonPlay}: ${displayTitle}`" @pointerdown.stop @click.stop="playEpisode">
      <widgets-spinner-icon v-if="playerIsStartingForThisMedia" />
      <ui-icon v-else :name="streamIsPlaying ? 'pause' : 'play_arrow'" fill :size="32" />
    </button>

    <div v-if="userProgressPercent > 0 && !itemIsFinished && !collapsedSeries" class="ns-card__progress"><span :style="{ width: userProgressPercent * 100 + '%' }" /></div>

    <div class="ns-card__text">
      <p class="ns-card__title">{{ displayTitle }}<widgets-explicit-indicator v-if="isExplicit" /></p>
      <p v-if="displayLineTwo">{{ displayLineTwo }}</p>
      <p v-if="displaySortLine">{{ displaySortLine }}</p>
    </div>
  </div>
</template>

<script>
import { shortTitle } from '@/utils/bookTitle'
import { Capacitor } from '@capacitor/core'
import libraryPressInteraction from '@/mixins/libraryPressInteraction'
import shelfEntityPeek from '@/mixins/shelfEntityPeek'

export default {
  mixins: [libraryPressInteraction, shelfEntityPeek],
  props: {
    index: Number,
    width: {
      type: Number,
      default: 120
    },
    height: {
      type: Number,
      default: 192
    },
    bookCoverAspectRatio: Number,
    showSequence: Boolean,
    bookMount: {
      // Book can be passed as prop or set with setEntity()
      type: Object,
      default: () => null
    },
    orderBy: String,
    filterBy: String,
    sortingIgnorePrefix: Boolean
  },
  data() {
    return {
      isProcessingReadUpdate: false,
      libraryItem: null,
      imageReady: false,
      selected: false,
      isSelectionMode: false,
      localLibraryItem: null
    }
  },
  watch: {
    bookCoverSrc() {
      this.imageReady = false
    },
    bookMount: {
      handler(newVal) {
        if (newVal) {
          this.libraryItem = newVal
        }
      }
    }
  },
  computed: {
    _libraryItem() {
      return this.libraryItem || {}
    },
    isLocal() {
      return !!this._libraryItem.isLocal
    },
    media() {
      return this._libraryItem.media || {}
    },
    mediaMetadata() {
      return this.media.metadata || {}
    },
    mediaType() {
      return this._libraryItem.mediaType
    },
    isPodcast() {
      return this.mediaType === 'podcast'
    },
    bookCoverSrc() {
      if (this.isLocal) {
        if (this.libraryItem.coverContentUrl) return Capacitor.convertFileSrc(this.libraryItem.coverContentUrl)
      }
      return this.store.getters['globals/getLibraryItemCoverSrc'](this._libraryItem)
    },
    libraryItemId() {
      return this._libraryItem.id
    },
    numEpisodes() {
      if (this.isLocal && this.isPodcast && this.media.episodes) return this.media.episodes.length
      return this.media.numEpisodes
    },
    numEpisodesIncomplete() {
      if (this.isLocal) return 0
      return this._libraryItem.numEpisodesIncomplete || 0
    },
    /** One short fact in the corner: place in the series, or how many are inside. */
    badge() {
      if (this.seriesSequenceList) return `#${this.seriesSequenceList}`
      if (this.booksInSeries) return this.booksInSeries
      if (this.seriesSequence && this.showSequence) return `#${this.seriesSequence}`
      if (this.recentEpisode) return this.recentEpisodeNumber ? `#${this.recentEpisodeNumber}` : null
      return this.numEpisodesIncomplete || this.numEpisodes || null
    },
    title() {
      return this.mediaMetadata.title || ''
    },
    author() {
      if (this.isPodcast) return this.mediaMetadata.author
      return this.mediaMetadata.authorName
    },
    authorLF() {
      return this.mediaMetadata.authorNameLF
    },
    series() {
      // Only included when filtering by series or collapse series
      return this.mediaMetadata.series
    },
    seriesSequence() {
      return this.series?.sequence || null
    },
    recentEpisode() {
      // Only added to item when getting currently listening podcasts
      return this._libraryItem.recentEpisode
    },
    recentEpisodeNumber() {
      if (!this.recentEpisode) return null
      if (this.recentEpisode.episode) {
        return this.recentEpisode.episode.replace(/^#/, '')
      }
      return ''
    },
    collapsedSeries() {
      // Only added to item object when collapseSeries is enabled
      return this._libraryItem.collapsedSeries
    },
    booksInSeries() {
      // Only added to item object when collapseSeries is enabled
      return this.collapsedSeries?.numBooks || 0
    },
    seriesSequenceList() {
      return this.collapsedSeries?.seriesSequenceList || null
    },
    libraryItemIdsInSeries() {
      // Only added to item object when collapseSeries is enabled
      return this.collapsedSeries?.libraryItemIds || []
    },
    displayTitle() {
      if (this.recentEpisode) return this.recentEpisode.title

      const ignorePrefix = this.orderBy === 'media.metadata.title' && this.sortingIgnorePrefix
      if (this.collapsedSeries) return ignorePrefix ? this.collapsedSeries.nameIgnorePrefix : this.collapsedSeries.name
      return shortTitle(ignorePrefix ? this.mediaMetadata.titleIgnorePrefix : this.title)
    },
    displayLineTwo() {
      if (this.recentEpisode) return this.title
      if (this.collapsedSeries) return ''
      if (this.isPodcast) return this.author

      if (this.orderBy === 'media.metadata.authorNameLF') return this.authorLF
      return this.author
    },
    displaySortLine() {
      if (this.collapsedSeries) return null
      if (this.orderBy === 'mtimeMs') return 'Modified ' + this.$formatDate(this._libraryItem.mtimeMs, 'd MMM yyyy')
      if (this.orderBy === 'birthtimeMs') return 'Born ' + this.$formatDate(this._libraryItem.birthtimeMs, 'd MMM yyyy')
      if (this.orderBy === 'addedAt') return this.$getString('LabelAddedDate', [this.$formatDate(this._libraryItem.addedAt, 'd MMM yyyy')])
      if (this.orderBy === 'media.duration') return 'Duration: ' + this.$elapsedPrettyExtended(this.media.duration, false)
      if (this.orderBy === 'size') return 'Size: ' + this.$bytesPretty(this._libraryItem.size)
      if (this.orderBy === 'media.numTracks') return `${this.numEpisodes} Episodes`
      return null
    },
    episodeProgress() {
      // Only used on home page currently listening podcast shelf
      if (!this.recentEpisode) return null
      if (this.isLocal) return this.store.getters['globals/getLocalMediaProgressById'](this.libraryItemId, this.recentEpisode.id)
      return this.store.getters['user/getUserMediaProgress'](this.libraryItemId, this.recentEpisode.id)
    },
    userProgress() {
      if (this.recentEpisode) return this.episodeProgress || null
      if (this.isLocal) return this.store.getters['globals/getLocalMediaProgressById'](this.libraryItemId)
      return this.store.getters['user/getUserMediaProgress'](this.libraryItemId)
    },
    useEBookProgress() {
      if (!this.userProgress || this.userProgress.progress) return false
      return this.userProgress.ebookProgress > 0
    },
    userProgressPercent() {
      if (this.useEBookProgress) return Math.max(Math.min(1, this.userProgress.ebookProgress), 0)
      return Math.max(Math.min(1, this.userProgress?.progress || 0), 0) || 0
    },
    itemIsFinished() {
      return !!this.userProgress?.isFinished
    },
    showError() {
      return this.isMissing || this.isInvalid
    },
    localLibraryItemId() {
      if (this.isLocal) return this.libraryItemId
      return this.localLibraryItem?.id || null
    },
    localEpisode() {
      if (!this.recentEpisode || !this.localLibraryItem) return null
      // Current recentEpisode is only implemented server side so this will always be the serverEpisodeId
      return this.localLibraryItem.media.episodes.find((ep) => ep.serverEpisodeId === this.recentEpisode.id)
    },
    isStreaming() {
      return this.store.getters['getIsMediaStreaming'](this.libraryItemId, this.recentEpisode?.id)
    },
    streamIsPlaying() {
      return this.store.state.playerIsPlaying && this.isStreaming
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.store.state.playerIsStartingPlayback
    },
    playerIsStartingForThisMedia() {
      const mediaId = this.store.state.playerStartingPlaybackMediaId
      return mediaId === this.recentEpisode?.id
    },
    isMissing() {
      return this._libraryItem.isMissing
    },
    isInvalid() {
      return this._libraryItem.isInvalid
    },
    isExplicit() {
      return !!this.mediaMetadata.explicit
    },
    store() {
      return this.$store || this.$nuxt.$store
    },
    showHasLocalDownload() {
      if (this.localLibraryItem || this.isLocal) {
        if (this.recentEpisode && !this.isLocal) {
          return !!this.localEpisode
        } else {
          return true
        }
      }
      return false
    },
    rssFeed() {
      if (this.booksInSeries) return null
      return this._libraryItem.rssFeed || null
    },
  },
  methods: {
    setSelectionMode(val) {
      this.isSelectionMode = val
      if (!val) this.selected = false
    },
    setEntity(_libraryItem) {
      var libraryItem = _libraryItem

      // this code block is only necessary when showing a selected series with sequence #
      //   it will update the selected series so we get realtime updates for series sequence changes
      if (this.series) {
        // i know.. but the libraryItem passed to this func cannot be modified so we need to create a copy
        libraryItem = {
          ..._libraryItem,
          media: {
            ..._libraryItem.media,
            metadata: {
              ..._libraryItem.media.metadata
            }
          }
        }
        var mediaMetadata = libraryItem.media.metadata
        if (mediaMetadata.series) {
          var newSeries = mediaMetadata.series.find((se) => se.id === this.series.id)
          if (newSeries) {
            // update selected series
            libraryItem.media.metadata.series = newSeries
            this.libraryItem = libraryItem
            return
          }
        }
      }

      this.libraryItem = libraryItem
    },
    setLocalLibraryItem(localLibraryItem) {
      // Server books may have a local library item
      this.localLibraryItem = localLibraryItem
    },
    async play() {},
    async playEpisode() {
      if (this.playerIsStartingPlayback) return

      await this.$hapticsImpact()
      const eventBus = this.$eventBus || this.$nuxt.$eventBus
      if (this.streamIsPlaying) {
        eventBus.$emit('pause-item')
        return
      }

      this.store.commit('setPlayerIsStartingPlayback', this.recentEpisode.id)
      if (this.localEpisode) {
        // Play episode locally
        eventBus.$emit('play-item', {
          libraryItemId: this.localLibraryItemId,
          episodeId: this.localEpisode.id,
          serverLibraryItemId: this.libraryItemId,
          serverEpisodeId: this.recentEpisode.id
        })
        return
      }

      eventBus.$emit('play-item', { libraryItemId: this.libraryItemId, episodeId: this.recentEpisode.id })
    },
    peekSource() {
      // A collapsed series card stands for the series, not for the one book the
      // server happened to return as its representative.
      if (this.collapsedSeries) {
        return {
          entityType: 'series',
          series: { id: this.collapsedSeries.id, name: this.collapsedSeries.name || this.displayTitle, books: this.libraryItemIdsInSeries.map((id) => ({ id })) }
        }
      }
      if (this.recentEpisode) {
        return {
          entityType: 'episode',
          libraryItem: this.libraryItem,
          episode: this.recentEpisode,
          mediaProgress: this.userProgress
        }
      }
      return {
        libraryItem: this.libraryItem,
        mediaProgress: this.userProgress,
        seriesId: this.series?.id || null
      }
    },
    peekContext() {
      return { canSelect: true }
    },
    peekCoverSrc() {
      return this.bookCoverSrc
    },
    async clickCard(e) {
      // Swallow the synthetic click the platform fires after a committed hold,
      // or opening Peek would immediately navigate away behind it.
      if (this.onPressClick()) {
        e.stopPropagation()
        e.preventDefault()
        return
      }
      if (this.$hapticsTap) this.$hapticsTap()
      if (this.isSelectionMode) {
        e.stopPropagation()
        e.preventDefault()
        this.selectBtnClick()
      } else {
        const router = this.$router || this.$nuxt.$router
        if (router) {
          if (this.recentEpisode) router.push(`/item/${this.libraryItemId}/${this.recentEpisode.id}`)
          else if (this.collapsedSeries) router.push(`/bookshelf/series/${this.collapsedSeries.id}`)
          else if (this.localLibraryItem) {
            // Pass local library item id to server page to allow falling back to offline page
            this.navigateWithCoverContinuity(`/item/${this.libraryItemId}?localLibraryItemId=${this.localLibraryItemId}`, this.libraryItemId)
          } else {
            this.navigateWithCoverContinuity(`/item/${this.libraryItemId}`, this.libraryItemId)
          }
        }
      }
    },
    editClick() {
      this.$emit('edit', this.libraryItem)
    },
    showEditModalTracks() {
      // More menu func
      this.store.commit('showEditModalOnTab', { libraryItem: this.libraryItem, tab: 'tracks' })
    },
    showEditModalMatch() {
      // More menu func
      this.store.commit('showEditModalOnTab', { libraryItem: this.libraryItem, tab: 'match' })
    },
    showEditModalDownload() {
      // More menu func
      this.store.commit('showEditModalOnTab', { libraryItem: this.libraryItem, tab: 'download' })
    },
    openCollections() {
      this.store.commit('setSelectedLibraryItem', this.libraryItem)
      this.store.commit('globals/setShowUserCollectionsModal', true)
    },
    clickReadEBook() {
      this.store.commit('showEReader', this.libraryItem)
    },
    selectBtnClick() {
      if (this.processingBatch) return
      this.selected = !this.selected
      this.$emit('select', this.libraryItem)
    },
    destroy() {
      // destroy the vue listeners, etc
      this.$destroy()

      // remove the element from the DOM
      if (this.$el && this.$el.parentNode) {
        this.$el.parentNode.removeChild(this.$el)
      } else if (this.$el && this.$el.remove) {
        this.$el.remove()
      }
    },
  },
  mounted() {
    if (this.bookMount) {
      this.setEntity(this.bookMount)

      if (this.bookMount.localLibraryItem) {
        this.setLocalLibraryItem(this.bookMount.localLibraryItem)
      }
    }
  }
}
</script>
