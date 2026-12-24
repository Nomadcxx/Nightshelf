<template>
  <div
    ref="card"
    class="flex items-center gap-4 min-h-[72px] py-2 rounded-2xl"
    :class="{ 'is-pressed': isPressed }"
    @click="onCardClick"
    @pointerdown="onPressPointerDown"
    @pointermove="onPressPointerMove"
    @pointerup="onPressPointerUp"
    @pointercancel="onPressPointerCancel"
    @lostpointercapture="onPressLostCapture"
    @contextmenu="onPressContextMenu"
    @keydown="onPressKeydown"
  >
    <covers-book-cover :library-item="libraryItem" :width="56" :book-cover-aspect-ratio="bookCoverAspectRatio" />
    <div class="min-w-0 flex-1">
      <p class="font-bold line-clamp-2">{{ title }}</p>
      <p class="truncate text-on-surface-variant">{{ authorName }}</p>
    </div>
  </div>
</template>

<script>
import libraryPressInteraction from '@/mixins/libraryPressInteraction'
import shelfEntityPeek from '@/mixins/shelfEntityPeek'

export default {
  mixins: [libraryPressInteraction, shelfEntityPeek],
  props: {
    episode: {
      type: Object,
      default: () => {}
    },
    libraryItem: {
      type: Object,
      default: () => {}
    }
  },
  computed: {
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    media() {
      return this.libraryItem ? this.libraryItem.media || {} : {}
    },
    mediaMetadata() {
      return this.media.metadata || {}
    },
    mediaType() {
      return this.libraryItem ? this.libraryItem.mediaType : null
    },
    isPodcast() {
      return this.mediaType === 'podcast'
    },
    title() {
      return this.episode?.title || 'No Title'
    },
    subtitle() {
      return this.mediaMetadata.title
    },
    authorName() {
      return this.mediaMetadata.author
    }
  },
  methods: {
    peekSource() {
      return { entityType: 'episode', libraryItem: this.libraryItem, episode: this.episode }
    },
    onCardClick(e) {
      // Runs before the wrapping nuxt-link's handler, so a committed hold
      // opens Peek without also navigating.
      if (this.onPressClick()) {
        e.stopPropagation()
        e.preventDefault()
      }
    }
  }
}
</script>

