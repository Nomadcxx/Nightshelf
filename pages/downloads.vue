<template>
  <div class="w-full h-full overflow-y-auto px-3 pb-6">
    <h1 class="ns-title text-[2rem] px-3 pt-6">{{ $strings.HeaderDownloads }}</h1>
    <p v-if="localLibraryItems.length" class="px-3 pt-1 pb-4 text-on-surface-variant">{{ localLibraryItems.length === 1 ? $strings.LabelOneItem : $getString('LabelItemsCount', [localLibraryItems.length]) }} · {{ $bytesPretty(localLibraryItems.reduce((sum, item) => sum + item.size, 0)) }}</p>

    <nuxt-link v-if="downloading.length" to="/downloading" class="ns-row ns-press rounded-3xl bg-secondary-container text-on-secondary-container mb-3"><widgets-spinner-icon /><span class="flex-1 font-bold">{{ $getString('MessageDownloading', [downloading.length === 1 ? $strings.LabelOneItem : $getString('LabelItemsCount', [downloading.length])]) }}</span><ui-icon name="chevron_right" /></nuxt-link>
    <ui-state-message v-if="!localLibraryItems.length" state="empty" title-key="MessageNoDownloads" body-key="MessageNoDownloadsHint" />

    <div class="grid grid-cols-1 gap-2">
      <cards-item-row v-for="item in localLibraryItems" :key="item.id" :entity="item">
        <ui-icon-btn icon="more_vert" borderless class="-mr-2 -ml-1" :aria-label="$strings.ButtonMoreOptions" @click="$router.push(`/localMedia/item/${item.id}`)" />
      </cards-item-row>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      localLibraryItems: []
    }
  },
  computed: {
    downloading() {
      return this.$store.state.globals.itemDownloads
    }
  },
  methods: {
    getSize(item) {
      if (!item || !item.localFiles) return 0
      let size = 0
      for (let i = 0; i < item.localFiles.length; i++) {
        size += item.localFiles[i].size
      }
      return size
    },
    newLocalLibraryItem(item) {
      if (!item) return
      const itemIndex = this.localLibraryItems.findIndex((li) => li.id === item.id)
      const newItemObj = {
        ...item,
        size: this.getSize(item)
      }
      if (itemIndex >= 0) {
        this.localLibraryItems.splice(itemIndex, 1, newItemObj)
      } else {
        this.localLibraryItems.push(newItemObj)
      }
    },
    localLibraryItemRemoved(id) {
      this.localLibraryItems = this.localLibraryItems.filter((item) => item.id !== id)
    },
    async init() {
      var items = (await this.$db.getLocalLibraryItems()) || []
      this.localLibraryItems = items.map((lmi) => {
        return {
          ...lmi,
          size: this.getSize(lmi)
        }
      })
    }
  },
  mounted() {
    this.$eventBus.$on('new-local-library-item', this.newLocalLibraryItem)
    this.$eventBus.$on('local-library-item-removed', this.localLibraryItemRemoved)
    this.init()
  },
  beforeDestroy() {
    this.$eventBus.$off('new-local-library-item', this.newLocalLibraryItem)
    this.$eventBus.$off('local-library-item-removed', this.localLibraryItemRemoved)
  }
}
</script>

