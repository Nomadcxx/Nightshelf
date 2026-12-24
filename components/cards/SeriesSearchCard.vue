<template>
  <div class="flex items-center gap-4 min-h-[72px] py-2 rounded-2xl"><covers-group-cover :name="name" :book-items="bookItems" :width="88" :height="56" class="flex-none rounded-2xl" /><div class="min-w-0"><p class="font-bold truncate">{{ name }}</p><p class="text-on-surface-variant">{{ bookItems.length === 1 ? $strings.LabelOneBook : $getString('LabelBooksCount', [bookItems.length]) }}</p></div></div>
</template>

<script>
export default {
  props: {
    series: {
      type: Object,
      default: () => {}
    },
    bookItems: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {}
  },
  computed: {
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    name() {
      return this.series.name
    }
  },
  methods: {},
  mounted() {}
}
</script>

