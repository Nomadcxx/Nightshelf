<template>
  <div class="ns-row !min-h-16">
    <span class="flex-1 min-w-0 font-semibold" aria-hidden="true">{{ label }}</span>
    <ui-icon-btn v-if="$listeners.info" icon="info" borderless :aria-label="`${$strings.LabelMoreInfo}: ${label}`" @click="$emit('info')" />
    <ui-toggle-switch :value="value" :label="label" @input="$emit('input', $event)" />
  </div>
</template>

<script>
export default {
  props: {
    label: String,
    value: Boolean
  }
}
</script>
