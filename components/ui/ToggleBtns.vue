<template>
  <div class="ns-segments" role="group" :aria-label="name">
    <button v-for="item in items" :key="String(item.value)" type="button" class="ns-press" :aria-pressed="item.value === value ? 'true' : 'false'" @click.stop="$emit('input', item.value)">
      {{ item.text }}
    </button>
  </div>
</template>

<script>
export default {
  props: {
    name: String,
    value: [String, Number, Boolean],
    items: {
      type: Array,
      default: () => []
    }
  }
}
</script>
