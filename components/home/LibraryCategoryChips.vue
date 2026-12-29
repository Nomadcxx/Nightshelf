<template>
  <div class="w-full">
    <div v-if="isLoading" class="min-h-12 px-3 flex items-center gap-2">
      <widgets-loading-spinner size="la-sm" />
      <p class="text-sm text-on-surface-variant">{{ $strings.MessageLoading }}</p>
    </div>
    <ui-facet-strip v-else-if="chips.length" :aria-label="$strings.LabelCategories" :items="[{ value: 'all', label: $strings.LabelAll }, ...chips]" :value="filterBy" @select="(value) => $emit('change', value)" />
  </div>
</template>

<script>
import { categoryChips } from '@/utils/categoryFilter'

/** Shortcuts to the library's categories, which gather every spelling of a genre under one name. */
export default {
  props: {
    filterBy: {
      type: String,
      default: 'all'
    }
  },
  computed: {
    libraryId() {
      return this.$store.getters['libraries/getCurrentLibrary']?.id
    },
    chips() {
      return categoryChips(this.$store.state.categories.entries, this.filterBy)
    },
    isLoading() {
      return this.$store.state.categories.isLoading && !this.chips.length
    }
  },
  watch: {
    libraryId: {
      immediate: true,
      handler() {
        this.$store.dispatch('categories/load')
      }
    }
  }
}
</script>
