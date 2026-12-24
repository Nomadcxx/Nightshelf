<template>
  <div class="flex items-center justify-between gap-3">
    <ui-icon-btn icon="remove" :disabled="!canDecrease" :aria-label="$strings.LabelDecrease" @click="$emit('decrease')" />
    <p class="ns-title text-3xl tabular-nums text-center" aria-live="polite"><slot /></p>
    <ui-icon-btn icon="add" :disabled="!canIncrease" :aria-label="$strings.LabelIncrease" @click="$emit('increase')" />
  </div>
</template>

<script>
export default {
  props: {
    canDecrease: { type: Boolean, default: true },
    canIncrease: { type: Boolean, default: true }
  }
}
</script>
