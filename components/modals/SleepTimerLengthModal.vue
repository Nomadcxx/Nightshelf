<template>
  <modals-modal v-model="show" sheet :title="$strings.HeaderSleepTimer">
    <modals-duration-picker @select="select">
      <button type="button" class="btn ns-press px-0 col-span-2" @click="select(0)">{{ $strings.LabelEndOfChapter }}</button>
    </modals-duration-picker>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    }
  },
  methods: {
    select(milliseconds) {
      this.show = false
      this.$nextTick(() => this.$emit('change', milliseconds))
    }
  }
}
</script>
