<template>
  <modals-modal v-model="show" sheet :title="$strings.LabelPlaybackSpeed" @input="modalInput">
    <div class="px-6 pt-2">
      <ui-stepper :can-decrease="canDecrement" :can-increase="canIncrement" @decrease="decrement" @increase="increment">{{ playbackRate }}×</ui-stepper>
      <div class="grid grid-cols-4 gap-2 mt-6">
        <button v-for="rate in rates" :key="rate" type="button" class="btn ns-press px-0" :class="{ 'btn-filled': rate === selected }" :aria-pressed="rate === selected ? 'true' : 'false'" @click="clickedOption(rate)">{{ rate }}×</button>
      </div>
    </div>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean,
    playbackRate: Number
  },
  data() {
    return {
      currentPlaybackRate: 0,
      MIN_SPEED: 0.5,
      MAX_SPEED: 10
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.currentPlaybackRate = this.selected
      }
    }
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    selected: {
      get() {
        return this.playbackRate
      },
      set(val) {
        this.$emit('update:playbackRate', val)
      }
    },
    rates() {
      return [0.8, 1, 1.1, 1.2, 1.3, 1.5, 1.7, 2]
    },
    canIncrement() {
      return this.playbackRate + 0.1 <= this.MAX_SPEED
    },
    canDecrement() {
      return this.playbackRate - 0.1 >= this.MIN_SPEED
    }
  },
  methods: {
    increment() {
      if (this.selected + 0.1 > this.MAX_SPEED) return
      var newPlaybackRate = this.selected + 0.1
      this.selected = Number(newPlaybackRate.toFixed(1))
    },
    decrement() {
      if (this.selected - 0.1 < this.MIN_SPEED) return
      var newPlaybackRate = this.selected - 0.1
      this.selected = Number(newPlaybackRate.toFixed(1))
    },
    modalInput(val) {
      if (!val) {
        if (this.currentPlaybackRate !== this.selected) {
          this.$emit('change', this.selected)
        }
      }
    },
    clickedOption(rate) {
      this.selected = Number(rate)
      this.show = false
      this.$emit('change', Number(rate))
    }
  }
}
</script>
