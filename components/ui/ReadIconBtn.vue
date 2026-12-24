<template>
  <ui-icon-btn :icon="isRead ? 'check_circle' : 'beenhere'" :class="{ 'text-primary': isRead }" :disabled="disabled" :borderless="borderless" :aria-label="isRead ? $strings.MessageMarkAsNotFinished : $strings.MessageMarkAsFinished" @click="$emit('click', $event)" />
</template>

<script>
export default {
  props: {
    isRead: Boolean,
    disabled: Boolean,
    borderless: Boolean
  }
}
</script>
