<template>
  <div :id="`playlist-row-${playlist.id}`" class="ns-row" :class="{ 'is-selected': inPlaylist }">
    <button type="button" class="flex flex-1 min-w-0 items-center gap-4 text-left ns-press" @click.stop="clickCover">
      <covers-group-cover :name="playlist.name" :book-items="items.map((item) => item.libraryItem).filter(Boolean)" :width="64" :height="56" class="flex-none rounded-2xl" />
      <span class="min-w-0"><span class="block truncate font-bold">{{ playlist.name }}</span><span class="block text-sm">{{ items.length === 1 ? $strings.LabelOneItem : $getString('LabelItemsCount', [items.length]) }}</span></span>
    </button>
    <ui-btn small :aria-label="`${inPlaylist ? $strings.ButtonRemove : $strings.ButtonAdd}: ${playlist.name}`" @click.stop="click">{{ inPlaylist ? $strings.ButtonRemove : $strings.ButtonAdd }}</ui-btn>
  </div>
</template>

<script>
export default {
  props: {
    playlist: {
      type: Object,
      default: () => {}
    },
    inPlaylist: Boolean
  },
  data() {
    return {}
  },
  computed: {
    items() {
      return this.playlist.items || []
    }
  },
  methods: {
    click() {
      this.$emit('click', this.playlist)
    },
    clickCover() {
      this.$emit('close')
      this.$router.push(`/playlist/${this.playlist.id}`)
    }
  },
  mounted() {}
}
</script>