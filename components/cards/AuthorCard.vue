<template>
  <div :style="{ width: width + 'px' }">
    <div :style="{ height: width + 'px' }" class="relative overflow-hidden rounded-full bg-surface-container-high"><covers-author-image :author="author" rounded="full" /></div>
    <p class="mt-2 text-center font-bold text-[0.9375rem] leading-tight line-clamp-2">{{ name }}</p>
    <p v-if="!nameBelow" class="text-center text-sm text-on-surface-variant">{{ numBooks === 1 ? $strings.LabelOneBook : $getString('LabelBooksCount', [numBooks]) }}</p>
  </div>
</template>

<script>
export default {
  props: {
    author: {
      type: Object,
      default: () => {}
    },
    width: Number,
    height: Number,
    sizeMultiplier: {
      type: Number,
      default: 1
    },
    nameBelow: Boolean
  },
  data() {
    return {
      searching: false
    }
  },
  computed: {
    _author() {
      return this.author || {}
    },
    authorId() {
      return this._author.id
    },
    name() {
      return this._author.name || ''
    },
    numBooks() {
      return this._author.numBooks || 0
    }
  },
  methods: {},
  mounted() {}
}
</script>