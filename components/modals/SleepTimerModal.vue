<template>
  <modals-modal v-model="show" sheet :title="$strings.HeaderSleepTimer">
    <div v-if="sleepTimerRunning" class="px-6 pt-2">
      <ui-stepper :can-decrease="currentTime > 300" @decrease="adjust('decrease')" @increase="adjust('increase')">{{ timeRemainingPretty }}</ui-stepper>
      <ui-btn color="filled" class="w-full mt-6" @click="cancelSleepTimer">{{ isAuto ? $strings.ButtonDisableAutoTimer : $strings.ButtonCancelTimer }}</ui-btn>
    </div>
    <modals-duration-picker v-else @select="start($event, false)">
      <button v-if="currentEndOfChapterTime" type="button" class="btn ns-press px-0 col-span-2" @click="start(currentEndOfChapterTime * 1000, true)">{{ $strings.LabelEndOfChapter }}</button>
    </modals-duration-picker>
  </modals-modal>
</template>

<script>
import { Dialog } from '@capacitor/dialog'

export default {
  props: {
    value: Boolean,
    currentTime: Number,
    sleepTimerRunning: Boolean,
    currentEndOfChapterTime: Number,
    isAuto: Boolean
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
    timeRemainingPretty() {
      return this.currentTime > 0 ? this.$secondsToTimestamp(this.currentTime) : '0:00'
    }
  },
  methods: {
    start(time, isChapterTime) {
      this.show = false
      this.$nextTick(() => this.$emit('change', { time, isChapterTime }))
    },
    async cancelSleepTimer() {
      if (this.isAuto) {
        const { value } = await Dialog.confirm({
          title: this.$strings.HeaderConfirm,
          message: this.$strings.MessageConfirmDisableAutoTimer
        })
        if (!value) return
      }

      await this.$hapticsImpact()
      this.$emit('cancel')
      this.show = false
    },
    async adjust(direction) {
      await this.$hapticsImpact()
      this.$emit(direction)
    }
  }
}
</script>
