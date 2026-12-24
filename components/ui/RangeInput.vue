<template>
  <div class="inline-flex min-h-12 items-center">
    <input :value="value" type="range" class="ns-range" :min="min" :max="max" :step="step" :aria-label="label" :style="{ width: inputWidth, '--range-progress': `${progressPercent}%` }" @input="$emit('input', Number($event.target.value))" />
    <p class="min-w-12 ml-3 tabular-nums text-sm text-fg-muted">{{ value }}%</p>
  </div>
</template>

<script>
export default {
  props: {
    value: [String, Number],
    label: String,
    min: Number,
    max: Number,
    step: Number,
    inputWidth: {
      type: String,
      default: 'unset'
    }
  },
  computed: {
    progressPercent() {
      const range = this.max - this.min
      return range ? Math.min(100, Math.max(0, ((Number(this.value) - this.min) / range) * 100)) : 0
    }
  }
}
</script>

<style>
.ns-range {
  -webkit-appearance: none;
  appearance: none;
  height: 48px;
  background: transparent;
}
.ns-range::-webkit-slider-runnable-track {
  height: 12px;
  border-radius: 6px;
  background: linear-gradient(90deg, rgb(var(--md-primary)) var(--range-progress), rgb(var(--md-outline-variant)) var(--range-progress));
}
.ns-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 5px;
  height: 36px;
  margin-top: -12px;
  border-radius: 3px;
  background: rgb(var(--md-on-surface));
}
.ns-range::-moz-range-track {
  height: 12px;
  border-radius: 6px;
  background: linear-gradient(90deg, rgb(var(--md-primary)) var(--range-progress), rgb(var(--md-outline-variant)) var(--range-progress));
}
.ns-range::-moz-range-thumb {
  width: 5px;
  height: 36px;
  border: 0;
  border-radius: 3px;
  background: rgb(var(--md-on-surface));
}
</style>
