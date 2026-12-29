<template>
  <div v-if="playbackSession">
    <div v-show="showMini" class="ns-mini" :style="miniVars" @touchstart.passive="touchstart" @touchend.passive="touchend">
      <button type="button" class="ns-mini__open" :aria-label="`${$strings.LabelOpenPlayer}: ${mediaTitle}`" @click="expandToFullscreen">
        <img :src="coverSrc" alt="" />
        <span class="min-w-0 flex-1">
          <span class="block truncate font-bold">{{ mediaTitle }}</span>
          <span class="flex items-center gap-2 text-sm">
            <ui-wave :progress="bookFraction" :width="88" class="flex-none" />
            <span v-if="sleepTimerRunning" class="flex items-center gap-1 truncate"><ui-icon name="bedtime" fill :size="16" />{{ $getString('LabelMinutesShort', [Math.ceil(sleepTimeRemaining / 60)]) }}</span>
            <span v-else class="truncate">{{ $getString('LabelTimeLeft', [bookTimeLeft]) }}</span>
          </span>
        </span>
      </button>
      <button type="button" class="ns-mini__play ns-press" :disabled="showLoadingState" :aria-label="isPlaying ? $strings.ButtonPause : $strings.ButtonPlay" @click="playPauseClick">
        <widgets-spinner-icon v-if="showLoadingState || seekLoading" />
        <ui-icon v-else :name="isPlaying ? 'pause' : 'play_arrow'" fill :size="32" />
      </button>
    </div>

    <transition name="ns-player">
      <section v-if="showFullscreen" ref="player" class="ns-player" :style="fieldVars" role="dialog" aria-modal="true" :aria-label="mediaTitle" @touchstart.passive="touchstart" @touchend.passive="touchend">
        <header class="flex items-center justify-between px-2 h-16 flex-none">
          <ui-icon-btn icon="keyboard_arrow_down" borderless :aria-label="$strings.ButtonCollapsePlayer" @click="collapseFullscreen" />
          <button v-if="syncStatus === $constants.SyncStatus.FAILED" type="button" class="flex items-center gap-2 min-h-12 px-3 text-sm font-semibold text-error" @click="showSyncsFailedDialog"><ui-icon name="cloud_off" :size="24" />{{ $strings.HeaderProgressSyncFailed }}</button>
          <ui-icon-btn icon="more_vert" borderless :aria-label="$strings.ButtonMoreOptions" @click="showMoreMenuDialog = true" />
        </header>

        <div v-if="sleepTimerRunning" class="ns-player__countdown">
          <p class="ns-player__minutes" aria-hidden="true">{{ countdown.value }}</p>
          <p class="ns-title text-3xl" style="max-width: 15rem">{{ countdown.label }}</p>
          <p class="sr-only" role="status">{{ countdown.value }} {{ countdown.label }}</p>
          <div class="flex flex-wrap items-center gap-2 mt-5">
            <button type="button" class="btn ns-press !bg-surface-container-highest !text-on-surface" @click="$emit('extendSleepTimer')"><ui-icon name="add" :size="24" />{{ $strings.ButtonTenMoreMinutes }}</button>
            <ui-btn color="text" @click="$emit('cancelSleepTimer')">{{ $strings.ButtonCancel }}</ui-btn>
          </div>
        </div>
        <button v-else type="button" class="ns-player__cover" :aria-label="mediaTitle" @click="openItem">
          <img :src="fullCoverSrc" alt="" :style="{ aspectRatio: 1 / bookCoverAspectRatio }" />
        </button>

        <ui-edge-wave
          class="ns-player__wave flex-none"
          seekable
          :value="waveTime - waveStart"
          :max="waveDuration"
          :playing="isPlaying && !showLoadingState && !seekLoading"
          :disabled="playerSettings.lockUi || showLoadingState"
          :label="onChapter ? $strings.LabelPositionInChapter : $strings.LabelPositionInBook"
          :value-text="$secondsToTimestamp(waveTime - waveStart)"
          @preview="previewSeek"
          @seek="(time) => seek(time + waveStart)"
        />

        <div class="ns-player__deck" :style="deckVars">
          <div class="flex justify-between px-6 font-semibold tabular-nums text-[0.9375rem]">
            <span>{{ elapsedPretty }}</span>
            <span>{{ $getString('LabelTimeLeft', [$secondsToTimestamp(waveTimeLeft)]) }}</span>
          </div>

          <div class="flex items-start gap-1 pl-6 pr-3 mt-2">
            <div class="min-w-0 flex-1">
              <h1 class="ns-title ns-player__title line-clamp-2">{{ currentChapterTitle || mediaTitle }}</h1>
              <p class="mt-1.5 font-semibold text-on-surface-variant line-clamp-2">{{ subtitle }}</p>
            </div>
            <template v-if="chapters.length > 1 && !playerSettings.lockUi">
              <ui-icon-btn icon="skip_previous" borderless :aria-label="$strings.ButtonPreviousChapter" @click="jumpChapterStart" />
              <ui-icon-btn icon="skip_next" borderless :disabled="!nextChapter" :aria-label="$strings.ButtonNextChapter" @click="jumpNextChapter" />
            </template>
          </div>

          <div class="flex-1" style="min-height: 12px" />

          <app-playback-deck class="px-4" height="var(--ns-deck-height)" :playing="isPlaying" :loading="showLoadingState || seekLoading" :jump-disabled="playerSettings.lockUi" @back="jumpBackwards" @forward="jumpForward" @toggle="playPauseClick" />

          <div class="ns-player__tools">
            <button v-if="playerSettings.lockUi" type="button" class="ns-press col-span-4" @click="clickMenuAction('lock')"><ui-icon name="lock_open" :size="24" />{{ $strings.ButtonUnlockControls }}</button>
            <template v-else>
              <button type="button" class="ns-press" @click="$emit('selectPlaybackSpeed')"><ui-icon name="speed" :size="24" />{{ $getString('LabelSpeedValue', [currentPlaybackRate]) }}</button>
              <button type="button" class="ns-press" @click="$emit('showSleepTimer')"><ui-icon name="bedtime" :fill="sleepTimerRunning" :size="24" />{{ $strings.LabelSleepTimer }}</button>
              <button v-if="serverLibraryItemId && !isPodcast" type="button" class="ns-press" @click="$emit('showBookmarks')"><ui-icon name="bookmark" :fill="!!bookmarks.length" :size="24" />{{ $strings.ButtonBookmark }}</button>
              <button v-if="chapters.length" type="button" class="ns-press" @click="showChapterModal = true"><ui-icon name="format_list_bulleted" :size="24" />{{ $strings.LabelChapters }}</button>
            </template>
          </div>
        </div>
      </section>
    </transition>

    <modals-chapters-modal v-model="showChapterModal" :current-chapter="currentChapter" :chapters="chapters" :playback-rate="currentPlaybackRate" @select="selectChapter" />
    <modals-dialog v-model="showMoreMenuDialog" :title="mediaTitle" :items="menuItems" @action="clickMenuAction" />
  </div>
