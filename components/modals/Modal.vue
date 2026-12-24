<template>
  <div ref="wrapper" class="modal modal-bg fixed inset-0 z-50 flex justify-center bg-black/60" :class="sheet ? 'items-end' : 'items-center'" :style="colors" @keydown.esc="show = false">
    <template v-if="!sheet">
      <button type="button" :aria-label="$strings.ButtonClose" class="absolute z-40 top-10 right-3 icon-btn ns-press" @click="show = false">
        <ui-icon name="close" />
      </button>
      <slot name="outer" />
    </template>

    <div ref="content" class="relative text-on-surface" :class="sheet ? 'ns-bottom-sheet' : 'max-h-screen'" :style="contentStyle" role="dialog" aria-modal="true" :aria-label="title || null" tabindex="-1" v-click-outside="clickBg">
      <header v-if="sheet" class="flex items-center gap-2 pl-6 pr-3 pt-4 pb-2">
        <h2 class="ns-section-title flex-1 min-w-0 truncate">{{ title }}</h2>
        <slot name="actions" />
        <ui-icon-btn icon="close" borderless :aria-label="$strings.ButtonClose" @click="show = false" />
      </header>
      <div v-if="sheet" ref="scroller" class="ns-sheet-scroll"><slot /></div>
      <slot v-else />
    </div>
  </div>
</template>

<script>
import { schemeVars } from '@/utils/coverScheme'

/**
 * Everything that covers the screen. With `sheet` it is a titled bottom sheet,
 * which is what any short list or form should use; without it the slot owns the
 * whole screen (cover viewer, podcast feed).
 */
export default {
  props: {
    value: Boolean,
    processing: Boolean,
    persistent: {
      type: Boolean,
      default: true
    },
    sheet: Boolean,
    title: String,
    width: {
      type: [String, Number],
      default: 500
    },
    height: {
      type: [String, Number],
      default: 'unset'
    },
    maxWidth: {
      type: String,
      default: '90%'
    }
  },
  watch: {
    show(newVal) {
      if (newVal) this.setShow()
      else this.setHide()
    }
  },
  computed: {
    /** Sheets hang off the body, outside the screen that opened them, so they take its cover's colours here. */
    colors() {
      return schemeVars(this.$store.getters['globals/screenScheme'])
    },
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    contentStyle() {
      if (this.sheet) return null
      const size = (value) => (typeof value === 'string' ? value : `${value}px`)
      return { minHeight: '200px', height: size(this.height), width: size(this.width), maxWidth: this.maxWidth }
    },
    hiddenTransform() {
      return this.sheet ? 'translateY(100%)' : 'scale(0.9)'
    }
  },
  methods: {
    clickBg(ev) {
      if (this.processing && this.persistent) return
      if (ev?.target?.classList?.contains('modal-bg')) this.show = false
    },
    setShow() {
      this.$store.commit('globals/setIsModalOpen', true)
      this.returnFocusTo = document.activeElement
      this.content.style.transform = this.hiddenTransform
      document.body.appendChild(this.el)
      document.documentElement.classList.add('modal-open')
      // Reading layout commits the starting position, so the next line animates.
      this.content.getBoundingClientRect()
      this.content.style.transform = 'none'
      this.content.focus({ preventScroll: true })
    },
    setHide() {
      this.$store.commit('globals/setIsModalOpen', false)
      this.el.remove()
      document.documentElement.classList.remove('modal-open')
      if (this.returnFocusTo?.isConnected) this.returnFocusTo.focus({ preventScroll: true })
      this.returnFocusTo = null
    },
    closeModalEvt() {
      this.show = false
    }
  },
  mounted() {
    this.$eventBus.$on('close-modal', this.closeModalEvt)
    this.el = this.$refs.wrapper
    this.content = this.$refs.content
    this.content.style.transition = 'transform var(--motion-sheet) var(--ease-night-out)'
    this.el.remove()
    if (this.show) this.setShow()
  },
  beforeDestroy() {
    this.$eventBus.$off('close-modal', this.closeModalEvt)
    // Leaving the page with the modal up would otherwise strand it on the body
    // and leave the app believing something is still open.
    if (this.show) this.setHide()
  }
}
</script>

<style>
.ns-bottom-sheet {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 560px;
  max-height: 82vh;
  border-radius: 28px 28px 0 0;
  background-color: rgb(var(--md-surface-container-high));
  outline: none;
}
.ns-sheet-scroll {
  position: relative;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
}
[data-motion='reduced'] .ns-bottom-sheet {
  transition: none !important;
}
</style>
