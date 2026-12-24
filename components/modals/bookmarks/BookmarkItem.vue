<template>
  <div class="flex items-center pr-2" :class="{ 'bg-secondary-container text-on-secondary-container': highlight }">
    <button type="button" class="ns-row ns-press min-w-0 flex-1" @click="click">
      <ui-icon name="bookmark" :fill="highlight" />
      <span class="min-w-0 flex-1">
        <span class="block truncate">{{ bookmark.title }}</span>
        <span class="block text-sm tabular-nums">{{ $secondsToTimestamp(bookmark.time / playbackRate) }}</span>
      </span>
    </button>
    <ui-icon-btn icon="edit" borderless :aria-label="`${$strings.ButtonEdit} ${bookmark.title}`" @click="editClick" />
    <ui-icon-btn icon="delete" borderless :aria-label="`${$strings.ButtonDelete} ${bookmark.title}`" @click="deleteClick" />
  </div>
</template>

<script>
export default {
  props: {
    bookmark: {
      type: Object,
      default: () => {}
    },
    highlight: Boolean,
    playbackRate: Number
  },
  computed: {},
  methods: {
    click() {
      this.$emit('click', this.bookmark)
    },
    deleteClick() {
      this.$emit('delete', this.bookmark)
    },
    editClick() {
      this.$emit('edit', this.bookmark)
    }
  }
}
</script>
