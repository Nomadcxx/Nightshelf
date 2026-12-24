<template>
  <div class="px-6 pt-2">
    <div class="grid grid-cols-3 gap-2">
      <button v-for="minutes in presets" :key="minutes" type="button" class="btn ns-press px-0" @click="choose(minutes)">{{ minutes }} min</button>
      <slot />
    </div>
    <p class="mt-6 mb-2 text-sm font-semibold">{{ $strings.LabelCustomTime }}</p>
    <ui-stepper :can-decrease="custom > 1" @decrease="step(-1)" @increase="step(1)">{{ custom }} min</ui-stepper>
    <ui-btn color="filled" class="w-full mt-4" @click="choose(custom)">{{ $strings.ButtonSetTimer }}</ui-btn>
  </div>
</template>

<script>
/** A length of time in minutes: common ones to tap, and a stepper for the rest. */
export default {
  data() {
    return { custom: 20, presets: [5, 10, 15, 30, 45, 60, 90] }
  },
  methods: {
    async choose(minutes) {
      await this.$hapticsSelectionChange()
      this.$emit('select', minutes * 60 * 1000)
    },
    async step(by) {
      await this.$hapticsImpact()
      this.custom = Math.max(1, this.custom + by)
    }
  }
}
</script>
