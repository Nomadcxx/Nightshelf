<template>
  <div
    ref="card"
    :id="`playlist-card-${index}`"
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
    <div class="ns-card__art"><covers-group-cover :name="title" :book-items="items.map((entry) => entry.libraryItem)" :width="width" :height="height" /></div>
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
    playlistMount: {
      type: Object,
      default: () => null
    }
  },
  data() {
    return {
      playlist: null,
      isSelectionMode: false
    }
  },
  computed: {
    title() {
      return this.playlist ? this.playlist.name : ''
    },
    items() {
      return this.playlist ? this.playlist.items || [] : []
    },
    store() {
      return this.$store || this.$nuxt.$store
    },
    currentLibraryId() {
      return this.store.state.libraries.currentLibraryId
    }
  },
  methods: {
    setEntity(playlist) {
      this.playlist = playlist
    },
    setSelectionMode(val) {
      this.isSelectionMode = val
    },
    peekSource() {
      if (!this.playlist) return null
      return { entityType: 'playlist', playlist: this.playlist }
    },
    clickCard(e) {
      if (this.onPressClick()) {
        if (e) {
          e.stopPropagation()
          e.preventDefault()
        }
        return
      }
      if (!this.playlist) return
      var router = this.$router || this.$nuxt.$router
      router.push(`/playlist/${this.playlist.id}`)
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
    if (this.playlistMount) {
      this.setEntity(this.playlistMount)
    }
  }
}
</script>