<template>
  <modals-modal v-model="show" sheet :title="showPlaylistNameInput ? $strings.HeaderNewPlaylist : $strings.LabelAddToPlaylist" :processing="processing">
    <form v-if="showPlaylistNameInput" class="px-6 pt-2" @submit.prevent="submitCreatePlaylist">
      <ui-text-input-with-label v-model="newPlaylistName" :label="$strings.LabelName" />
      <div class="flex justify-end gap-2 mt-4">
        <ui-btn color="text" @click="showPlaylistNameInput = false">{{ $strings.ButtonCancel }}</ui-btn>
        <ui-btn color="filled" type="submit" :loading="processing" :disabled="!newPlaylistName">{{ $strings.ButtonCreate }}</ui-btn>
      </div>
    </form>
    <template v-else>
      <modals-playlists-playlist-row v-for="playlist in sortedPlaylists" :key="playlist.id" :in-playlist="playlist.isItemIncluded" :playlist="playlist" @click="clickPlaylist" @close="show = false" />
      <p v-if="!playlists.length" class="px-6 py-4 text-on-surface-variant">{{ loading ? $strings.MessageLoading : $strings.MessageNoUserPlaylists }}</p>
      <div class="px-6 pt-3"><ui-btn class="w-full" :loading="processing" @click="createPlaylist"><ui-icon name="add" :size="24" />{{ $strings.ButtonCreateNewPlaylist }}</ui-btn></div>
    </template>
  </modals-modal>
</template>

<script>
export default {
  props: {
    libraryItemId: String
  },
  data() {
    return {
      showPlaylistNameInput: false,
      newPlaylistName: '',
      playlists: [],
      processing: false,
      loading: false
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.setListeners()
        this.showPlaylistNameInput = false
        this.newPlaylistName = ''
        this.loadPlaylists()
      } else {
        this.unsetListeners()
      }
    }
  },
  computed: {
    show: {
      get() {
        return this.$store.state.globals.showPlaylistsAddCreateModal
      },
      set(val) {
        this.$store.commit('globals/setShowPlaylistsAddCreateModal', val)
      }
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    selectedPlaylistItems() {
      return this.$store.state.globals.selectedPlaylistItems || []
    },
    sortedPlaylists() {
      return this.playlists
        .map((playlist) => {
          const includesItem = !this.selectedPlaylistItems.some((item) => !this.checkIsItemInPlaylist(playlist, item))

          return {
            isItemIncluded: includesItem,
            ...playlist
          }
        })
        .sort((a, b) => (a.isItemIncluded ? -1 : 1))
    }
  },
  methods: {
    checkIsItemInPlaylist(playlist, item) {
      if (item.episode) {
        return playlist.items.some((i) => i.libraryItemId === item.libraryItem.id && i.episodeId === item.episode.id)
      }
      return playlist.items.some((i) => i.libraryItemId === item.libraryItem.id)
    },
    loadPlaylists() {
      this.loading = true
      this.$nativeHttp
        .get(`/api/libraries/${this.currentLibraryId}/playlists`)
        .then((data) => {
          this.playlists = data.results || []
        })
        .catch((error) => {
          console.error('Failed', error)
          this.$toast.error('Failed to load playlists')
        })
        .finally(() => {
          this.loading = false
        })
    },
    async clickPlaylist(playlist) {
      await this.$hapticsSelectionChange()
      if (playlist.isItemIncluded) {
        this.removeFromPlaylist(playlist)
      } else {
        this.addToPlaylist(playlist)
      }
    },
    removeFromPlaylist(playlist) {
      if (!this.selectedPlaylistItems.length) return
      this.processing = true

      const itemObjects = this.selectedPlaylistItems.map((pi) => ({ libraryItemId: pi.libraryItem.id, episodeId: pi.episode ? pi.episode.id : null }))
      this.$nativeHttp
        .post(`/api/playlists/${playlist.id}/batch/remove`, { items: itemObjects })
        .then((updatedPlaylist) => {
          console.log(`Items removed from playlist`, updatedPlaylist)
        })
        .catch((error) => {
          console.error('Failed to remove items from playlist', error)
          this.$toast.error('Failed to remove playlist item(s)')
        })
        .finally(() => {
          this.processing = false
        })
    },
    addToPlaylist(playlist) {
      if (!this.selectedPlaylistItems.length) return
      this.processing = true

      const itemObjects = this.selectedPlaylistItems.map((pi) => ({ libraryItemId: pi.libraryItem.id, episodeId: pi.episode ? pi.episode.id : null }))
      this.$nativeHttp
        .post(`/api/playlists/${playlist.id}/batch/add`, { items: itemObjects })
        .then((updatedPlaylist) => {
          console.log(`Items added to playlist`, updatedPlaylist)
        })
        .catch((error) => {
          console.error('Failed to add items to playlist', error)
          this.$toast.error('Failed to add items to playlist')
        })
        .finally(() => {
          this.processing = false
        })
    },
    createPlaylist() {
      this.newPlaylistName = ''
      this.showPlaylistNameInput = true
    },
    async submitCreatePlaylist() {
      await this.$hapticsImpact()
      if (!this.newPlaylistName || !this.selectedPlaylistItems.length) {
        return
      }
      this.processing = true

      const itemObjects = this.selectedPlaylistItems.map((pi) => ({ libraryItemId: pi.libraryItem.id, episodeId: pi.episode ? pi.episode.id : null }))
      const newPlaylist = {
        items: itemObjects,
        libraryId: this.currentLibraryId,
        name: this.newPlaylistName
      }

      this.$nativeHttp
        .post('/api/playlists', newPlaylist)
        .then((data) => {
          console.log('New playlist created', data)
          this.newPlaylistName = ''
          this.showPlaylistNameInput = false
        })
        .catch((error) => {
          console.error('Failed to create playlist', error)
          this.$toast.error(this.$strings.ToastPlaylistCreateFailed)
        })
        .finally(() => {
          this.processing = false
        })
    },
    playlistAdded(playlist) {
      if (!this.playlists.some((p) => p.id === playlist.id)) {
        this.playlists.push(playlist)
      }
    },
    playlistUpdated(playlist) {
      const index = this.playlists.findIndex((p) => p.id === playlist.id)
      if (index >= 0) {
        this.playlists.splice(index, 1, playlist)
      } else {
        this.playlists.push(playlist)
      }
    },
    playlistRemoved(playlist) {
      this.playlists = this.playlists.filter((p) => p.id !== playlist.id)
    },
    setListeners() {
      this.$socket.$on('playlist_added', this.playlistAdded)
      this.$socket.$on('playlist_updated', this.playlistUpdated)
      this.$socket.$on('playlist_removed', this.playlistRemoved)
    },
    unsetListeners() {
      this.$socket.$off('playlist_added', this.playlistAdded)
      this.$socket.$off('playlist_updated', this.playlistUpdated)
      this.$socket.$off('playlist_removed', this.playlistRemoved)
    }
  },
  mounted() {}
}
</script>
