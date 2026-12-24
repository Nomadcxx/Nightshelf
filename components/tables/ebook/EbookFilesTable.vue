<template>
  <div>
    <ui-disclosure :title="$strings.HeaderEbookFiles" :count="ebookFiles.length">
      <tables-ebook-files-table-row v-for="file in ebookFiles" :key="file.path" :library-item-id="libraryItemId" :file="file" @read="readEbook" @more="showMore" />
    </ui-disclosure>
    <modals-dialog v-model="showMoreMenu" :title="$strings.HeaderEbookFiles" :items="moreMenuItems" @action="moreMenuAction" />
  </div>
</template>

<script>
export default {
  props: {
    libraryItem: {
      type: Object,
      default: () => {}
    }
  },
  data() {
    return {
      processing: false,
      showMoreMenu: false,
      moreMenuItems: [],
      selectedFile: null
    }
  },
  computed: {
    libraryItemId() {
      return this.libraryItem.id
    },
    ebookFiles() {
      return (this.libraryItem.libraryFiles || []).filter((lf) => lf.fileType === 'ebook')
    },
    userCanUpdate() {
      return this.$store.getters['user/getUserCanUpdate']
    },
    libraryIsAudiobooksOnly() {
      return this.$store.getters['libraries/getLibraryIsAudiobooksOnly']
    }
  },
  methods: {
    moreMenuAction(action) {
      this.showMoreMenu = false
      if (action === 'updateStatus') {
        this.updateEbookStatus()
      }
    },
    showMore({ file, items }) {
      this.showMoreMenu = true
      this.selectedFile = file
      this.moreMenuItems = items
    },
    readEbook(fileIno) {
      this.$store.commit('showReader', { libraryItem: this.libraryItem, keepProgress: false, fileId: fileIno })
    },
    updateEbookStatus() {
      this.processing = true
      this.$nativeHttp
        .patch(`/api/items/${this.libraryItemId}/ebook/${this.selectedFile.ino}/status`)
        .then(() => {
          this.$toast.success('Ebook updated')
        })
        .catch((error) => {
          console.error('Failed to update ebook', error)
          this.$toast.error('Failed to update ebook')
        })
        .finally(() => {
          this.processing = false
        })
    }
  },
  mounted() {}
}
</script>
