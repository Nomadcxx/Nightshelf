<template>
  <article v-if="episode" class="relative rounded-3xl bg-surface-container p-4" @click="goToEpisodePage">
    <div class="flex items-center gap-3 mb-3">
      <covers-preview-cover :src="$store.getters['globals/getLibraryItemCoverSrcById'](libraryItemId)" :width="48" :book-cover-aspect-ratio="bookCoverAspectRatio" :show-resolution="false" />
      <div class="min-w-0" @click.stop>
        <nuxt-link :to="`/item/${libraryItemId}`" class="font-semibold underline underline-offset-4">{{ podcast.metadata.title }}</nuxt-link><widgets-explicit-indicator v-if="podcast.metadata.explicit" />
        <p v-if="publishedAt" class="text-sm text-on-surface-variant">{{ $dateDistanceFromNow(publishedAt) }}</p>
      </div>
    </div>
    <h3 class="font-bold text-lg leading-snug">{{ title }}</h3>
    <p class="mt-1 text-on-surface-variant line-clamp-2">{{ subtitle }}</p>
    <p v-if="episodeNumber || season || episodeType" class="mt-1 text-sm text-on-surface-variant">{{ [season && `${$strings.LabelSeason} ${season}`, episodeNumber && `${$strings.LabelEpisode} ${episodeNumber}`, episodeType].filter(Boolean).join(' · ') }}</p>
    <div class="flex items-center gap-1 mt-3">
      <ui-btn :color="streamIsPlaying ? 'filled' : ''" class="!px-4 mr-auto" :loading="playerIsStartingForThisMedia" :aria-label="`${streamIsPlaying ? $strings.ButtonPause : $strings.ButtonPlay}: ${title}`" @click.stop="playClick">
        <ui-icon :name="streamIsPlaying ? 'pause' : 'play_arrow'" fill :size="26" />
        <ui-wave v-if="!userIsFinished && itemProgressPercent > 0" :progress="itemProgressPercent" :width="56" />{{ timeRemaining }}
      </ui-btn>
      <ui-read-icon-btn :disabled="isProcessingReadUpdate" :is-read="userIsFinished" borderless @click="toggleFinished" />
      <ui-icon-btn v-if="!isLocal" icon="playlist_add" borderless :aria-label="$strings.LabelAddToPlaylist" @click="addToPlaylist" />
      <ui-icon-btn v-if="userCanDownload && !isLocal && !localEpisode" :icon="downloadItem || pendingDownload ? 'downloading' : 'download'" borderless :disabled="!!downloadItem || pendingDownload" :aria-label="$strings.LabelDownload" @click="downloadClick" />
      <ui-icon v-else-if="isLocal || localEpisode" name="download_done" :size="24" class="mx-3 text-primary" />
    </div>
    <div v-if="processing" class="absolute inset-0 rounded-3xl bg-black/50 flex items-center justify-center"><widgets-loading-spinner /></div>
  </article>
</template>

<script>
import { htmlToText } from '@/utils/sanitizeHtml'
import { AbsFileSystem, AbsDownloader } from '@/plugins/capacitor'
import CellularPermissionHelpers from '@/mixins/cellularPermissionHelpers'

