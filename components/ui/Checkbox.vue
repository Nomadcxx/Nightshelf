<template>
  <label class="ns-check" :class="{ 'is-disabled': disabled }">
    <input type="checkbox" :checked="value" :disabled="disabled" @change="$emit('input', $event.target.checked)" />
    <ui-icon :name="value ? 'check_box' : 'check_box_outline_blank'" :size="24" :class="value ? 'text-primary' : 'text-on-surface-variant'" />
    <span v-if="label">{{ label }}</span>
  </label>
</template>

<script>
export default {
  props: {
    value: Boolean,
    label: String,
    disabled: Boolean
  }
}
</script>

<style>
.ns-check {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
}
.ns-check input {
  position: absolute;
  opacity: 0;
}
.ns-check:focus-within .ns-icon {
  outline: 3px solid rgb(var(--md-primary));
  border-radius: 4px;
}
.ns-check.is-disabled {
  opacity: 0.45;
}
</style>
