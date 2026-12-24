<template>
  <component :is="to ? 'nuxt-link' : 'button'" class="btn ns-press" :class="classList" :to="to || null" :type="to ? null : type" :disabled="disabled || loading" :aria-busy="loading ? 'true' : null" @click="$emit('click', $event)">
    <widgets-spinner-icon v-if="loading" />
    <slot v-else />
  </component>
</template>

<script>
const LOOKS = { success: 'btn-filled', filled: 'btn-filled', error: 'btn-error', text: 'btn-text' }

export default {
  props: {
    to: String,
    /** 'success' or 'filled' for the main action, 'error', 'text'; anything else is tonal. */
    color: String,
    type: {
      type: String,
      default: 'button'
    },
    small: Boolean,
    loading: Boolean,
    disabled: Boolean
  },
  computed: {
    classList() {
      return [LOOKS[this.color], { 'btn-small': this.small }]
    }
  }
}
</script>