export default {
  props: {
    libraryItemId: String,
    episode: {
      type: Object,
      default: () => {}
    },
    localLibraryItemId: String,
    localEpisode: {
      type: Object,
      default: () => {}
    },
    isLocal: Boolean
  },
  data() {
    return {
      isProcessingReadUpdate: false,
      pendingDownload: false,
      processing: false
    }
  },
  mixins: [CellularPermissionHelpers],
  computed: {
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    isIos() {
      return this.$platform === 'ios'
    },
    mediaType() {
      return 'podcast'
    },
    userCanDownload() {
      return this.$store.getters['user/getUserCanDownload']
    },
    audioFile() {
      return this.episode.audioFile
    },
    title() {
      return this.episode.title || ''
    },
    subtitle() {
      return htmlToText(this.episode.subtitle || this.episode.description)
    },
    episodeNumber() {
      return this.episode.episode
    },
    season() {
      return this.episode.season
    },
    episodeType() {
      if (this.episode.episodeType === 'full') return null // only show Trailer/Bonus
      return this.episode.episodeType
    },
    duration() {
      return this.$secondsToTimestamp(this.episode.duration)
    },
    isStreaming() {
      return this.$store.getters['getIsMediaStreaming'](this.libraryItemId, this.episode.id)
    },
    streamIsPlaying() {
      return this.$store.state.playerIsPlaying && this.isStreaming
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.$store.state.playerIsStartingPlayback
    },
    playerIsStartingForThisMedia() {
      if (!this.episode?.id) return false
      const mediaId = this.$store.state.playerStartingPlaybackMediaId
      return mediaId === this.episode.id
    },
    itemProgress() {
      if (this.isLocal) return this.$store.getters['globals/getLocalMediaProgressById'](this.libraryItemId, this.episode.id)
      return this.$store.getters['user/getUserMediaProgress'](this.libraryItemId, this.episode.id)
    },
    localMediaProgress() {
      if (this.isLocal) return this.$store.getters['globals/getLocalMediaProgressById'](this.libraryItemId, this.episode.id)
      else if (this.localLibraryItemId && this.localEpisode) {
        return this.$store.getters['globals/getLocalMediaProgressById'](this.localLibraryItemId, this.localEpisode.id)
      } else {
        return null
      }
    },
    itemProgressPercent() {
      return this.itemProgress?.progress || 0
    },
    userIsFinished() {
      return !!this.itemProgress?.isFinished
    },
    timeRemaining() {
      if (this.streamIsPlaying) return 'Playing'
      if (!this.itemProgressPercent) return this.$elapsedPretty(this.episode.duration)
      if (this.userIsFinished) return 'Finished'
      var remaining = Math.floor(this.itemProgress.duration - this.itemProgress.currentTime)
      return `${this.$elapsedPretty(remaining)} left`
    },
    publishedAt() {
      return this.episode.publishedAt
    },
    downloadItem() {
      return this.$store.getters['globals/getDownloadItem'](this.libraryItemId, this.episode.id)
    },
    localEpisodeId() {
      return this.localEpisode?.id || null
    },
    podcast() {
      return this.episode.podcast || {}
    }
  },
  methods: {
    goToEpisodePage() {
      this.$router.push(`/item/${this.libraryItemId}/${this.episode.id}`)
    },
    addToPlaylist() {
      this.$emit('addToPlaylist', this.episode)
    },
    async selectFolder() {
      var folderObj = await AbsFileSystem.selectFolder({ mediaType: this.mediaType })
      if (folderObj.error) {
        return this.$toast.error(`Error: ${folderObj.error || 'Unknown Error'}`)
      }
      return folderObj
    },
    async downloadClick() {
      if (this.downloadItem || this.pendingDownload) return

      const hasPermission = await this.checkCellularPermission('download')
      if (!hasPermission) return

      this.pendingDownload = true
      await this.$hapticsImpact()
      if (this.isIos) {
        // no local folders on iOS
        await this.startDownload()
      } else {
        await this.download()
      }

      setTimeout(() => {
        this.pendingDownload = false
      }, 1000)
    },
    async download(selectedLocalFolder = null) {
      let localFolder = selectedLocalFolder
      if (!localFolder) {
        const localFolders = (await this.$db.getLocalFolders()) || []
        console.log('Local folders loaded', localFolders.length)
        const foldersWithMediaType = localFolders.filter((lf) => {
          console.log('Checking local folder', lf.mediaType)
          return lf.mediaType == this.mediaType
        })
        console.log('Folders with media type', this.mediaType, foldersWithMediaType.length)
        const internalStorageFolder = foldersWithMediaType.find((f) => f.id === `internal-${this.mediaType}`)
        if (!foldersWithMediaType.length) {
          localFolder = {
            id: `internal-${this.mediaType}`,
            name: 'Internal App Storage',
            mediaType: this.mediaType
          }
        } else if (foldersWithMediaType.length === 1 && internalStorageFolder) {
          localFolder = internalStorageFolder
        } else {
          this.$store.commit('globals/showSelectLocalFolderModal', {
            mediaType: this.mediaType,
            callback: (folder) => {
              this.download(folder)
            }
          })
          return
        }
      }

      console.log('Local folder', JSON.stringify(localFolder))

      return this.startDownload(localFolder)
    },
    async startDownload(localFolder) {
      var payload = {
        libraryItemId: this.libraryItemId,
        episodeId: this.episode.id
      }
      if (localFolder) {
        payload.localFolderId = localFolder.id
      }
      var downloadRes = await AbsDownloader.downloadLibraryItem(payload)
      if (downloadRes && downloadRes.error) {
        var errorMsg = downloadRes.error || 'Unknown error'
        console.error('Download error', errorMsg)
        this.$toast.error(errorMsg)
      } else {
        console.log('Download completed', JSON.stringify(downloadRes))
      }
    },
    async playClick() {
      if (this.playerIsStartingPlayback) return

      await this.$hapticsImpact()
      if (this.streamIsPlaying) {
        this.$eventBus.$emit('pause-item')
      } else {
        this.$store.commit('setPlayerIsStartingPlayback', this.episode.id)

        if (this.localEpisode && this.localLibraryItemId) {
          console.log('Play local episode', this.localEpisode.id, this.localLibraryItemId)
          this.$eventBus.$emit('play-item', {
            libraryItemId: this.localLibraryItemId,
            episodeId: this.localEpisode.id,
            serverLibraryItemId: this.libraryItemId,
            serverEpisodeId: this.episode.id
          })
        } else {
          this.$eventBus.$emit('play-item', {
            libraryItemId: this.libraryItemId,
            episodeId: this.episode.id
          })
        }
      }
    },
    async toggleFinished() {
      await this.$hapticsImpact()

      this.isProcessingReadUpdate = true
      if (this.isLocal || this.localEpisode) {
        const isFinished = !this.userIsFinished
        const localLibraryItemId = this.isLocal ? this.libraryItemId : this.localLibraryItemId
        const localEpisodeId = this.isLocal ? this.episode.id : this.localEpisode.id
        const payload = await this.$db.updateLocalMediaProgressFinished({
          localLibraryItemId,
          localEpisodeId,
          isFinished
        })
        console.log('toggleFinished payload', JSON.stringify(payload))
        if (payload?.error) {
          this.$toast.error(payload?.error || 'Unknown error')
        } else {
          const localMediaProgress = payload.localMediaProgress
          console.log('toggleFinished localMediaProgress', JSON.stringify(localMediaProgress))
          if (localMediaProgress) {
            this.$store.commit('globals/updateLocalMediaProgress', localMediaProgress)
          }
        }
        this.isProcessingReadUpdate = false
      } else {
        const updatePayload = {
          isFinished: !this.userIsFinished
        }
        this.$nativeHttp
          .patch(`/api/me/progress/${this.libraryItemId}/${this.episode.id}`, updatePayload)
          .catch((error) => {
            console.error('Failed', error)
            this.$toast.error(`Failed to mark as ${updatePayload.isFinished ? 'Finished' : 'Not Finished'}`)
          })
          .finally(() => {
            this.isProcessingReadUpdate = false
          })
      }
    }
  }
}
</script>
