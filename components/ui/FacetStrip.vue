<template>
  <div class="ns-chips px-4 py-2" role="group" :aria-label="ariaLabel">
    <button v-for="item in items" :key="item.value" type="button" class="ns-chip ns-press" :aria-pressed="item.value === value ? 'true' : 'false'" @click="$emit('select', item.value)">
      <span class="truncate">{{ item.label }}</span>
    </button>
  </div>
</template>

<script>
export default {
  props: {
    ariaLabel: {
      type: String,
      required: true
    },
    value: {
      type: String,
      default: 'all'
    },
    items: {
      type: Array,
      default: () => []
    }
  }
}
</script>
