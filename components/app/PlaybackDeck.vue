<template>
  <div class="ns-deck">
    <button type="button" class="ns-press" :style="buttonStyle" :disabled="jumpDisabled" :aria-label="$getString('LabelBackSeconds', [backSeconds])" @click="$emit('back')">
      <ui-icon :name="backIcon" :size="44" /><span v-if="backIcon === 'replay'" class="ns-deck__seconds">{{ jumpLabel(backSeconds) }}</span>
    </button>
    <button type="button" class="is-play ns-press" :style="buttonStyle" :disabled="loading" :aria-label="playing ? $strings.ButtonPause : $strings.ButtonPlay" :aria-busy="loading ? 'true' : null" @click="$emit('toggle')">
      <widgets-spinner-icon v-if="loading" style="width: 44px; height: 44px" />
      <ui-icon v-else :name="playing ? 'pause' : 'play_arrow'" :size="60" fill />
    </button>
    <button type="button" class="ns-press" :style="buttonStyle" :disabled="jumpDisabled" :aria-label="$getString('LabelForwardSeconds', [forwardSeconds])" @click="$emit('forward')">
      <ui-icon :name="forwardIcon" :size="44" /><span v-if="forwardIcon === 'forward_media'" class="ns-deck__seconds">{{ jumpLabel(forwardSeconds) }}</span>
    </button>
  </div>
</template>

<script>
import { jumpIcon } from '@/utils/jumpIcon'

export default {
  props: {
    playing: Boolean,
    loading: Boolean,
    jumpDisabled: Boolean,
    /** Any CSS height; the player lets it shrink on short screens. */
    height: { type: String, default: '112px' }
  },
  computed: {
    buttonStyle() {
      return { height: this.height }
    },
    backSeconds() {
      return this.$store.getters.getJumpBackwardsTime
    },
    forwardSeconds() {
      return this.$store.getters.getJumpForwardTime
    },
    backIcon() {
      return jumpIcon('back', this.backSeconds)
    },
    forwardIcon() {
      return jumpIcon('forward', this.forwardSeconds)
    }
  },
  methods: {
    jumpLabel(seconds) {
      return seconds < 60 ? `${seconds}s` : `${seconds / 60}m`
    }
  }
}
</script>

<style>
.ns-deck > button {
  align-content: center;
}
.ns-deck__seconds {
  font-size: 0.875rem;
  font-weight: 700;
}
</style>