</template>

<script>
import { shortTitle } from '@/utils/bookTitle'
import { Capacitor } from '@capacitor/core'
import { Dialog } from '@capacitor/dialog'
import { AbsAudioPlayer } from '@/plugins/capacitor'
import coverColors from '@/mixins/coverColors'
import { schemeVars } from '@/utils/coverScheme'
import { chapterAt, prettyDuration } from '@/utils/duration'

export default {
  props: {
    bookmarks: {
      type: Array,
      default: () => []
    },
    sleepTimerRunning: Boolean,
    sleepTimeRemaining: Number,
    serverLibraryItemId: String
  },
  mixins: [coverColors],
  data() {
    return {
      playbackSession: null,
      showChapterModal: false,
      showFullscreen: false,
      showMoreMenuDialog: false,
      totalDuration: 0,
      currentPlaybackRate: 1,
      currentTime: 0,
      // Where the handle is being dragged to, before it is let go.
      previewTime: null,
      isPlaying: false,
      seekLoading: false,
      isLoading: false,
      isCheckingServerProgress: false,
      syncStatus: 0,
      playerSettings: {
        useChapterTrack: true,
        scaleElapsedTimeBySpeed: true,
        lockUi: false
      }
    }
  },
  watch: {
    showFullscreen(val) {
      this.$store.commit('setPlayerFullscreen', !!val)
      if (val) this.$nextTick(() => this.$refs.player?.querySelector('button')?.focus({ preventScroll: true }))
    },
    screenSchemes: {
      immediate: true,
      handler(schemes) {
        this.$store.commit('globals/setScreenScheme', { owner: 'player', schemes })
      }
    }
  },
  computed: {
    menuItems() {
      const checkbox = (on) => (on ? 'check_box' : 'check_box_outline_blank')
      const items = []
      if (this.$platform !== 'ios' && !this.isPodcast && this.mediaId) {
        items.push({ text: this.$strings.ButtonHistory, value: 'history', icon: 'history' })
      }
      if (this.chapters.length) {
        items.push({ text: this.$strings.LabelChapterTrack, value: 'chapter_track', icon: checkbox(this.playerSettings.useChapterTrack) })
      }
      items.push(
        { text: this.$strings.LabelScaleElapsedTimeBySpeed, value: 'scale_elapsed_time', icon: checkbox(this.playerSettings.scaleElapsedTimeBySpeed) },
        { text: this.playerSettings.lockUi ? this.$strings.LabelUnlockPlayer : this.$strings.LabelLockPlayer, value: 'lock', icon: this.playerSettings.lockUi ? 'lock_open' : 'lock' },
        { text: this.$strings.LabelClosePlayer, value: 'close', icon: 'close' }
      )
      return items
    },
    /** Home shows the open book itself, with the same controls, so the bar would only repeat it. */
    showMini() {
      return !this.showFullscreen && !this.$store.state.homeShowsPlayer
    },
    screenSchemes() {
      return this.showFullscreen && this.playbackSession ? this.coverSchemes : null
    },
    /** The bar belongs to the screen it sits on. The cover in it says which book it is. */
    miniVars() {
      return schemeVars(this.$store.getters['globals/screenScheme'])
    },
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    showLoadingState() {
      return this.isLoading || this.isCheckingServerProgress
    },
    isPodcast() {
      return this.playbackSession?.mediaType === 'podcast'
    },
    libraryItem() {
      return this.playbackSession?.libraryItem || null
    },
    localLibraryItem() {
      return this.playbackSession?.localLibraryItem || null
    },
    localCoverSrc() {
      const url = this.localLibraryItem?.coverContentUrl
      return url ? Capacitor.convertFileSrc(url) : null
    },
    coverSrc() {
      return this.localCoverSrc || this.$store.getters['globals/getLibraryItemCoverSrc'](this.libraryItem)
    },
    fullCoverSrc() {
      return this.localCoverSrc || this.$store.getters['globals/getLibraryItemCoverSrc'](this.libraryItem, 1000)
    },
    coverColorUrl() {
      return this.playbackSession ? this.coverSrc : null
    },
    isLocalPlayMethod() {
      return this.playbackSession?.playMethod == this.$constants.PlayMethod.LOCAL
    },
    mediaTitle() {
      return shortTitle(this.playbackSession?.displayTitle || this.playbackSession?.mediaMetadata?.title)
    },
    authorName() {
      return this.playbackSession?.displayAuthor || this.playbackSession?.mediaMetadata?.authorName || ''
    },
    chapters() {
      return this.playbackSession?.chapters || []
    },
    currentChapter() {
      return chapterAt(this.chapters, this.currentTime)
    },
    nextChapter() {
      return this.chapters.find((chapter) => Number(Number(chapter.start).toFixed(2)) > this.currentTime) || null
    },
    currentChapterTitle() {
      return this.currentChapter?.title || ''
    },
    subtitle() {
      const parts = []
      if (this.currentChapter) parts.push(this.$getString('LabelChapterOf', [this.currentChapter.index + 1, this.chapters.length]))
      else if (this.authorName) parts.push(this.authorName)
      parts.push(this.$getString('LabelTimeLeftInBook', [this.bookTimeLeft]))
      return parts.join(' · ')
    },
    /** The wave covers the chapter when there is one and that is what was asked for, else the book. */
    onChapter() {
      return this.playerSettings.useChapterTrack && !!this.currentChapter
    },
    waveStart() {
      return this.onChapter ? this.currentChapter.start : 0
    },
    waveDuration() {
      return this.onChapter ? this.currentChapter.end - this.currentChapter.start : this.totalDuration
    },
    waveTime() {
      return this.previewTime ?? this.currentTime
    },
    waveTimeLeft() {
      return Math.max(0, (this.waveStart + this.waveDuration - this.waveTime) / this.currentPlaybackRate)
    },
    elapsedPretty() {
      const rate = this.playerSettings.scaleElapsedTimeBySpeed ? this.currentPlaybackRate : 1
      return this.$secondsToTimestamp(Math.max(0, this.waveTime - this.waveStart) / rate)
    },
    bookFraction() {
      return this.totalDuration ? this.currentTime / this.totalDuration : 0
    },
    bookTimeLeft() {
      return prettyDuration((this.totalDuration - this.currentTime) / this.currentPlaybackRate)
    },
    countdown() {
      const seconds = Math.max(0, Math.round(this.sleepTimeRemaining || 0))
      if (seconds < 60) return { value: seconds, label: this.$strings.LabelSecondsUntilStop }
      const minutes = Math.ceil(seconds / 60)
      return { value: minutes, label: minutes === 1 ? this.$strings.LabelMinuteUntilStop : this.$strings.LabelMinutesUntilStop }
    },
    mediaId() {
      const session = this.playbackSession
      if (this.isPodcast || !session) return null
      if (session.libraryItemId) return session.episodeId ? `${session.libraryItemId}-${session.episodeId}` : session.libraryItemId
      if (!this.localLibraryItem) return null
      return session.localEpisodeId ? `${this.localLibraryItem.id}-${session.localEpisodeId}` : this.localLibraryItem.id
    }
  },
  methods: {
    showSyncsFailedDialog() {
      Dialog.alert({
        title: this.$strings.HeaderProgressSyncFailed,
        message: this.$strings.MessageProgressSyncFailed,
        cancelText: this.$strings.ButtonOk
      })
    },
    openItem() {
      const id = this.serverLibraryItemId || this.libraryItem?.id || this.localLibraryItem?.id
      if (!id) return
      this.showFullscreen = false
      if (this.$route.params.id !== id) this.$router.push(`/item/${id}`)
    },
    async selectChapter(chapter) {
      await this.$hapticsImpact()
      this.showChapterModal = false
      this.seek(chapter.start)
    },
    expandToFullscreen() {
      if (this.playbackSession) this.showFullscreen = true
    },
    collapseFullscreen() {
      this.showFullscreen = false
    },
    async jumpNextChapter() {
      await this.$hapticsImpact()
      if (this.nextChapter) this.seek(this.nextChapter.start)
    },
    async jumpChapterStart() {
      await this.$hapticsImpact()
      if (!this.currentChapter) return this.seek(0)
      // Within the first few seconds of a chapter, back means the one before.
      const atStart = this.currentTime - this.currentChapter.start <= 4
      const target = atStart ? this.chapters[this.currentChapter.index - 1] : this.currentChapter
      if (target) this.seek(target.start)
    },
    setPlaybackSpeed(speed) {
      this.currentPlaybackRate = speed
      AbsAudioPlayer.setPlaybackSpeed({ value: speed })
    },
    async jumpBackwards() {
      await this.$hapticsImpact()
      if (this.showLoadingState) return
      AbsAudioPlayer.seekBackward({ value: this.$store.getters.getJumpBackwardsTime })
    },
    async jumpForward() {
      await this.$hapticsImpact()
      if (this.showLoadingState) return
      AbsAudioPlayer.seekForward({ value: this.$store.getters.getJumpForwardTime })
    },
    timeupdate() {
      this.seekLoading = false
      this.$emit('updateTime', this.currentTime)
      this.$store.commit('setPlaybackTime', this.currentTime)
    },
    previewSeek(time) {
      this.previewTime = time === null ? null : time + this.waveStart
    },
    seek(time) {
      if (this.showLoadingState || this.seekLoading) return
      this.seekLoading = true
      // Shown at once; the player reports the real position a moment later.
      this.currentTime = Math.floor(time)
      AbsAudioPlayer.seek({ value: Math.floor(time) })
    },
    async playPauseClick() {
      await this.$hapticsImpact()
      if (this.showLoadingState) return
      this.isPlaying = !!((await AbsAudioPlayer.playPause()) || {}).playing
    },
    setIsCheckingServerProgress(value) {
      this.isCheckingServerProgress = !!value
    },
    play() {
      AbsAudioPlayer.playPlayer()
      this.startPlayInterval()
      this.isPlaying = true
    },
    pause() {
      AbsAudioPlayer.pausePlayer()
      this.stopPlayInterval()
      this.isPlaying = false
    },
    startPlayInterval() {
      this.stopPlayInterval()
      this.playInterval = setInterval(async () => {
        const data = await AbsAudioPlayer.getCurrentTime()
        // The session can be closed while the answer is on its way.
        if (!this.playbackSession || !this.playInterval) return
        this.currentTime = Number(data.value.toFixed(2))
        this.timeupdate()
      }, 1000)
    },
    stopPlayInterval() {
      clearInterval(this.playInterval)
      this.playInterval = null
    },
    resetStream() {
      this.closePlayback()
    },
    touchstart(e) {
      this.touchFrom = null
      if (this.$store.state.globals.isModalOpen || e.target.type === 'range') return
      this.touchFrom = { y: e.changedTouches[0].pageY, at: Date.now() }
    },
    touchend(e) {
      if (!this.touchFrom || Date.now() - this.touchFrom.at > 1200) return
      const distance = e.changedTouches[0].pageY - this.touchFrom.y
      if (this.showFullscreen && distance > 100) this.collapseFullscreen()
      else if (!this.showFullscreen && distance < -40) this.expandToFullscreen()
    },
    async clickMenuAction(action) {
      await this.$hapticsImpact()
      this.showMoreMenuDialog = false
      if (action === 'history') {
        this.showFullscreen = false
        this.$router.push(`/media/${this.mediaId}/history?title=${encodeURIComponent(this.mediaTitle)}`)
      } else if (action === 'scale_elapsed_time') {
        this.playerSettings.scaleElapsedTimeBySpeed = !this.playerSettings.scaleElapsedTimeBySpeed
        this.savePlayerSettings()
      } else if (action === 'lock') {
        this.playerSettings.lockUi = !this.playerSettings.lockUi
        this.savePlayerSettings()
      } else if (action === 'chapter_track') {
        this.playerSettings.useChapterTrack = !this.playerSettings.useChapterTrack
        // Only iOS can show the chapter in its Now Playing screen.
        if (this.$platform === 'ios') AbsAudioPlayer.setChapterTrack({ enabled: this.playerSettings.useChapterTrack })
        this.savePlayerSettings()
      } else if (action === 'close') {
        this.closePlayback()
      }
    },
    closePlayback() {
      this.endPlayback()
      AbsAudioPlayer.closePlayback()
    },
    endPlayback() {
      this.stopPlayInterval()
      this.$store.commit('setPlaybackSession', null)
      this.$store.commit('setPlayerPlaying', false)
      this.showFullscreen = false
      this.isPlaying = false
      this.isLoading = false
      this.seekLoading = false
      this.previewTime = null
      this.playbackSession = null
    },
    async loadPlayerSettings() {
      const savedPlayerSettings = await this.$localStore.getPlayerSettings()
      if (!savedPlayerSettings) {
        this.savePlayerSettings()
      } else {
        // The wave follows the chapter unless someone has chosen otherwise since the
        // redesign. Before it, the main bar was the whole book by default.
        if (savedPlayerSettings.version === 2) this.playerSettings.useChapterTrack = !!savedPlayerSettings.useChapterTrack
        this.playerSettings.lockUi = !!savedPlayerSettings.lockUi
        this.playerSettings.scaleElapsedTimeBySpeed = !!savedPlayerSettings.scaleElapsedTimeBySpeed
      }
    },
    savePlayerSettings() {
      return this.$localStore.setPlayerSettings({ ...this.playerSettings, version: 2 })
    },
    //
    // Listeners from audio AbsAudioPlayer
    //
    onPlayingUpdate(data) {
      this.isPlaying = !!data.value
      this.$store.commit('setPlayerPlaying', this.isPlaying)
      if (this.isPlaying) this.startPlayInterval()
      else this.stopPlayInterval()
    },
    onMetadata(data) {
      this.totalDuration = Number(data.duration.toFixed(2))
      this.currentTime = Number(data.currentTime.toFixed(2))
      if (data.playerState !== 'BUFFERING' && data.playerState !== 'IDLE') this.isLoading = false
      this.timeupdate()
    },
    // When a playback session is started the native android/ios will send the session
    onPlaybackSession(playbackSession) {
      this.playbackSession = playbackSession
      this.isLoading = true
      this.seekLoading = false
      this.syncStatus = 0
      this.currentTime = Number(playbackSession.currentTime) || 0
      this.totalDuration = Number(playbackSession.duration) || 0
      this.$store.commit('setPlaybackSession', playbackSession)
      this.$store.commit('setPlaybackTime', this.currentTime)
    },
    onPlaybackClosed() {
      this.endPlayback()
    },
    onPlaybackFailed(data) {
      this.$toast.error(`Playback Failed: ${data.value || 'Unknown Error'}`)
      this.endPlayback()
    },
    onPlaybackSpeedChanged(data) {
      if (!data.value || isNaN(data.value)) return
      this.currentPlaybackRate = Number(data.value)
    },
    onProgressSyncFailing() {
      this.syncStatus = this.$constants.SyncStatus.FAILED
    },
    onProgressSyncSuccess() {
      this.syncStatus = this.$constants.SyncStatus.SUCCESS
    },
    async init() {
      await this.loadPlayerSettings()
      for (const event of ['onPlaybackSession', 'onPlaybackClosed', 'onPlaybackFailed', 'onPlayingUpdate', 'onMetadata', 'onProgressSyncFailing', 'onProgressSyncSuccess', 'onPlaybackSpeedChanged']) {
        AbsAudioPlayer.addListener(event, this[event])
      }
    }
  },
  mounted() {
    this.$eventBus.$on('minimize-player', this.collapseFullscreen)
    this.$eventBus.$on('open-player', this.expandToFullscreen)
    this.$eventBus.$on('toggle-playback', this.playPauseClick)
    this.$eventBus.$on('jump-backwards', this.jumpBackwards)
    this.$eventBus.$on('jump-forward', this.jumpForward)
    this.$nextTick(this.init)
  },
  beforeDestroy() {
    this.stopPlayInterval()
    if (this.playbackSession) this.closePlayback()
    this.$store.commit('globals/setScreenScheme', { owner: 'player', schemes: null })
    this.$eventBus.$off('minimize-player', this.collapseFullscreen)
    this.$eventBus.$off('open-player', this.expandToFullscreen)
    this.$eventBus.$off('toggle-playback', this.playPauseClick)
    this.$eventBus.$off('jump-backwards', this.jumpBackwards)
    this.$eventBus.$off('jump-forward', this.jumpForward)
    AbsAudioPlayer.removeAllListeners?.()
  }
}
</script>

