<template>
  <div v-if="!libraryItem" class="w-full h-full flex items-center justify-center"><ui-loading-indicator /></div>
  <div v-else class="ns-book" :style="deckVars">
    <div id="item-page" class="ns-book__scroll">
      <header class="ns-book__field" :style="fieldVars">
        <div class="flex justify-between px-2 h-16 items-center">
          <ui-icon-btn icon="arrow_back" borderless :aria-label="$strings.ButtonBack" @click="$router.back()" />
          <ui-icon-btn icon="more_vert" borderless :aria-label="$strings.ButtonMoreOptions" @click="showMoreMenu = true" />
        </div>
        <div class="px-6">
          <h1 class="ns-title ns-book__title">{{ title }}<widgets-explicit-indicator v-if="isExplicit" /><widgets-abridged-indicator v-if="isAbridged" /></h1>
          <p v-if="subtitle" class="mt-1 text-on-surface-variant">{{ subtitle }}</p>
          <div class="flex items-end gap-4 mt-4">
            <div class="flex-1 min-w-0 pb-2 grid gap-1 font-semibold">
              <p v-if="podcastAuthor" class="text-lg text-primary">{{ podcastAuthor }}</p>
              <p v-else-if="bookAuthors && bookAuthors.length" class="text-lg text-primary">
                <template v-for="(author, index) in bookAuthors"><nuxt-link :key="author.id" :to="`/bookshelf/library?filter=authors.${$encode(author.id)}`" class="inline-block py-3 -my-2">{{ author.name }}</nuxt-link><span v-if="index < bookAuthors.length - 1" :key="`${author.id}-comma`">, </span></template>
              </p>
              <p v-if="narrators && narrators.length" class="text-on-surface-variant">{{ $getString('LabelReadBy', [narrators.join(', ')]) }}</p>
              <nuxt-link v-for="entry in seriesList" :key="entry.id" :to="`/bookshelf/series/${entry.id}`" class="py-3 -my-2 text-on-surface-variant underline underline-offset-4">{{ entry.text }}</nuxt-link>
              <p v-if="facts" class="text-on-surface-variant">{{ facts }}</p>
            </div>
            <button type="button" class="ns-book__cover" :aria-label="$strings.LabelOpenCoverArt" :style="coverTransitionStyle" @click="showFullscreenCover = true">
              <img :src="coverSrc" alt="" :style="{ aspectRatio: 1 / bookCoverAspectRatio }" />
            </button>
          </div>
        </div>
        <ui-edge-wave class="mt-1" resting :value="isPodcast ? 0 : shownProgress" :max="1" :playing="playerIsPlaying" />
      </header>

      <main class="px-6 pb-6">
        <p v-if="progressText" class="pt-1 flex justify-between gap-4 font-bold"><span>{{ progressText }}</span><span v-if="chapterText">{{ chapterText }}</span></p>

        <p v-if="linkWarning" class="mt-4 flex gap-3 rounded-2xl p-4 bg-surface-container-high"><ui-icon name="warning" class="text-warning mt-1" :size="24" /><span class="min-w-0 break-words">{{ linkWarning }}</span></p>

        <div v-if="downloadItem" class="mt-4" role="status">
          <p class="font-semibold">{{ downloadItem.itemProgress == 1 ? $strings.MessageDownloadCompleteProcessing : `${Math.round(downloadItem.itemProgress * 100)}% · ${$getString('MessageDownloading', [title])}` }}</p>
        </div>

        <template v-if="description">
          <div ref="description" class="mt-4 text-lg leading-relaxed default-style less-spacing whitespace-pre-line" :class="{ 'line-clamp-5': !showFullDescription }" v-html="description" />
          <ui-btn v-if="descriptionClamped" color="text" class="-ml-4" :aria-expanded="showFullDescription ? 'true' : 'false'" @click="showFullDescription = !showFullDescription">{{ showFullDescription ? $strings.ButtonReadLess : $strings.ButtonReadMore }}</ui-btn>
        </template>

        <div v-if="genres.length || tags.length" class="flex flex-wrap gap-2 mt-5">
          <nuxt-link v-for="genre in genres" :key="`genre-${genre}`" :to="`/bookshelf/library?filter=genres.${$encode(genre)}`" class="ns-chip ns-press">{{ genre }}</nuxt-link>
          <nuxt-link v-for="tag in tags" :key="`tag-${tag}`" :to="`/bookshelf/library?filter=tags.${$encode(tag)}`" class="ns-chip ns-press"><ui-icon name="sell" :size="18" />{{ tag }}</nuxt-link>
        </div>
        <p v-if="podcastType" class="mt-5 text-on-surface-variant">{{ $strings.LabelType }}: {{ podcastType }}</p>

        <div class="grid gap-3 mt-6 -mx-3">
          <tables-podcast-episodes-table v-if="isPodcast" :library-item="libraryItem" :local-library-item-id="localLibraryItemId" :episodes="episodes" :local-episodes="localLibraryItemEpisodes" :is-local="isLocal" />
          <tables-chapters-table v-if="numChapters" :library-item="libraryItem" @playAtTimestamp="playAtTimestamp" />
          <tables-tracks-table v-if="numTracks" :tracks="tracks" :library-item-id="libraryItemId" />
          <tables-ebook-files-table v-if="ebookFiles.length" :library-item="libraryItem" />
        </div>
      </main>
    </div>

    <div class="ns-book__actions">
      <button v-if="showPlay" type="button" class="is-main ns-press" :disabled="playerIsStartingForThisMedia" @click="playClick">
        <widgets-spinner-icon v-if="playerIsStartingForThisMedia" />
        <ui-icon v-else :name="playerIsPlaying ? 'pause' : 'play_arrow'" fill :size="36" />{{ playLabel }}
      </button>
      <button v-if="showRead" type="button" class="ns-press" :class="{ 'is-main': !showPlay }" :aria-label="$strings.ButtonRead" @click="readBook"><ui-icon name="auto_stories" :size="30" /><template v-if="!showPlay">{{ $strings.ButtonRead }}</template></button>
      <button v-if="showDownload" type="button" class="ns-press" :disabled="!!downloadItem || startingDownload" :aria-label="$strings.LabelDownload" @click="downloadClick"><widgets-spinner-icon v-if="downloadItem || startingDownload" /><ui-icon v-else name="download" :size="30" /></button>
      <button v-if="isMissing" type="button" class="is-main is-error ns-press" @click="clickMissingButton"><ui-icon name="error" :size="28" />{{ $strings.LabelMissing }}</button>
    </div>

    <modals-item-more-menu-modal v-model="showMoreMenu" :library-item="libraryItem" :rss-feed="rssFeed" :processing.sync="processing" />
    <modals-select-local-folder-modal v-model="showSelectLocalFolder" :media-type="mediaType" @select="selectedLocalFolder" />
    <modals-fullscreen-cover v-model="showFullscreenCover" :library-item="libraryItem" />
    <div v-show="processing" class="fixed inset-0 flex items-center justify-center bg-black/60 z-50"><ui-loading-indicator /></div>
  </div>
