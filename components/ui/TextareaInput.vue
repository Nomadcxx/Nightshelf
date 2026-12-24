<template>
  <textarea ref="input" class="ns-field py-3" :value="value" :rows="rows" :readonly="readonly" :disabled="disabled" :placeholder="placeholder" @input="$emit('input', $event.target.value)" @change="$emit('change', $event.target.value)" />
</template>

<script>
export default {
  props: {
    value: [String, Number],
    placeholder: String,
    readonly: Boolean,
    rows: {
      type: Number,
      default: 2
    },
    disabled: Boolean
  },
  methods: {
    blur() {
      this.$refs.input?.blur()
    }
  }
}
</script>