<style>
.ns-mini {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 72px;
  padding: 8px 12px 8px 8px;
  background-color: rgb(var(--md-surface-container-high));
  transition: background-color var(--motion-ui) linear;
}
.ns-mini__open {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  height: 56px;
  text-align: left;
}
.ns-mini__open img {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  object-fit: cover;
}
.ns-mini__play {
  display: grid;
  place-items: center;
  flex: none;
  width: 60px;
  height: 56px;
  border-radius: 28px;
  background-color: rgb(var(--md-primary));
  color: rgb(var(--md-on-primary));
}

.ns-player {
  --ns-deck-height: clamp(88px, 17.5vh, 148px);
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  padding-top: env(safe-area-inset-top);
  background-color: rgb(var(--md-surface));
}
.ns-player__cover,
.ns-player__countdown {
  flex: 1 1 0;
  min-height: 0;
  padding: 0 24px;
}
.ns-player__cover {
  position: relative;
}
.ns-player__cover img {
  position: absolute;
  top: 0;
  left: 50%;
  height: 100%;
  max-height: min(80vw, 400px);
  max-width: calc(100% - 48px);
  transform: translateX(-50%);
  border-radius: 48px;
  object-fit: cover;
}
.ns-player__countdown {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
}
.ns-player__minutes {
  font-size: clamp(3.5rem, 13.5vh, 7rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 0.95;
  font-variant-numeric: tabular-nums;
  color: rgb(var(--md-primary));
}
.ns-player__deck {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  min-height: 49vh;
  background-color: rgb(var(--md-surface));
  padding-bottom: calc(10px + env(safe-area-inset-bottom));
}
.ns-player__title {
  font-size: clamp(1.5rem, 3.6vh, 1.875rem);
}
.ns-player__tools {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  padding: 8px 12px 0;
}
.ns-player__tools button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 60px;
  border-radius: 20px;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.3;
}