</template>

<script>
import { Dialog } from '@capacitor/dialog'
import { AbsFileSystem, AbsDownloader } from '@/plugins/capacitor'
import { Capacitor } from '@capacitor/core'
import coverColors from '@/mixins/coverColors'
import { chapterAt, prettyDuration } from '@/utils/duration'
import { coverTransitionName } from '@/utils/viewTransition'
import { sanitizeHtml } from '@/utils/sanitizeHtml'
import cellularPermissionHelpers from '@/mixins/cellularPermissionHelpers'

export default {
  async asyncData({ store, params, redirect, app, query }) {
    const libraryItemId = params.id
    let libraryItem = null

    if (libraryItemId.startsWith('local')) {
      libraryItem = await app.$db.getLocalLibraryItem(libraryItemId)
      if (!libraryItem) {
        return redirect('/?error=Failed to get downloaded library item')
      }

      // If library item is linked to the currently connected server then redirect to the page using the server library item id
      if (libraryItem?.libraryItemId?.startsWith('li_')) {
        // Detect old library item id
        console.error('Local library item has old server library item id', libraryItem.libraryItemId)
      } else if (query.noredirect !== '1' && libraryItem?.libraryItemId && libraryItem?.serverAddress === store.getters['user/getServerAddress'] && store.state.socketConnected) {
        const queryParams = new URLSearchParams()
        queryParams.set('localLibraryItemId', libraryItemId)
        if (libraryItem.mediaType === 'podcast') {
          // Filter by downloaded when redirecting from the local copy
          queryParams.set('episodefilter', 'downloaded')
        }
        return redirect(`/item/${libraryItem.libraryItemId}?${queryParams.toString()}`)
      }
    } else if (!store.state.user.serverConnectionConfig) {
      // Not connected to server
      return redirect('/?error=No server connection to get library item')
    }

    return {
      libraryItem,
      libraryItemId
    }
  },
  data() {
    return {
      processing: false,
      showSelectLocalFolder: false,
      showMoreMenu: false,
      showFullscreenCover: false,
      descriptionClamped: false,
      showFullDescription: false,
      episodeStartingPlayback: null,
      startingDownload: false
    }
  },
  mixins: [cellularPermissionHelpers, coverColors],
  computed: {
    facts() {
      return [this.numTracks ? prettyDuration(this.duration) : '', this.publishedYear].filter(Boolean).join(' · ')
    },
    coverTransitionStyle() {
      // Reduced motion removes spatial travel, so the cover simply appears.
      if (this.$store.getters['globals/motionMode'] === 'reduced') return null
      const name = coverTransitionName(this.libraryItemId)
      return name ? { viewTransitionName: name } : null
    },
    isIos() {
      return this.$platform === 'ios'
    },
    userCanDownload() {
      return this.$store.getters['user/getUserCanDownload']
    },
    userIsAdminOrUp() {
      return this.$store.getters['user/getIsAdminOrUp']
    },
    isLocal() {
      return this.libraryItem.isLocal
    },
    hasLocal() {
      return !!this.localLibraryItem
    },
    localLibraryItem() {
      if (this.libraryItem?.isLocal) return this.libraryItem
      return this.libraryItem?.localLibraryItem || null
    },
    localLibraryItemId() {
      return this.localLibraryItem?.id || null
    },
    localLibraryItemEpisodes() {
      if (!this.isPodcast || !this.localLibraryItem) return []
      var podcastMedia = this.localLibraryItem.media
      return podcastMedia?.episodes || []
    },
    serverLibraryItemId() {
      if (!this.isLocal) return this.libraryItem.id
      // Check if local library item is connected to the current server
      if (!this.libraryItem.serverAddress || !this.libraryItem.libraryItemId) return null
      if (this.currentServerAddress === this.libraryItem.serverAddress) {
        return this.libraryItem.libraryItemId
      }
      return null
    },
    localLibraryItemServerConnectionConfigId() {
      return this.localLibraryItem?.serverConnectionConfigId
    },
    currentServerAddress() {
      return this.$store.getters['user/getServerAddress']
    },
    currentServerConnectionConfigId() {
      return this.$store.getters['user/getServerConnectionConfigId']
    },
    /**
     * User is currently connected to a server and this local library item has the same server address
     */
    isLocalMatchingServerAddress() {
      if (!this.localLibraryItem || !this.currentServerAddress) return false
      return this.localLibraryItem.serverAddress === this.currentServerAddress
    },
    /**
     * User is currently connected to a server and this local library item has the same user id
     */
    isLocalMatchingUser() {
      if (!this.localLibraryItem || !this.user) return false
      return this.localLibraryItem.serverUserId === this.user.id || this.localLibraryItem.serverUserId === this.user.oldUserId
    },
    /**
     * User is currently connected to a server and this local library item has the same connection config id
     */
    isLocalMatchingConnectionConfig() {
      if (!this.localLibraryItemServerConnectionConfigId || !this.currentServerConnectionConfigId) return false
      return this.localLibraryItemServerConnectionConfigId === this.currentServerConnectionConfigId
    },
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    rssFeed() {
      return this.libraryItem?.rssFeed
    },
    mediaType() {
      return this.libraryItem.mediaType
    },
    isPodcast() {
      return this.mediaType == 'podcast'
    },
    media() {
      return this.libraryItem.media || {}
    },
    tags() {
      return this.media.tags || []
    },
    mediaMetadata() {
      return this.media.metadata || {}
    },
    title() {
      return this.mediaMetadata.title
    },
    subtitle() {
      return this.mediaMetadata.subtitle
    },
    genres() {
      return this.mediaMetadata.genres || []
    },
    publishedYear() {
      return this.mediaMetadata.publishedYear
    },
    podcastType() {
      return this.mediaMetadata.type
    },
    podcastAuthor() {
      if (!this.isPodcast) return null
      return this.mediaMetadata.author || ''
    },
    bookAuthors() {
      if (this.isPodcast) return null
      return this.mediaMetadata.authors || []
    },
    narrators() {
      if (this.isPodcast) return null
      return this.mediaMetadata.narrators || []
    },
    description() {
      return sanitizeHtml(this.mediaMetadata.description)
    },
    series() {
      return this.mediaMetadata.series || []
    },
    seriesList() {
      if (this.isPodcast) return null
      return this.series.map((se) => {
        var text = se.name
        if (se.sequence) text += ` #${se.sequence}`
        return {
          ...se,
          text
        }
      })
    },
    duration() {
      return this.media.duration
    },
    user() {
      return this.$store.state.user.user
    },
    userItemProgress() {
      if (this.isPodcast) return null
      if (this.isLocal) return this.localItemProgress
      return this.serverItemProgress
    },
    localItemProgress() {
      if (this.isPodcast) return null
      return this.$store.getters['globals/getLocalMediaProgressById'](this.localLibraryItemId)
    },
    serverItemProgress() {
      if (this.isPodcast) return null
      return this.$store.getters['user/getUserMediaProgress'](this.serverLibraryItemId)
    },
    userIsFinished() {
      return !!this.userItemProgress?.isFinished
    },
    userTimeRemaining() {
      if (!this.userItemProgress) return 0
      const duration = this.userItemProgress.duration || this.duration
      return duration - this.userItemProgress.currentTime
    },
    useEBookProgress() {
      if (!this.userItemProgress || this.userItemProgress.progress) return false
      return this.userItemProgress.ebookProgress > 0
    },
    progressPercent() {
      if (this.useEBookProgress) return Math.max(Math.min(1, this.userItemProgress.ebookProgress), 0)
      return Math.max(Math.min(1, this.userItemProgress?.progress || 0), 0)
    },
    userProgressFinishedAt() {
      return this.userItemProgress?.finishedAt || 0
    },
    isStreaming() {
      return this.isPlaying && !this.$store.getters['getIsCurrentSessionLocal']
    },
    isPlaying() {
      if (this.localLibraryItemId && this.$store.getters['getIsMediaStreaming'](this.localLibraryItemId)) return true
      return this.$store.getters['getIsMediaStreaming'](this.libraryItemId)
    },
    playerIsPlaying() {
      return this.$store.state.playerIsPlaying && (this.isStreaming || this.isPlaying)
    },
    playerIsStartingPlayback() {
      // Play has been pressed and waiting for native play response
      return this.$store.state.playerIsStartingPlayback
    },
    playerIsStartingForThisMedia() {
      const mediaId = this.$store.state.playerStartingPlaybackMediaId
      if (!mediaId) return false

      if (this.isPodcast) {
        return mediaId === this.episodeStartingPlayback
      } else {
        return mediaId === this.serverLibraryItemId || mediaId === this.localLibraryItemId
      }
    },
    tracks() {
      return this.media.tracks || []
    },
    numTracks() {
      return this.tracks.length || 0
    },
    numChapters() {
      if (!this.media.chapters) return 0
      return this.media.chapters.length || 0
    },
    isMissing() {
      return this.libraryItem.isMissing
    },
    isInvalid() {
      return this.libraryItem.isInvalid
    },
    isExplicit() {
      return !!this.mediaMetadata.explicit
    },
    isAbridged() {
      return !!this.mediaMetadata.abridged
    },
    showPlay() {
      return !this.isMissing && !this.isInvalid && (this.numTracks || this.episodes.length)
    },
    showRead() {
      return this.ebookFile
    },
    showDownload() {
      if (this.isPodcast || this.hasLocal) return false
      return this.user && this.userCanDownload && (this.showPlay || this.showRead)
    },
    libraryFiles() {
      return this.libraryItem.libraryFiles || []
    },
    ebookFiles() {
      return this.libraryFiles.filter((lf) => lf.fileType === 'ebook')
    },
    ebookFile() {
      return this.media.ebookFile
    },
    ebookFormat() {
      if (!this.ebookFile) return null
      return this.ebookFile.ebookFormat
    },
    downloadItem() {
      return this.$store.getters['globals/getDownloadItem'](this.libraryItemId)
    },
    episodes() {
      return this.media.episodes || []
    },
    localCoverSrc() {
      const url = this.localLibraryItem?.coverContentUrl
      return url ? Capacitor.convertFileSrc(url) : null
    },
    coverSrc() {
      return this.localCoverSrc || this.$store.getters['globals/getLibraryItemCoverSrc'](this.libraryItem)
    },
    coverColorUrl() {
      return this.libraryItem ? this.coverSrc : null
    },
    /** Live while the book is open in the player, otherwise what was last saved. */
    shownTime() {
      return this.isPlaying ? this.$store.state.playbackTime : this.userItemProgress?.currentTime || 0
    },
    shownProgress() {
      return this.isPlaying && this.duration ? Math.min(1, this.shownTime / this.duration) : this.progressPercent
    },
    progressText() {
      if (this.isPodcast || !this.shownProgress) return ''
      if (this.userIsFinished && !this.isPlaying) return `${this.$strings.LabelFinished} ${this.$formatDate(this.userProgressFinishedAt)}`
      if (this.useEBookProgress || !this.duration) return `${Math.round(this.shownProgress * 100)}%`
      return this.$getString('LabelTimeLeft', [prettyDuration(this.duration - this.shownTime)])
    },
    chapterText() {
      if (this.userIsFinished && !this.isPlaying) return ''
      const chapter = this.shownTime ? chapterAt(this.media.chapters, this.shownTime) : null
      return chapter ? this.$getString('LabelChapterOf', [chapter.index + 1, this.numChapters]) : ''
    },
    playLabel() {
      if (this.playerIsPlaying) return this.$strings.ButtonPause
      if (this.isPodcast) return this.$strings.ButtonNextEpisode
      return this.shownProgress > 0 && !this.userIsFinished ? this.$strings.ButtonResume : this.$strings.ButtonPlay
    },
    /** A downloaded copy that belongs to another server or account will not sync here. */
    linkWarning() {
      if (!this.hasLocal || !this.currentServerConnectionConfigId) return ''
      if (!this.isLocalMatchingServerAddress) return this.$getString('MessageMediaLinkedToADifferentServer', [this.localLibraryItem.serverAddress])
      if (!this.isLocalMatchingUser) return this.$strings.MessageMediaLinkedToADifferentUser
      if (!this.isLocalMatchingConnectionConfig) return this.$getString('MessageMediaLinkedToADifferentServer', [this.localLibraryItem.serverAddress])
      return ''
    }
  },
  watch: {
    coverSchemes: {
      immediate: true,
      handler(schemes) {
        this.$store.commit('globals/setScreenScheme', { owner: 'item', schemes: this.libraryItem ? schemes : null })
      }
    }
  },
  methods: {
    clickMissingButton() {
      Dialog.alert({
        title: this.$strings.LabelMissing,
        message: this.$strings.MessageItemMissing,
        cancelText: this.$strings.ButtonOk
      })
    },
    prettyDuration,
    readBook() {
      if (this.localLibraryItem?.media?.ebookFile) {
        // Has local ebook file
        this.$store.commit('showReader', { libraryItem: this.localLibraryItem, keepProgress: true })
      } else {
        this.$store.commit('showReader', { libraryItem: this.libraryItem, keepProgress: true })
      }
    },
    playAtTimestamp(seconds) {
      this.play(seconds)
    },
    async playClick() {
      await this.$hapticsImpact()
      if (this.playerIsPlaying) {
        this.$eventBus.$emit('pause-item')
      } else {
        this.play()
      }
    },
    async play(startTime = null) {
      if (this.playerIsStartingPlayback) return

      if (this.isPodcast) {
        const byDate = [...this.episodes].sort((a, b) => {
          if (this.podcastType === 'serial') {
            return String(a.publishedAt).localeCompare(String(b.publishedAt), undefined, { numeric: true, sensitivity: 'base' })
          } else {
            return String(b.publishedAt).localeCompare(String(a.publishedAt), undefined, { numeric: true, sensitivity: 'base' })
          }
        })

        let episode = byDate.find((ep) => {
          var podcastProgress = null
          if (!this.isLocal) {
            podcastProgress = this.$store.getters['user/getUserMediaProgress'](this.libraryItemId, ep.id)
          } else {
            podcastProgress = this.$store.getters['globals/getLocalMediaProgressById'](this.libraryItemId, ep.id)
          }
          return !podcastProgress?.isFinished
        })

        if (!episode) episode = byDate[0]

        const episodeId = episode.id

        let localEpisode = null
        if (this.hasLocal && !this.isLocal) {
          localEpisode = this.localLibraryItem.media.episodes.find((ep) => ep.serverEpisodeId == episodeId)
        } else if (this.isLocal) {
          localEpisode = episode
        }
        const serverEpisodeId = !this.isLocal ? episodeId : localEpisode?.serverEpisodeId || null

        this.episodeStartingPlayback = serverEpisodeId
        this.$store.commit('setPlayerIsStartingPlayback', serverEpisodeId)
        if (localEpisode) {
          this.$eventBus.$emit('play-item', { libraryItemId: this.localLibraryItem.id, episodeId: localEpisode.id, serverLibraryItemId: this.serverLibraryItemId, serverEpisodeId })
        } else {
          this.$eventBus.$emit('play-item', { libraryItemId: this.libraryItemId, episodeId })
        }
      } else {
        // Audiobook
        let libraryItemId = this.libraryItemId

        // Prefer the downloaded copy whenever there is one
        if (this.hasLocal) {
          libraryItemId = this.localLibraryItem.id
        }

        // If start time and is not already streaming then ask for confirmation
        if (startTime !== null && startTime !== undefined && !this.$store.getters['getIsMediaStreaming'](libraryItemId, null)) {
          const { value } = await Dialog.confirm({
            title: this.$strings.HeaderConfirm,
            message: this.$getString('MessageConfirmPlaybackTime', [this.title, this.$secondsToTimestamp(startTime)])
          })
          if (!value) return
        }

        this.$store.commit('setPlayerIsStartingPlayback', libraryItemId)
        this.$eventBus.$emit('play-item', { libraryItemId, serverLibraryItemId: this.serverLibraryItemId, startTime })
      }
    },
    itemUpdated(libraryItem) {
      if (libraryItem.id === this.serverLibraryItemId) {
        console.log('Item Updated')
        this.libraryItem = libraryItem
        this.checkDescriptionClamped()
      }
    },
    async selectFolder() {
      // Select and save the local folder for media type
      var folderObj = await AbsFileSystem.selectFolder({ mediaType: this.mediaType })
      if (folderObj.error) {
        return this.$toast.error(`Error: ${folderObj.error || 'Unknown Error'}`)
      }
      return folderObj
    },
    selectedLocalFolder(localFolder) {
      this.showSelectLocalFolder = false
      this.download(localFolder)
    },
    async downloadClick() {
      if (this.downloadItem || this.startingDownload) return

      const hasPermission = await this.checkCellularPermission('download')
      if (!hasPermission) return

      this.startingDownload = true
      setTimeout(() => {
        this.startingDownload = false
      }, 1000)

      await this.$hapticsImpact()
      if (this.isIos) {
        // no local folders on iOS
        this.startDownload()
      } else {
        this.download()
      }
    },
    async download(selectedLocalFolder = null) {
      // Get the local folder to download to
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
            name: this.$strings.LabelInternalAppStorage,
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
      let startDownloadMessage = `Start download for "${this.title}" with ${this.numTracks} audio track${this.numTracks == 1 ? '' : 's'} to folder ${localFolder.name}?`
      if (!this.isIos && this.showRead) {
        if (this.numTracks > 0) {
          startDownloadMessage = `Start download for "${this.title}" with ${this.numTracks} audio track${this.numTracks == 1 ? '' : 's'} and ebook file to folder ${localFolder.name}?`
        } else {
          startDownloadMessage = `Start download for "${this.title}" with ebook file to folder ${localFolder.name}?`
        }
      }
      const { value } = await Dialog.confirm({
        title: this.$strings.HeaderConfirm,
        message: startDownloadMessage
      })
      if (value) {
        this.startDownload(localFolder)
      }
    },
    async startDownload(localFolder = null) {
      const payload = {
        libraryItemId: this.libraryItemId
      }
      if (localFolder) {
        console.log('Starting download to local folder', localFolder.name)
        payload.localFolderId = localFolder.id
      }
      var downloadRes = await AbsDownloader.downloadLibraryItem(payload)
      if (downloadRes && downloadRes.error) {
        var errorMsg = downloadRes.error || 'Unknown error'
        console.error('Download error', errorMsg)
        this.$toast.error(errorMsg)
      }
    },
    newLocalLibraryItem(item) {
      if (item.libraryItemId == this.libraryItemId) {
        console.log('New local library item', item.id)
        this.$set(this.libraryItem, 'localLibraryItem', item)
      }
    },
    libraryChanged(libraryId) {
      if (this.libraryItem.libraryId !== libraryId) {
        this.$router.replace('/bookshelf')
      }
    },
    checkDescriptionClamped() {
      if (this.showFullDescription) return
      if (!this.$refs.description) {
        this.descriptionClamped = false
      } else {
        this.descriptionClamped = this.$refs.description.scrollHeight > this.$refs.description.clientHeight
      }
    },
    windowResized() {
      this.checkDescriptionClamped()
    },
    rssFeedOpen(data) {
      if (data.entityId === this.serverLibraryItemId) {
        this.$set(this.libraryItem, 'rssFeed', data)
      }
    },
    rssFeedClosed(data) {
      if (data.entityId === this.serverLibraryItemId) {
        this.$set(this.libraryItem, 'rssFeed', null)
      }
    },
    async setLibrary() {
      if (!this.libraryItem.libraryId) return
      await this.$store.dispatch('libraries/fetch', this.libraryItem.libraryId)
      this.$localStore.setLastLibraryId(this.libraryItem.libraryId)
    },
    init() {
      // If library of this item is different from current library then switch libraries
      if (this.$store.state.libraries.currentLibraryId !== this.libraryItem.libraryId) {
        this.setLibrary()
      }

      window.addEventListener('resize', this.windowResized)
      this.$eventBus.$on('library-changed', this.libraryChanged)
      this.$eventBus.$on('new-local-library-item', this.newLocalLibraryItem)
      this.$socket.$on('item_updated', this.itemUpdated)
      this.$socket.$on('rss_feed_open', this.rssFeedOpen)
      this.$socket.$on('rss_feed_closed', this.rssFeedClosed)
      this.checkDescriptionClamped()

      // Set last scroll position if was set for this item
      if (this.$store.state.lastItemScrollData.id === this.libraryItemId && window['item-page']) {
        window['item-page'].scrollTop = this.$store.state.lastItemScrollData.scrollTop || 0
      }
    },
    async loadServerLibraryItem() {
      console.log(`Fetching library item "${this.libraryItemId}" from server`)
      const libraryItem = await this.$nativeHttp.get(`/api/items/${this.libraryItemId}?expanded=1&include=rssfeed`, { connectTimeout: 5000 }).catch((error) => {
        console.error('Failed', error)
        return null
      })

      if (libraryItem) {
        const localLibraryItem = await this.$db.getLocalLibraryItemByLId(this.libraryItemId)
        if (localLibraryItem) {
          console.log('Library item has local library item also', localLibraryItem.id)
          libraryItem.localLibraryItem = localLibraryItem
        }
        this.libraryItem = libraryItem
      } else if (this.$route.query.localLibraryItemId) {
        // Failed to get server library item but is local library item so redirect
        return this.$router.replace(`/item/${this.$route.query.localLibraryItemId}?noredirect=1`)
      } else {
        this.$toast.error('Failed to get library item from server')
        return this.$router.replace('/bookshelf')
      }
    }
  },
  async mounted() {
    if (!this.libraryItem) {
      await this.loadServerLibraryItem()
      // Not found, or the page was left while it loaded
      if (!this.libraryItem || this._isDestroyed) return
    }
    this.init()
  },
  beforeDestroy() {
    this.$store.commit('globals/setScreenScheme', { owner: 'item', schemes: null })
    window.removeEventListener('resize', this.windowResized)
    this.$eventBus.$off('library-changed', this.libraryChanged)
    this.$eventBus.$off('new-local-library-item', this.newLocalLibraryItem)
    this.$socket.$off('item_updated', this.itemUpdated)
    this.$socket.$off('rss_feed_open', this.rssFeedOpen)
    this.$socket.$off('rss_feed_closed', this.rssFeedClosed)

    // Set scroll position
    if (window['item-page']) {
      this.$store.commit('setLastItemScrollData', { scrollTop: window['item-page'].scrollTop || 0, id: this.libraryItemId })
    }
  }
}
</script>

