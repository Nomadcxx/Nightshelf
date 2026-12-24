<template>
  <modals-modal v-model="show" sheet :title="$strings.HeaderLibraryView">
    <button v-for="option in options" :key="option.value" type="button" class="ns-row ns-press" :class="{ 'is-selected': option.value === mode }" :aria-pressed="option.value === mode ? 'true' : 'false'" @click="select(option.value)">
      <ui-icon :name="option.icon" />
      <span class="flex-1 min-w-0">
        <span class="block">{{ option.label }}</span>
        <span class="block text-sm font-normal opacity-80">{{ option.description }}</span>
      </span>
      <ui-icon v-if="option.value === mode" name="check" />
    </button>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean,
    mode: {
      type: String,
      default: 'rails'
    }
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(value) {
        this.$emit('input', value)
      }
    },
    options() {
      return [
        { value: 'rails', icon: 'view_list', label: this.$strings.LabelCuratedRails, description: this.$strings.MessageCuratedRailsDescription },
        { value: 'grid', icon: 'grid_view', label: this.$strings.LabelCoverGrid, description: this.$strings.MessageCoverGridDescription },
        { value: 'compact', icon: 'format_list_bulleted', label: this.$strings.LabelCompactList, description: this.$strings.MessageCompactListDescription }
      ]
    }
  },
  methods: {
    select(mode) {
      this.$emit('select', mode)
      this.show = false
    }
  }
}
</script>
