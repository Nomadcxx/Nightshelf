<template>
  <div class="w-full h-full overflow-y-auto px-3 pb-6">
    <ui-state-message v-if="!downloadItemParts.length" state="empty" title-key="MessageNoDownloads" />
    <div v-else class="ns-group">
      <div v-for="part in downloadItemParts" :key="part.id" class="ns-row">
        <span class="flex-1 min-w-0 break-words">{{ part.filename }}</span>
        <ui-icon v-if="part.completed" name="check_circle" class="text-primary" />
        <span v-else class="font-bold tabular-nums">{{ Math.round(part.progress) }}%</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {}
  },
  computed: {
    downloadItems() {
      return this.$store.state.globals.itemDownloads
    },
    downloadItemParts() {
      let parts = []
      this.downloadItems.forEach((di) => parts.push(...di.downloadItemParts))
      return parts
    }
  },
  mounted() {},
  beforeDestroy() {}
}
</script>