<style>
.ns-book {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: rgb(var(--md-surface));
}
.ns-book__scroll {
  flex: 1 1 0;
  min-height: 0;
  overflow: hidden auto;
}
.ns-book__field {
  background-color: rgb(var(--md-surface));
}
.ns-book__title {
  font-size: clamp(1.75rem, 9.7vw, 2.375rem);
  overflow-wrap: anywhere;
}
.ns-book__cover {
  flex: none;
  width: 136px;
}
.ns-book__cover img {
  width: 100%;
  border-radius: var(--radius-cover-lg);
  object-fit: cover;
}
.ns-book__actions {
  flex: none;
  display: flex;
  gap: 4px;
  padding: 8px 12px 12px;
}
.ns-book__actions:empty {
  display: none;
}
.ns-book__actions > button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex: none;
  width: 84px;
  height: 72px;
  border-radius: 12px;
  background-color: rgb(var(--md-surface-container-highest));
  font-size: 1.25rem;
  font-weight: 800;
}
.ns-book__actions > button.is-main {
  flex: 1;
  width: auto;
  background-color: rgb(var(--md-primary));
  color: rgb(var(--md-on-primary));
}
.ns-book__actions > button.is-error {
  background-color: rgb(var(--md-error-container));
  color: rgb(var(--md-on-error-container));
}
.ns-book__actions > button:first-child {
  border-radius: 32px 12px 12px 32px;
}
.ns-book__actions > button:last-child {
  border-radius: 12px 32px 32px 12px;
}
.ns-book__actions > button:only-child {
  border-radius: 32px;
}

/* On its side there is no height to give away, so the actions stand beside the page. */
@media (orientation: landscape) and (max-height: 520px) {
  .ns-book {
    flex-direction: row;
  }
  .ns-book__actions {
    flex-direction: column;
    width: 200px;
    padding: 12px;
  }
  .ns-book__actions > button {
    flex: 0 1 72px;
    width: 100%;
    min-height: 52px;
    height: auto;
  }
  .ns-book__actions > button.is-main {
    flex: 1 1 0;
    max-height: 120px;
  }
  .ns-book__actions > button:first-child {
    border-radius: 32px 32px 12px 12px;
  }
  .ns-book__actions > button:last-child {
    border-radius: 12px 12px 32px 32px;
  }
  .ns-book__actions > button:only-child {
    border-radius: 32px;
  }
}
</style>
