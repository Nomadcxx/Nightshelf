<template>
  <div class="relative">
    <ui-icon v-if="prependIcon" :name="prependIcon" :size="24" class="absolute left-4 top-4 text-on-surface-variant pointer-events-none" />
    <input
      :id="inputId"
      ref="input"
      class="ns-field"
      :class="{ 'has-prepend': prependIcon, 'has-append': clearable || appendIcon || isPassword }"
      :type="isPassword && revealed ? 'text' : type"
      :value="value"
      :autofocus="autofocus"
      :disabled="disabled"
      :readonly="readonly"
      :inputmode="inputmode"
      :enterkeyhint="enterkeyhint"
      autocorrect="off"
      autocapitalize="none"
      :autocomplete="autocomplete"
      :placeholder="placeholder"
      :aria-label="ariaLabel || placeholder"
      @input="$emit('input', $event.target.value)"
    />
    <button v-if="clearable && value" type="button" class="ns-field-action" :aria-label="$strings.ButtonClear" @click.stop="clear"><ui-icon name="close" :size="24" /></button>
    <button v-else-if="isPassword" type="button" class="ns-field-action" :aria-label="$strings.LabelShowPassword" :aria-pressed="revealed ? 'true' : 'false'" @click.stop="revealed = !revealed"><ui-icon :name="revealed ? 'visibility_off' : 'visibility'" :size="24" /></button>
    <ui-icon v-else-if="appendIcon" :name="appendIcon" :size="24" class="absolute right-4 top-4 text-on-surface-variant pointer-events-none" />
  </div>
</template>

<script>
export default {
  props: {
    value: [String, Number],
    inputId: String,
    placeholder: String,
    ariaLabel: String,
    type: {
      type: String,
      default: 'text'
    },
    inputmode: String,
    enterkeyhint: String,
    autocomplete: {
      type: String,
      default: 'off'
    },
    disabled: Boolean,
    readonly: Boolean,
    autofocus: Boolean,
    prependIcon: String,
    appendIcon: String,
    clearable: Boolean
  },
  data() {
    return { revealed: false }
  },
  computed: {
    isPassword() {
      return this.type === 'password'
    }
  },
  methods: {
    clear() {
      this.$emit('input', '')
      this.focus()
    },
    focus() {
      this.$refs.input?.focus()
    }
  }
}
</script>

<style>
.ns-field.has-prepend {
  padding-left: 52px;
}
.ns-field.has-append {
  padding-right: 52px;
}
.ns-field-action {
  position: absolute;
  top: 4px;
  right: 4px;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  color: rgb(var(--md-on-surface-variant));
}
input[type='time']::-webkit-calendar-picker-indicator {
  filter: invert(100%);
}
</style>
