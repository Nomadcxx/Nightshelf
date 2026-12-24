<template>
  <section class="overflow-hidden rounded-3xl bg-surface-container">
    <button type="button" class="ns-row ns-press !min-h-16 font-bold" :aria-expanded="open ? 'true' : 'false'" @click="open = !open">
      <span class="flex-1">{{ title }}<span v-if="count" class="ml-2 font-semibold text-on-surface-variant">{{ count }}</span></span>
      <ui-icon name="keyboard_arrow_down" :class="{ 'rotate-180': open }" />
    </button>
    <!-- Built only when opened: a book can have hundreds of chapters. -->
    <div v-if="open" class="pb-2"><slot /></div>
  </section>
</template>

<script>
export default {
  props: {
    title: String,
    count: Number
  },
  data() {
    return { open: false }
  }
}
</script>
