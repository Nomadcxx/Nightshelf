<template>
  <button type="button" class="ns-row ns-press !min-h-16" aria-haspopup="dialog" @click="$emit('click')">
    <span class="flex-1 min-w-0">
      <span class="block font-semibold">{{ label }}</span>
      <span class="block text-[0.9375rem] text-on-surface-variant">{{ value }}</span>
    </span>
    <ui-icon name="arrow_drop_down" class="text-on-surface-variant" />
  </button>
</template>

<script>
export default {
  props: {
    label: String,
    value: String
  }
}
</script>
