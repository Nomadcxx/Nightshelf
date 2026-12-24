<template>
  <div
    ref="card"
    :id="`series-card-${index}`"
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
    <div class="ns-card__art"><covers-group-cover v-if="series" :name="title" :book-items="books" :width="width" :height="height" /></div>
    <div v-if="seriesPercentInProgress > 0" class="ns-card__progress"><span :style="{ width: seriesPercentInProgress * 100 + '%' }" /></div>
    <div class="ns-card__badges"><span class="ns-badge ml-auto">{{ books.length }}</span></div>
    <div class="ns-card__text"><p class="ns-card__title">{{ title }}</p></div>
  </div>
</template>

<script>
import libraryPressInteraction from '@/mixins/libraryPressInteraction'
import shelfEntityPeek from '@/mixins/shelfEntityPeek'

export default {
  mixins: [libraryPressInteraction, shelfEntityPeek],
  props: {
    index: Number,
    width: Number,
    height: Number,
    bookCoverAspectRatio: Number,
    seriesMount: {
      type: Object,
      default: () => null
    }
  },
  data() {
    return {
      series: null,
      isSelectionMode: false,
      selected: false,
      imageReady: false
    }
  },
  computed: {
    title() {
      return this.series ? this.series.name : ''
    },
    books() {
      return this.series ? this.series.books || [] : []
    },
    seriesBookProgress() {
      return this.books
        .map((libraryItem) => {
          return this.store.getters['user/getUserMediaProgress'](libraryItem.id)
        })
        .filter((p) => !!p)
    },
    seriesBooksFinished() {
      return this.seriesBookProgress.filter((p) => p.isFinished)
    },
    hasSeriesBookInProgress() {
      return this.seriesBookProgress.some((p) => !p.isFinished && p.progress > 0)
    },
    seriesPercentInProgress() {
      let totalFinishedAndInProgress = this.seriesBooksFinished.length
      if (this.hasSeriesBookInProgress) totalFinishedAndInProgress += 1
      return Math.min(1, Math.max(0, totalFinishedAndInProgress / this.books.length))
    },
    isSeriesFinished() {
      return this.books.length === this.seriesBooksFinished.length
    },
    store() {
      return this.$store || this.$nuxt.$store
    },
    currentLibraryId() {
      return this.store.state.libraries.currentLibraryId
    },
    seriesId() {
      return this.series ? this.series.id : null
    }
  },
  methods: {
    setEntity(_series) {
      this.series = _series
    },
    setSelectionMode(val) {
      this.isSelectionMode = val
    },
    peekSource() {
      if (!this.series) return null
      return { entityType: 'series', series: this.series, progress: this.seriesPercentInProgress, isFinished: this.isSeriesFinished }
    },
    peekContext() {
      return { canSelect: false }
    },
    clickCard(e) {
      if (this.onPressClick()) {
        if (e) {
          e.stopPropagation()
          e.preventDefault()
        }
        return
      }
      if (!this.series) return
      var router = this.$router || this.$nuxt.$router
      router.push(`/bookshelf/series/${this.seriesId}`)
    },
    imageLoaded() {
      this.imageReady = true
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
    }
  },
  mounted() {
    if (this.seriesMount) {
      this.setEntity(this.seriesMount)
    }
  },
  beforeDestroy() {}
}
</script>
