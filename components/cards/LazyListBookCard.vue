<template>
  <div
    ref="card"
    :id="`book-card-${index}`"
    role="button"
    tabindex="0"
    :aria-label="shelfCardLabel"
    :style="{ width: width + 'px', minWidth: width + 'px', height: height + 'px' }"
    class="ns-card ns-listcard ns-cover-surface"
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
    <div class="ns-listcard__art ns-card__art">
      <img ref="cover" :src="bookCoverSrc" alt="" decoding="async" class="ns-image-fade" :class="{ 'is-decoded': imageReady }" @load="imageReady = true" />
    </div>
    <div class="min-w-0 flex-1">
      <p class="font-bold truncate"><span v-if="seriesSequence">#{{ seriesSequence }}&nbsp;</span>{{ displayTitle }}</p>
      <p class="truncate text-sm text-on-surface-variant">{{ displayAuthor }}</p>
      <p class="flex items-center gap-2 text-sm text-on-surface-variant">
        <ui-wave v-if="userProgressPercent > 0 && !itemIsFinished && !collapsedSeries" :progress="userProgressPercent" :width="64" class="flex-none" />
        <ui-icon v-else-if="itemIsFinished" name="check_circle" :size="18" />
        <span class="truncate">{{ details }}</span>
        <ui-icon v-if="localLibraryItem || isLocal" name="download_done" :size="18" class="text-primary" />
      </p>
    </div>
    <button v-if="showPlayButton" type="button" class="ns-listcard__play ns-press" :aria-label="`${playerIsPlaying ? $strings.ButtonPause : $strings.ButtonPlay}: ${displayTitle}`" @pointerdown.stop @click.stop.prevent="play">
      <widgets-spinner-icon v-if="playerIsStartingForThisMedia" />
      <ui-icon v-else :name="playerIsPlaying ? 'pause' : 'play_arrow'" fill :size="28" />
    </button>
  </div>
</template>

