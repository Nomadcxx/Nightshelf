<template>
  <div class="relative overflow-hidden" :style="{ height: height + 'px', width: width + 'px' }">
    <img v-for="(src, index) in covers" :key="src" :src="src" alt="" loading="lazy" decoding="async" class="absolute top-0 h-full object-cover object-left" :style="{ left: index * step + 'px', width: coverWidth + 'px', zIndex: covers.length - index, boxShadow: '3px 0 6px rgb(0 0 0 / 0.45)' }" />
    <p v-if="!covers.length" class="ns-card__name">{{ name }}</p>
  </div>
</template>

<script>
/** Several books as one tile: the first in front, the rest showing behind it. */
export default {
  props: {
    name: String,
    bookItems: { type: Array, default: () => [] },
    width: Number,
    height: Number
  },
  computed: {
    covers() {
      const urls = this.bookItems.map((item) => this.$store.getters['globals/getLibraryItemCoverSrc'](item))
      return [...new Set(urls)].slice(0, 4)
    },
    coverWidth() {
      if (this.covers.length === 1) return this.width
      return Math.min(this.height, this.width * 0.7)
    },
    step() {
      return this.covers.length > 1 ? (this.width - this.coverWidth) / (this.covers.length - 1) : 0
    }
  }
}
</script>
