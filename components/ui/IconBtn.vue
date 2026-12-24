<template>
  <button class="icon-btn ns-press" :class="{ 'is-plain': borderless }" :type="type" :disabled="disabled || loading" :aria-label="ariaLabel || null" :aria-busy="loading ? 'true' : null" @click.stop="$emit('click', $event)">
    <widgets-spinner-icon v-if="loading" />
    <ui-icon v-else :name="icon" :fill="fill" />
  </button>
</template>

<script>
export default {
  props: {
    icon: String,
    type: {
      type: String,
      default: 'button'
    },
    disabled: Boolean,
    fill: Boolean,
    borderless: Boolean,
    loading: Boolean,
    ariaLabel: String
  }
}
</script>
