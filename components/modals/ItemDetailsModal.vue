<template>
  <modals-modal v-model="show" sheet :title="$strings.HeaderDetails">
    <div class="px-6 pt-2 grid gap-3">
      <p class="text-lg font-bold">{{ mediaMetadata.title }}</p>
      <p v-if="size">{{ $strings.LabelSize }}: {{ $bytesPretty(size) }}</p>
      <p class="text-sm text-on-surface-variant break-all">ID: {{ _libraryItem.id }}</p>
    </div>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean,
    libraryItem: {
      type: Object,
      default: () => {}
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
    _libraryItem() {
      return this.libraryItem || {}
    },
    media() {
      return this._libraryItem.media || {}
    },
    mediaMetadata() {
      return this.media.metadata || {}
    },
    size() {
      return this.media.size
    }
  },
}
</script>
