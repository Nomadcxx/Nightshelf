<template>
  <div
    ref="card"
    :id="`collection-card-${index}`"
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
    <div class="ns-card__art"><covers-group-cover :name="title" :book-items="books" :width="width" :height="height" /></div>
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
    bookCoverAspectRatio: Number
  },
  data() {
    return {
      collection: null,
      isSelectionMode: false,
      selected: false
    }
  },
  computed: {
    title() {
      return this.collection ? this.collection.name : ''
    },
    books() {
      return this.collection ? this.collection.books || [] : []
    },
    store() {
      return this.$store || this.$nuxt.$store
    },
    currentLibraryId() {
      return this.store.state.libraries.currentLibraryId
    }
  },
  methods: {
    setEntity(_collection) {
      this.collection = _collection
    },
    setSelectionMode(val) {
      this.isSelectionMode = val
    },
    peekSource() {
      if (!this.collection) return null
      return { entityType: 'collection', collection: this.collection }
    },
    clickCard(e) {
      if (this.onPressClick()) {
        if (e) {
          e.stopPropagation()
          e.preventDefault()
        }
        return
      }
      if (!this.collection) return
      var router = this.$router || this.$nuxt.$router
      router.push(`/collection/${this.collection.id}`)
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
  mounted() {}
}
</script>