<template functional>
  <svg class="ns-wave" :class="[data.class, data.staticClass]" :width="props.width" height="16" :viewBox="`0 0 ${props.width} 16`" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" aria-hidden="true">
    <path :d="$options.track(props)" stroke="rgb(var(--md-outline))" />
    <path v-if="props.progress > 0" :d="$options.played(props)" stroke="rgb(var(--md-primary))" />
  </svg>
</template>

<script>
import { wavePath, clampFraction } from '@/utils/wave'

/** How far through a book is, small and still, for rows and cards. */
export default {
  props: {
    progress: Number,
    width: { type: Number, default: 160 }
  },
  track({ progress, width }) {
    const at = clampFraction(progress) * (width - 4) + 2
    const from = progress > 0 ? at + 8 : 2
    return from < width - 2 ? `M${from} 8H${width - 2}` : ''
  },
  played({ progress, width }) {
    const to = Math.max(3, clampFraction(progress) * (width - 4) + 2)
    // Less than a full cycle reads as a stray mark rather than a wave.
    return to < 18 ? `M2 8H${to}` : wavePath({ from: 2, to, y: 8, amplitude: 4, wavelength: 16 })
  }
}
</script>
