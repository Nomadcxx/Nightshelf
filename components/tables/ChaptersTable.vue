<template>
  <ui-disclosure :title="$strings.HeaderChapters" :count="chapters.length">
    <button v-for="chapter in chapters" :key="chapter.id" type="button" class="ns-row ns-press !min-h-[52px]" @click="goToTimestamp(chapter.start)">
      <span class="flex-1 min-w-0">{{ chapter.title }}</span>
      <span class="tabular-nums text-on-surface-variant">{{ $secondsToTimestamp(chapter.start) }}</span>
    </button>
  </ui-disclosure>
</template>

<script>
export default {
  props: {
    libraryItem: {
      type: Object,
      default: () => {}
    }
  },
  computed: {
    libraryItemId() {
      return this.libraryItem.id
    },
    media() {
      return this.libraryItem ? this.libraryItem.media || {} : {}
    },
    metadata() {
      return this.media.metadata || {}
    },
    chapters() {
      return this.media.chapters || []
    },
    userCanUpdate() {
      return this.$store.getters['user/getUserCanUpdate']
    }
  },
  methods: {
    goToTimestamp(time) {
      this.$emit('playAtTimestamp', time)
    }
  }
}
</script>
