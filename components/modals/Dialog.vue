<template>
  <modals-modal v-model="show" sheet :title="title">
    <ul role="listbox" :aria-label="title">
      <li v-for="item in itemsToShow" :key="item.value" :ref="`item-${item.value}`" role="option" :aria-selected="selected === item.value ? 'true' : 'false'">
        <slot :name="item.value" :item="item" :selected="item.value === selected">
          <button type="button" class="ns-row ns-press" :class="{ 'is-selected': selected === item.value }" @click="$emit('action', item.value)">
            <ui-icon v-if="item.icon" :name="item.icon" />
            <span class="flex-1 min-w-0">{{ item.text }}</span>
            <ui-icon v-if="selected === item.value" name="check" />
          </button>
        </slot>
      </li>
    </ul>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean,
    title: String,
    items: {
      type: Array,
      default: () => []
    },
    selected: [String, Number]
  },
  watch: {
    show: {
      immediate: true,
      handler(newVal) {
        if (newVal) this.$nextTick(() => this.$refs[`item-${this.selected}`]?.[0]?.scrollIntoView({ block: 'center' }))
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
    itemsToShow() {
      return this.items.map((item) => (typeof item === 'string' ? { text: item, value: item } : item))
    }
  }
}
</script>
