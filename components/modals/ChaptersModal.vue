<template>
  <modals-modal v-model="show" sheet :title="$getString('LabelChaptersCount', [chapters.length])">
    <ol>
      <li v-for="chapter in chapters" :key="chapter.id" :ref="`chapter-${chapter.id}`">
        <button type="button" class="ns-row ns-press" :class="{ 'is-selected': currentChapterId === chapter.id }" :aria-current="currentChapterId === chapter.id ? 'true' : null" @click="clickedOption(chapter)">
          <span class="flex-1 min-w-0 line-clamp-2">{{ chapter.title }}</span>
          <span class="flex-none text-right tabular-nums text-sm">{{ $secondsToTimestamp(Math.max(0, chapter.end - chapter.start) / _playbackRate) }}</span>
        </button>
      </li>
    </ol>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean,
    chapters: {
      type: Array,
      default: () => []
    },
    currentChapter: {
      type: Object,
      default: () => null
    },
    playbackRate: Number
  },
  watch: {
    value(newVal) {
      if (newVal) {
        this.$nextTick(this.scrollToChapter)
      }
    }
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    _playbackRate() {
      if (!this.playbackRate || isNaN(this.playbackRate)) return 1
      return this.playbackRate
    },
    currentChapterId() {
      return this.currentChapter?.id
    }
  },
  methods: {
    clickedOption(chapter) {
      this.$emit('select', chapter)
    },
    scrollToChapter() {
      this.$refs[`chapter-${this.currentChapterId}`]?.[0]?.scrollIntoView({ block: 'center' })
    }
  }
}
</script>
