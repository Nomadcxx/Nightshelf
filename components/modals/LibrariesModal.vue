<template>
  <modals-modal v-model="show" sheet :title="$strings.HeaderLibraries" :processing="processing">
    <button v-for="library in libraries" :key="library.id" type="button" class="ns-row ns-press" :class="{ 'is-selected': currentLibraryId === library.id }" @click="clickedOption(library)">
      <ui-library-icon :icon="library.icon" />
      <span class="flex-1 min-w-0 truncate">{{ library.name }}</span>
      <ui-icon v-if="currentLibraryId === library.id" name="check" />
    </button>
  </modals-modal>
</template>

<script>
export default {
  data() {
    return {
      processing: false
    }
  },
  computed: {
    show: {
      get() {
        return this.$store.state.libraries.showModal
      },
      set(val) {
        this.$store.commit('libraries/setShowModal', val)
      }
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    libraries() {
      return this.$store.state.libraries.libraries
    }
  },
  methods: {
    async clickedOption(lib) {
      await this.$hapticsSelectionChange()
      this.show = false
      if (lib.id === this.currentLibraryId) return
      await this.$store.dispatch('libraries/fetch', lib.id)
      this.$eventBus.$emit('library-changed', lib.id)
      this.$localStore.setLastLibraryId(lib.id)
    }
  }
}
</script>
