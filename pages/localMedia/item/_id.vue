<template>
  <div class="w-full h-full flex flex-col">
    <div v-if="localLibraryItem" class="flex-1 min-h-0 overflow-y-auto px-3 pt-2 pb-6">
      <div class="flex items-start pl-3">
        <div class="flex-1 min-w-0">
          <h1 class="ns-title text-3xl">{{ mediaMetadata.title }}</h1>
          <p class="mt-2 text-on-surface-variant"><template v-if="!isIos">{{ $strings.LabelFolder }}: {{ folderName }} · </template>{{ $bytesPretty(totalLibraryItemSize) }}</p>
          <p class="text-on-surface-variant break-all">{{ libraryItemId ? $getString('LabelLinkedToServer', [liServerAddress]) : $strings.LabelNotLinkedToServer }}</p>
        </div>
        <ui-icon-btn icon="more_vert" borderless :aria-label="$strings.ButtonMoreOptions" @click="showItemDialog" />
      </div>
      <ui-btn v-if="audioTracks.length && !isPodcast" color="filled" class="w-full mt-4" @click="play"><ui-icon name="play_arrow" fill :size="28" />{{ $strings.ButtonPlay }}</ui-btn>

      <template v-if="!isPodcast && audioTracksCopy.length">
        <div class="flex items-baseline justify-between gap-3 px-3 pt-5 pb-2"><h2 class="ns-section-title">{{ $strings.HeaderAudioTracks }}</h2><p class="text-on-surface-variant">{{ $bytesPretty(totalAudioSize) }}</p></div>
        <draggable v-model="audioTracksCopy" v-bind="dragOptions" handle=".drag-handle" draggable=".item" tag="div" :disabled="isIos" @start="drag = true" @end="drag = false" @update="draggableUpdate">
          <transition-group tag="div" class="ns-group" type="transition" :name="!drag ? 'dragtrack' : null">
            <div v-for="track in audioTracksCopy" :key="track.localFileId" class="ns-row item">
              <span v-if="!isIos" class="drag-handle touch-none w-12 h-12 -ml-3 flex-none grid place-items-center"><ui-icon name="menu" :size="24" /></span>
              <span class="flex-1 min-w-0"><span class="block break-words font-semibold">{{ `${track.index}. ${track.title}` }}</span><span class="block text-sm text-on-surface-variant">{{ $elapsedPretty(track.duration) }} · {{ track.mimeType }}</span></span><ui-icon-btn v-if="!isIos" icon="more_vert" borderless class="-mr-3" :aria-label="$strings.ButtonMoreOptions" @click="showTrackDialog(track)" />
            </div>
          </transition-group>
        </draggable>
      </template>
      <template v-if="isPodcast">
        <div class="flex items-baseline justify-between gap-3 px-3 pt-5 pb-2"><h2 class="ns-section-title">{{ $strings.HeaderEpisodes }}</h2><p class="text-on-surface-variant">{{ $bytesPretty(totalEpisodesSize) }}</p></div>
        <div class="ns-group"><div v-for="episode in episodes" :key="episode.id" class="ns-row"><span class="flex-1 min-w-0"><span class="block break-words font-semibold">{{ episode.title }}</span><span class="block text-sm text-on-surface-variant">{{ $elapsedPretty(episode.audioTrack.duration) }} · {{ episode.audioTrack.mimeType }}</span></span><ui-icon-btn v-if="!isIos" icon="more_vert" borderless class="-mr-3" :aria-label="$strings.ButtonMoreOptions" @click="showTrackDialog(episode)" /></div></div>
      </template>
      <template v-if="localFileForEbook">
        <div class="flex items-baseline justify-between gap-3 px-3 pt-5 pb-2"><h2 class="ns-section-title">{{ $strings.HeaderEbookFiles }}</h2><p class="text-on-surface-variant">{{ $bytesPretty(localFileForEbook.size) }}</p></div>
        <div class="ns-group"><div class="ns-row"><span class="flex-1 min-w-0"><span class="block break-words font-semibold">{{ localFileForEbook.filename }}</span><span class="block text-sm text-on-surface-variant">{{ ebookFile.ebookFormat }}</span></span></div></div>
      </template>
      <template v-if="otherFiles.length">
        <div class="flex items-baseline justify-between gap-3 px-3 pt-5 pb-2"><h2 class="ns-section-title">{{ $strings.HeaderOtherFiles }}</h2><p class="text-on-surface-variant">{{ $bytesPretty(totalOtherFilesSize) }}</p></div>
        <div class="ns-group"><div v-for="file in otherFiles" :key="file.id" class="ns-row">
          <img v-if="(file.mimeType || '').startsWith('image')" :src="getCapImageSrc(file.contentUrl)" alt="" class="w-12 h-12 rounded-xl object-cover flex-none" /><ui-icon v-else name="music_note" />
          <span class="flex-1 min-w-0"><span class="block break-words font-semibold">{{ file.filename }}</span><span class="block text-sm text-on-surface-variant">{{ $bytesPretty(file.size) }} · {{ file.mimeType }}</span></span>
        </div></div>
      </template>
    </div>
    <p v-else class="px-6 py-8 text-lg">{{ failed ? $strings.MessageLocalItemNotFound : $strings.MessageLoading }}</p>
    <div v-if="orderChanged" class="flex-none p-3"><ui-btn color="filled" class="w-full" @click="saveTrackOrder">{{ $strings.ButtonSaveOrder }}</ui-btn></div>
    <modals-dialog v-model="showDialog" :title="mediaMetadata.title" :items="dialogItems" @action="dialogAction" />
  </div>
