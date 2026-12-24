<template>
  <label class="block w-full">
    <span v-if="label" class="block pb-1 text-sm font-semibold">{{ label }}</span>
    <span class="relative block">
      <select class="ns-field" :value="value" :disabled="disabled" :aria-label="label || placeholder" @change="select">
        <option v-if="!selectedItem" value="" disabled selected>{{ placeholder }}</option>
        <option v-for="item in items" :key="item.value" :value="item.value">{{ item.text }}</option>
      </select>
      <ui-icon name="arrow_drop_down" :size="24" class="absolute right-4 top-4 pointer-events-none" />
    </span>
  </label>
</template>

<script>
/** The platform's own picker: right size, scrolls, and is already accessible. */
export default {
  props: {
    value: [String, Number],
    label: String,
    items: {
      type: Array,
      default: () => []
    },
    disabled: Boolean,
    placeholder: String
  },
  computed: {
    selectedItem() {
      return this.items.find((item) => item.value === this.value)
    }
  },
  methods: {
    select(event) {
      // The DOM turns values into strings; hand back the caller's own.
      const item = this.items.find((i) => String(i.value) === event.target.value)
      if (item) this.$emit('input', item.value)
    }
  }
}
</script>
