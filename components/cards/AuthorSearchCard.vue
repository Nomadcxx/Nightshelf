<template>
  <nuxt-link :to="`/bookshelf/library?filter=authors.${$encode(author.id)}`" class="flex items-center gap-4 min-h-[72px] py-2 rounded-2xl"><span class="w-14 h-14 flex-none rounded-full overflow-hidden bg-surface-container-high"><covers-author-image :author="author" rounded="full" class="pointer-events-none" /></span><p class="font-bold min-w-0 truncate">{{ name }}</p></nuxt-link>
</template>

<script>
export default {
  props: {
    author: {
      type: Object,
      default: () => {}
    }
  },
  data() {
    return {}
  },
  computed: {
    name() {
      return this.author.name
    }
  },
  methods: {},
  mounted() {}
}
</script>

