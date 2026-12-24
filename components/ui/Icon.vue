<template functional>
  <svg
    class="ns-icon"
    :class="[data.class, data.staticClass]"
    :style="[data.style, data.staticStyle, props.size ? { width: props.size + 'px', height: props.size + 'px' } : null]"
    viewBox="0 -960 960 960"
    fill="currentColor"
    aria-hidden="true"
    v-on="listeners"
  >
    <path :d="$options.pathFor(props.name, props.fill)" />
  </svg>
</template>

<script>
import { icons } from '@/assets/icons/material-symbols'

/**
 * One Material Symbol. Sized by `size` in pixels, or by the surrounding font size.
 * Functional, so a shelf of cards does not pay for a component per icon.
 */
export default {
  props: {
    name: String,
    size: [Number, String],
    fill: Boolean
  },
  pathFor(name, fill) {
    const icon = icons[name] || icons.info
    return (fill && icon.fill) || icon.d
  }
}
</script>
