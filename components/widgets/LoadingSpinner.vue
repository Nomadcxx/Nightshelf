<template>
  <widgets-spinner-icon class="text-primary" :style="{ width: pixels + 'px', height: pixels + 'px' }" />
</template>

<script>
const PIXELS = { 'la-sm': 24, 'la-lg': 36, 'la-2x': 48, 'la-3x': 64 }

export default {
  props: {
    size: {
      type: String,
      default: 'la-sm'
    }
  },
  computed: {
    pixels() {
      return PIXELS[this.size] || 32
    }
  }
}
</script>