/* Short phones: the number and its label share a line so the buttons keep clear of the wave. */
@media (orientation: portrait) and (max-height: 700px) {
  .ns-player {
    --ns-deck-height: 88px;
  }
  .ns-player__countdown .ns-title {
    max-width: none !important;
    font-size: 1.25rem;
  }
  .ns-player__countdown > div {
    margin-top: 8px;
  }
  .ns-player__deck {
    min-height: 0;
  }
}

/* Sideways there is no height to stack in, so cover and controls sit side by side. */
@media (orientation: landscape) and (max-height: 600px) {
  .ns-player {
    --ns-deck-height: 88px;
    display: grid;
    grid-template: 64px 64px 1fr / 42% 1fr;
    background: linear-gradient(90deg, rgb(var(--md-surface)) 42%, var(--ns-below) 42%);
  }
  .ns-player > header {
    grid-area: 1 / 1 / 2 / 3;
  }
  .ns-player__cover,
  .ns-player__countdown {
    grid-area: 2 / 1 / 4 / 2;
    padding-bottom: 16px;
  }
  .ns-player__cover img {
    border-radius: 28px;
  }
  .ns-player__wave {
    grid-area: 1 / 2 / 2 / 3;
    --ns-below: transparent;
    margin: 0 56px 0 16px;
  }
  .ns-player__deck {
    grid-area: 2 / 2 / 4 / 3;
    min-height: 0;
    margin-top: 0;
  }
}

.ns-player-enter-active,
.ns-player-leave-active {
  transition: transform var(--motion-sheet) var(--ease-night-out);
}
.ns-player-enter,
.ns-player-leave-to {
  transform: translateY(100%);
}
[data-motion='reduced'] .ns-player-enter,
[data-motion='reduced'] .ns-player-leave-to {
  transform: none;
}
</style>
