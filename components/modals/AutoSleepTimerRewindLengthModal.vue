<template>
  <modals-modal v-model="show" sheet :title="$strings.LabelAutoRewindTime">
    <modals-duration-picker @select="select">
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