<script>
import { shortTitle } from '@/utils/bookTitle'
import { Capacitor } from '@capacitor/core'
import { prettyDuration } from '@/utils/duration'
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
    bookshelfView: Number,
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
    bookMount: {
      handler(newVal) {
        if (newVal) {
          this.libraryItem = newVal
        }
      }
    },
    bookCoverSrc() {
      this.imageReady = false
    }
  },
  computed: {
    /** The sorted-by value when there is one, else how long it is. */
    details() {
      if (this.displaySortLine) return this.displaySortLine
      if (this.numEpisodesIncomplete) return this.$getString('LabelNumEpisodesIncomplete', [this.numEpisodes, this.numEpisodesIncomplete])
      if (this.numEpisodes) return this.$getString('LabelNumEpisodes', [this.numEpisodes])
      return this.duration ? prettyDuration(this.duration) : ''
    },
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
    duration() {
      return this.media.duration || null
    },
    isPodcast() {
      return this.mediaType === 'podcast'
    },
    numEpisodes() {
      if (this.isLocal && this.isPodcast && this.media.episodes) return this.media.episodes.length
      return this.media.numEpisodes
    },
    numEpisodesIncomplete() {
      if (this.isLocal) return 0
      return this._libraryItem.numEpisodesIncomplete || 0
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
    localLibraryItemId() {
      return this.localLibraryItem?.id
    },
    series() {
      return this.mediaMetadata.series
    },
    libraryId() {
      return this._libraryItem.libraryId
    },
    hasEbook() {
      return this.media.ebookFile
    },
    numTracks() {
      return this.media.numTracks
    },
    processingBatch() {
      return this.store.state.processingBatch
    },
    booksInSeries() {
      // Only added to audiobook object when collapseSeries is enabled
      return this._libraryItem.booksInSeries
    },
    hasCover() {
      return !!this.media.coverPath
    },
    squareAspectRatio() {
      return this.bookCoverAspectRatio === 1
    },
    title() {
      return this.mediaMetadata.title || ''
    },
    author() {
      if (this.isPodcast) return this.mediaMetadata.author || 'Unknown'
      return this.mediaMetadata.authorName || 'Unknown'
    },
    authorLF() {
      return this.mediaMetadata.authorNameLF || 'Unknown'
    },
    series() {
      // Only included when filtering by series or collapse series
      return this.mediaMetadata.series
    },
    seriesSequence() {
      return this.series?.sequence || null
    },
    collapsedSeries() {
      // Only added to item object when collapseSeries is enabled
      return this._libraryItem.collapsedSeries
    },
    booksInSeries() {
      // Only added to item object when collapseSeries is enabled
      return this.collapsedSeries?.numBooks || 0
    },
    displayTitle() {
      const ignorePrefix = this.orderBy === 'media.metadata.title' && this.sortingIgnorePrefix
      if (this.collapsedSeries) return ignorePrefix ? this.collapsedSeries.nameIgnorePrefix : this.collapsedSeries.name
      return shortTitle(ignorePrefix ? this.mediaMetadata.titleIgnorePrefix : this.title)
    },
    displayAuthor() {
      if (this.isPodcast) return this.author
      if (this.collapsedSeries) return `${this.booksInSeries} books in series`
      if (this.orderBy === 'media.metadata.authorNameLF') return this.authorLF
      return this.author
    },
    displaySortLine() {
      if (this.collapsedSeries) return null
      if (this.orderBy === 'mtimeMs') return 'Modified ' + this.$formatDate(this._libraryItem.mtimeMs, 'd MMM yyyy')
      if (this.orderBy === 'birthtimeMs') return 'Born ' + this.$formatDate(this._libraryItem.birthtimeMs, 'd MMM yyyy')
      if (this.orderBy === 'addedAt') return this.$getString('LabelAddedDate', [this.$formatDate(this._libraryItem.addedAt, 'd MMM yyyy')])
      if (this.orderBy === 'size') return 'Size: ' + this.$bytesPretty(this._libraryItem.size)
      return null
    },
    userProgress() {
      return this.store.getters['user/getUserMediaProgress'](this.libraryItemId)
    },
    userProgressPercent() {
      return this.userProgress?.progress || 0
    },
    itemIsFinished() {
      return !!this.userProgress?.isFinished
    },
    showError() {
      return this.isMissing || this.isInvalid
    },
    isStreaming() {
      return this.isPlaying && !this.store.getters['getIsCurrentSessionLocal']
    },
    isPlaying() {
      if (this.localLibraryItemId && this.store.getters['getIsMediaStreaming'](this.localLibraryItemId)) return true
      return this.store.getters['getIsMediaStreaming'](this.libraryItemId)
    },
    playerIsPlaying() {
      return this.store.state.playerIsPlaying && (this.isStreaming || this.isPlaying)
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.store.state.playerIsStartingPlayback
    },
    playerIsStartingForThisMedia() {
      const mediaId = this.store.state.playerStartingPlaybackMediaId
      return mediaId === this.libraryItemId
    },
    showReadButton() {
      return !this.isSelectionMode && !this.showPlayButton && this.hasEbook
    },
    showPlayButton() {
      return !this.isSelectionMode && !this.isMissing && !this.isInvalid && this.numTracks && !this.isPodcast
    },
    showSmallEBookIcon() {
      return !this.isSelectionMode && this.hasEbook
    },
    isMissing() {
      return this._libraryItem.isMissing
    },
    isInvalid() {
      return this._libraryItem.isInvalid
    },
    store() {
      return this.$store || this.$nuxt.$store
    },
  },
  methods: {
    setSelectionMode(val) {
      this.isSelectionMode = val
      if (!val) this.selected = false
    },
    setEntity(libraryItem) {
      this.libraryItem = libraryItem
    },
    setLocalLibraryItem(localLibraryItem) {
      // Server books may have a local library item
      this.localLibraryItem = localLibraryItem
    },
    peekSource() {
      if (this.collapsedSeries) {
        return {
          entityType: 'series',
          series: { id: this.collapsedSeries.id, name: this.collapsedSeries.name, books: (this.collapsedSeries.libraryItemIds || []).map((id) => ({ id })) }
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
    clickCard(e) {
      // Swallow the synthetic click that follows a committed hold.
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
        var router = this.$router || this.$nuxt.$router
        if (router) {
          if (this.collapsedSeries) router.push(`/bookshelf/series/${this.collapsedSeries.id}`)
          else this.navigateWithCoverContinuity(`/item/${this.libraryItemId}`, this.libraryItemId)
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
    async play() {
      if (this.playerIsStartingPlayback) return

      const hapticsImpact = this.$hapticsImpact || this.$nuxt.$hapticsImpact
      if (hapticsImpact) {
        await hapticsImpact()
      }

      const eventBus = this.$eventBus || this.$nuxt.$eventBus

      if (this.playerIsPlaying) {
        eventBus.$emit('pause-item')
      } else {
        // Audiobook
        let libraryItemId = this.libraryItemId

        // Prefer the downloaded copy whenever there is one
        if (this.localLibraryItem) {
          libraryItemId = this.localLibraryItem.id
        }

        this.store.commit('setPlayerIsStartingPlayback', this.libraryItemId)
        eventBus.$emit('play-item', { libraryItemId, serverLibraryItemId: this.libraryItemId })
      }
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