</template>

<script>
import draggable from 'vuedraggable'

import { Capacitor } from '@capacitor/core'
import { Dialog } from '@capacitor/dialog'
import { AbsFileSystem } from '@/plugins/capacitor'

export default {
  components: {
    draggable
  },
  asyncData({ params }) {
    return {
      localLibraryItemId: params.id
    }
  },
  data() {
    return {
      drag: false,
      dragOptions: {
        animation: 200,
        group: 'description',
        delay: 40,
        delayOnTouchOnly: true
      },
      failed: false,
      localLibraryItem: null,
      audioTracksCopy: [],
      removingItem: false,
      folderId: null,
      folder: null,
      showDialog: false,
      selectedAudioTrack: null,
      selectedEpisode: null,
      orderChanged: false
    }
  },
  computed: {
    isPlayerOpen() {
      return this.$store.getters['getIsPlayerOpen']
    },
    isIos() {
      return this.$platform === 'ios'
    },
    basePath() {
      return this.localLibraryItem?.basePath
    },
    localFiles() {
      return this.localLibraryItem?.localFiles || []
    },
    otherFiles() {
      if (!this.localFiles.filter) {
        console.error('Invalid local files', this.localFiles)
        return []
      }
      return this.localFiles.filter((lf) => {
        if (this.localFileForEbook?.id === lf.id) return false
        return !this.audioTracks.find((at) => at.localFileId == lf.id)
      })
    },
    folderName() {
      return this.folder?.name
    },
    isInternalStorage() {
      return this.folderId?.startsWith('internal-')
    },
    mediaType() {
      return this.localLibraryItem?.mediaType
    },
    isPodcast() {
      return this.mediaType == 'podcast'
    },
    libraryItemId() {
      return this.localLibraryItem?.libraryItemId
    },
    liServerAddress() {
      return this.localLibraryItem?.serverAddress
    },
    media() {
      return this.localLibraryItem?.media
    },
    mediaMetadata() {
      return this.media?.metadata || {}
    },
    ebookFile() {
      return this.media?.ebookFile
    },
    localFileForEbook() {
      if (!this.ebookFile) return null
      return this.localFiles.find((lf) => lf.id == this.ebookFile.localFileId)
    },
    episodes() {
      return this.media.episodes || []
    },
    audioTracks() {
      if (!this.media) return []
      if (this.mediaType == 'book') {
        return this.media.tracks || []
      } else {
        return (this.media.episodes || []).map((ep) => ep.audioTrack)
      }
    },
    dialogItems() {
      if (this.selectedAudioTrack || this.selectedEpisode) {
        const items = [
          {
            text: this.$strings.ButtonDeleteLocalFile,
            value: 'track-delete',
            icon: 'delete'
          }
        ]
        if (this.isPodcast && this.selectedEpisode) {
          items.unshift({
            text: this.$strings.ButtonPlayEpisode,
            value: 'play-episode',
            icon: 'play_arrow'
          })
        }
        return items
      } else {
        return [
          {
            text: this.$strings.ButtonDeleteLocalItem,
            value: 'delete',
            icon: 'delete'
          }
        ]
      }
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.$store.state.playerIsStartingPlayback
    },
    totalAudioSize() {
      return this.audioTracks.reduce((acc, item) => (item.metadata ? acc + item.metadata.size : acc), 0)
    },
    totalEpisodesSize() {
      return this.episodes.reduce((acc, item) => acc + item.size, 0)
    },
    totalOtherFilesSize() {
      return this.otherFiles.reduce((acc, item) => acc + item.size, 0)
    },
    totalLibraryItemSize() {
      return this.localFiles.reduce((acc, item) => acc + item.size, 0)
    }
  },
  methods: {
    draggableUpdate() {
      for (let i = 0; i < this.audioTracksCopy.length; i++) {
        var trackCopy = this.audioTracksCopy[i]
        var track = this.audioTracks[i]
        if (track.localFileId !== trackCopy.localFileId) {
          this.orderChanged = true
          return
        }
      }
      this.orderChanged = false
    },
    async saveTrackOrder() {
      var copyOfCopy = this.audioTracksCopy.map((at) => ({ ...at }))
      const payload = {
        localLibraryItemId: this.localLibraryItemId,
        tracks: copyOfCopy
      }
      var response = await this.$db.updateLocalTrackOrder(payload)
      if (response) {
        this.$toast.success('Library item updated')
        console.log('updateLocal track order response', JSON.stringify(response))
        this.localLibraryItem = response
        this.audioTracksCopy = this.audioTracks.map((at) => ({ ...at }))
      } else {
        this.$toast.info(this.$strings.MessageNoUpdatesWereNecessary)
      }
      this.orderChanged = false
    },
    showItemDialog() {
      this.selectedAudioTrack = null
      this.selectedEpisode = null
      this.showDialog = true
    },
    showTrackDialog(track) {
      if (this.isPodcast) {
        this.selectedAudioTrack = null
        this.selectedEpisode = track
      } else {
        this.selectedEpisode = null
        this.selectedAudioTrack = track
      }
      this.showDialog = true
    },
    async play() {
      if (this.playerIsStartingPlayback) return
      await this.$hapticsImpact()
      this.$store.commit('setPlayerIsStartingPlayback', this.localLibraryItemId)
      this.$eventBus.$emit('play-item', { libraryItemId: this.localLibraryItemId })
    },
    getCapImageSrc(contentUrl) {
      return Capacitor.convertFileSrc(contentUrl)
    },
    async playEpisode() {
      if (!this.selectedEpisode) return
      if (this.playerIsStartingPlayback) return
      await this.$hapticsImpact()
      this.$store.commit('setPlayerIsStartingPlayback', this.selectedEpisode.serverEpisodeId)

      this.$eventBus.$emit('play-item', {
        libraryItemId: this.localLibraryItemId,
        episodeId: this.selectedEpisode.id,
        serverLibraryItemId: this.libraryItemId,
        serverEpisodeId: this.selectedEpisode.serverEpisodeId
      })
    },
    async dialogAction(action) {
      console.log('Dialog action', action)
      await this.$hapticsImpact()

      if (action == 'delete') {
        this.deleteItem()
      } else if (action == 'track-delete') {
        if (this.isPodcast) this.deleteEpisode()
        else this.deleteTrack()
      } else if (action == 'play-episode') {
        this.playEpisode()
      }
      this.showDialog = false
    },
    getLocalFileForTrack(localFileId) {
      return this.localFiles.find((lf) => lf.id == localFileId)
    },
    async deleteEpisode() {
      if (!this.selectedEpisode) return
      var localFile = this.getLocalFileForTrack(this.selectedEpisode.audioTrack.localFileId)
      if (!localFile) {
        this.$toast.error('Audio track does not have matching local file..')
        return
      }

      let confirmMessage = `Remove local audio file "${localFile.basePath}" from your device?`
      if (this.libraryItemId) {
        confirmMessage += ' The file on the server will be unaffected.'
      }
      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: confirmMessage
      })
      if (value) {
        var res = await AbsFileSystem.deleteTrackFromItem({ id: this.localLibraryItem.id, trackLocalFileId: localFile.id, trackContentUrl: this.selectedEpisode.audioTrack.contentUrl })
        if (res && res.id) {
          this.$toast.success('Deleted track successfully')
          this.localLibraryItem = res
        } else this.$toast.error('Failed to delete')
      }
    },
    async deleteTrack() {
      if (!this.selectedAudioTrack) {
        return
      }
      var localFile = this.getLocalFileForTrack(this.selectedAudioTrack.localFileId)
      if (!localFile) {
        this.$toast.error('Audio track does not have matching local file..')
        return
      }

      let confirmMessage = `Remove local audio file "${localFile.basePath}" from your device?`
      if (this.libraryItemId) {
        confirmMessage += ' The file on the server will be unaffected.'
      }
      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: confirmMessage
      })
      if (value) {
        var res = await AbsFileSystem.deleteTrackFromItem({ id: this.localLibraryItem.id, trackLocalFileId: this.selectedAudioTrack.localFileId, trackContentUrl: this.selectedAudioTrack.contentUrl })
        if (res && res.id) {
          this.$toast.success('Deleted track successfully')
          this.localLibraryItem = res
        } else this.$toast.error('Failed to delete')
      }
    },
    async deleteItem() {
      let confirmMessage = 'Remove local files of this item from your device?'
      if (this.libraryItemId) {
        confirmMessage += ' The files on the server and your progress will be unaffected.'
      }
      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: confirmMessage
      })
      if (value) {
        var res = await AbsFileSystem.deleteItem(this.localLibraryItem)
        if (res && res.success) {
          this.$toast.success('Deleted Successfully')
          this.$router.replace(this.isIos ? '/downloads' : `/localMedia/folders/${this.folderId}`)
        } else this.$toast.error('Failed to delete')
      }
    },
    async init() {
      this.localLibraryItem = await this.$db.getLocalLibraryItem(this.localLibraryItemId)

      if (!this.localLibraryItem) {
        console.error('Failed to get local library item', this.localLibraryItemId)
        this.failed = true
        return
      }

      this.audioTracksCopy = this.audioTracks.map((at) => ({ ...at }))

      this.folderId = this.localLibraryItem.folderId
      this.folder = await this.$db.getLocalFolder(this.folderId)
    }
  },
  mounted() {
    this.init()
  }
}
</script>

<style scoped>
.media-item-container {
  height: calc(100vh - 200px);
  max-height: calc(100vh - 200px);
}
.media-item-container.media-order-changed {
  height: calc(100vh - 280px);
  max-height: calc(100vh - 280px);
}
.playerOpen .media-item-container {
  height: calc(100vh - 300px);
  max-height: calc(100vh - 300px);
}
.playerOpen .media-item-container.media-order-changed {
  height: calc(100vh - 380px);
  max-height: calc(100vh - 380px);
}
.sortable-ghost {
  opacity: 0.5;
}
.dragtrack-enter-from,
.dragtrack-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

.dragtrack-leave-active {
  position: absolute;
}
</style>
