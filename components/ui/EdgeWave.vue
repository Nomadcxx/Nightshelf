<template>
  <div ref="root" class="ns-edge" :class="{ 'has-handle': seekable }">
    <svg width="100%" height="64" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path ref="fill" fill="var(--ns-below, rgb(var(--md-surface)))" />
      <path ref="track" stroke="rgb(var(--md-outline))" stroke-width="9" />
      <path ref="played" stroke="rgb(var(--md-primary))" stroke-width="9" />
      <path v-if="seekable" ref="handle" stroke="#fff" stroke-width="5" />
    </svg>
    <input v-if="seekable" type="range" min="0" :max="max" step="1" :value="Math.floor(shown)" :disabled="disabled" :aria-label="label" :aria-valuetext="valueText" @input="preview" @change="commit" />
  </div>
</template>

<script>
import { wavePath, clampFraction } from '@/utils/wave'

const MIDDLE = 32
const AMPLITUDE = 15
const WAVELENGTH = 52
/** Radians per millisecond; one wavelength takes about 1.8 seconds to pass. */
const SPEED = -0.0035
/** Two screen refreshes. The movement is slow enough that 60fps only costs battery. */
const FRAME_MS = 33

/**
 * The full-width edge between the cover and the controls, which is also the
 * progress bar. The part that has been played is a wave; it travels while
 * playing and settles flat when paused. With `seekable` a real range input lies
 * over it, so dragging, keyboard and TalkBack all work.
 *
 * Paths are written straight to the DOM: a frame of animation must not cost a
 * Vue render.
 */
export default {
  props: {
    value: { type: Number, default: 0 },
    max: { type: Number, default: 1 },
    playing: Boolean,
    /** Keep the wave when still, for places that show progress without playback. */
    resting: Boolean,
    seekable: Boolean,
    disabled: Boolean,
    label: String,
    valueText: String
  },
  data() {
    return { dragged: null }
  },
  computed: {
    shown() {
      return this.dragged ?? this.value
    },
    fraction() {
      return this.max > 0 ? clampFraction(this.shown / this.max) : 0
    },
    still() {
      return this.$store.getters['globals/motionMode'] === 'reduced'
    }
  },
  watch: {
    fraction: 'draw',
    playing: 'start',
    still: 'start'
  },
  methods: {
    preview(event) {
      this.dragged = Number(event.target.value)
      this.$emit('preview', this.dragged)
    },
    commit(event) {
      this.$emit('seek', Number(event.target.value))
      this.dragged = null
      this.$emit('preview', null)
    },
    targetAmplitude() {
      return this.playing || this.resting || this.still ? AMPLITUDE : 0
    },
    start() {
      if (this.frame) return
      this.lastFrame = 0
      this.frame = requestAnimationFrame(this.tick)
    },
    tick(now) {
      this.frame = null
      const elapsed = this.lastFrame ? now - this.lastFrame : FRAME_MS
      const target = this.targetAmplitude()
      if (elapsed >= FRAME_MS - 2) {
        this.lastFrame = now
        const step = this.still ? 1 : Math.min(1, elapsed / 160)
        this.amplitude += (target - this.amplitude) * step
        if (Math.abs(target - this.amplitude) < 0.2) this.amplitude = target
        if (this.playing && !this.still) this.phase = (this.phase + elapsed * SPEED) % (2 * Math.PI)
        this.draw()
      }
      const moving = (this.playing && !this.still) || this.amplitude !== target
      if (moving) this.frame = requestAnimationFrame(this.tick)
    },
    draw() {
      const { fill, track, played, handle } = this.$refs
      if (!fill || !this.width) return
      // Barely started still shows as started: a dot, not an empty line.
      const at = this.fraction > 0 ? Math.max(5, this.fraction * this.width) : 0
      const gap = this.seekable ? 10.5 : 10
      const wave = { from: 0, y: MIDDLE, amplitude: this.amplitude, wavelength: WAVELENGTH, phase: this.phase }

      fill.setAttribute('d', `${wavePath({ ...wave, to: at })}L${this.width} ${MIDDLE}V64H0Z`)
      played.setAttribute('d', at > gap ? wavePath({ ...wave, to: at - (this.seekable ? gap : 0) }) : at && !this.seekable ? `M5 ${MIDDLE}h0.01` : '')
      track.setAttribute('d', at + gap < this.width ? `M${at + gap} ${MIDDLE}H${this.width}` : '')
      if (handle) {
        const x = Math.min(this.width - 3, Math.max(3, at))
        handle.setAttribute('d', `M${x} ${MIDDLE - 26}V${MIDDLE + 26}`)
      }
    },
    measure() {
      this.width = this.$refs.root?.clientWidth || 0
      this.draw()
    }
  },
  created() {
    // Animation state, deliberately not reactive.
    this.frame = null
    this.lastFrame = 0
    this.phase = 0
    this.width = 0
    this.amplitude = this.targetAmplitude()
  },
  mounted() {
    this.measure()
    this.observer = new ResizeObserver(this.measure)
    this.observer.observe(this.$refs.root)
    if (this.playing) this.start()
  },
  beforeDestroy() {
    this.observer.disconnect()
    cancelAnimationFrame(this.frame)
  }
}
</script>

<style>
.ns-edge {
  position: relative;
  height: 64px;
  margin-bottom: -1px;
}
.ns-edge svg {
  display: block;
  position: absolute;
  inset: 0;
}
.ns-edge input {
  position: absolute;
  inset: 4px 0;
  width: 100%;
  height: 56px;
  margin: 0;
  opacity: 0;
  touch-action: pan-y;
}
.ns-edge:focus-within {
  outline: 3px solid rgb(var(--md-primary));
  outline-offset: -3px;
}
.ns-edge:focus-within:not(:has(:focus-visible)) {
  outline: none;
}
</style>
