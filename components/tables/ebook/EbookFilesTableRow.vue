<template>
  <div class="ns-row !pr-2">
    <span class="flex-1 min-w-0 break-words">{{ file.metadata.filename }} <ui-icon v-if="isPrimary" name="check_circle" class="text-primary" /></span>
    <ui-icon-btn icon="auto_stories" borderless :aria-label="`${$strings.ButtonRead}: ${file.metadata.filename}`" @click="readEbook" />
    <ui-icon-btn v-if="contextMenuItems.length" icon="more_vert" borderless :aria-label="$strings.ButtonMoreOptions" @click="clickMore" />
  </div>
</template>

<script>
export default {
  props: {
    libraryItemId: String,
    showFullPath: Boolean,
    file: {
      type: Object,
      default: () => {}
    }
  },
  data() {
    return {}
  },
  computed: {
    userCanUpdate() {
      return this.$store.getters['user/getUserCanUpdate']
    },
    isPrimary() {
      return !this.file.isSupplementary
    },
    libraryIsAudiobooksOnly() {
      return this.$store.getters['libraries/getLibraryIsAudiobooksOnly']
    },
    contextMenuItems() {
      const items = []
      if (this.userCanUpdate && !this.libraryIsAudiobooksOnly) {
        items.push({
          text: this.isPrimary ? this.$strings.LabelSetEbookAsSupplementary : this.$strings.LabelSetEbookAsPrimary,
          value: 'updateStatus'
        })
      }
      return items
    }
  },
  methods: {
    clickMore() {
      this.$emit('more', {
        file: this.file,
        items: this.contextMenuItems
      })
    },
    readEbook() {
      this.$emit('read', this.file.ino)
    }
  },
  mounted() {}
}
</script>
