<template>
  <button type="button" role="switch" class="ns-switch" :class="{ 'is-on': value }" :aria-checked="value ? 'true' : 'false'" :aria-label="label || null" :disabled="disabled" @click.stop="$emit('input', !value)">
    <span><ui-icon v-if="value" name="check" :size="16" /></span>
  </button>
</template>

<script>
export default {
  props: {
    value: Boolean,
    disabled: Boolean,
    label: String
  }
}
</script>

<style>
.ns-switch {
  position: relative;
  flex: none;
  width: 52px;
  height: 32px;
  border-radius: 16px;
  background-color: rgb(var(--md-surface-container-highest));
  box-shadow: inset 0 0 0 2px rgb(var(--md-outline));
}
/* 48px to touch without 48px of switch. */
.ns-switch::after {
  content: '';
  position: absolute;
  inset: -8px 0;
}
.ns-switch span {
  position: absolute;
  top: 4px;
  left: 4px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background-color: rgb(var(--md-outline));
  transform: scale(0.67);
  transition: transform var(--motion-fast) var(--ease-night-out);
}
.ns-switch.is-on {
  background-color: rgb(var(--md-primary));
  box-shadow: none;
}
.ns-switch.is-on span {
  background-color: rgb(var(--md-on-primary));
  color: rgb(var(--md-primary));
  transform: translateX(20px);
}
.ns-switch:disabled {
  opacity: 0.4;
}
</style>
