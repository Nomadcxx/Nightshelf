<template>
  <section class="ns-hero" :style="fieldVars" :aria-label="title">
    <button type="button" class="ns-hero__cover" :aria-label="isOpen ? `${$strings.LabelOpenPlayer}: ${title}` : title" @click="open">
      <img :src="coverSrc" alt="" />
    </button>

    <ui-edge-wave class="flex-none" resting :value="waveValue" :max="waveMax" :playing="isPlaying" />

    <div class="ns-hero__deck" :style="deckVars">
      <div class="px-6">
        <!-- The wave above is this chapter, so what is left of the book is said apart from it. -->
        <p v-if="chapter" class="mb-3 flex justify-between gap-4 font-bold tabular-nums"><span>{{ $getString('LabelTimeLeftInChapter', [prettyDuration(waveMax - waveValue)]) }}</span><span>{{ $getString('LabelTimeLeft', [prettyDuration(duration - currentTime)]) }}</span></p>
        <h1 class="ns-title text-2xl line-clamp-2">{{ title }}</h1>
        <p class="mt-1.5 font-semibold text-on-surface-variant">{{ details }}</p>
      </div>

      <app-playback-deck class="px-3" height="clamp(80px, 13.3vh, 112px)" :playing="isPlaying" :loading="isStarting" :jump-disabled="!isOpen" @back="$eventBus.$emit('jump-backwards')" @forward="$eventBus.$emit('jump-forward')" @toggle="togglePlay" />

      <div class="px-3">
        <p class="flex items-center gap-2 px-3 mb-2 font-bold">
          <ui-icon name="bedtime" fill :size="20" class="text-primary" />{{ $strings.LabelStopPlayingAfter }}
          <span v-if="sleepTimer" class="ml-auto font-semibold tabular-nums text-on-surface-variant">{{ $getString('LabelTimeLeft', [timerLeft]) }}</span>
        </p>
        <div class="ns-segments">
          <button v-for="option in sleepOptions" :key="option.value" type="button" class="ns-press" :aria-pressed="option.value === sleepChoice ? 'true' : 'false'" @click="chooseSleep(option.value)">{{ option.text }}</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import coverColors from '@/mixins/coverColors'
import playableEntity from '@/mixins/playableEntity'
import { chapterAt, prettyDuration } from '@/utils/duration'

/** The book you are part-way through, filling the first screen of Home, with the player's own controls. */
let lastChapters = {}

export default {
  mixins: [coverColors, playableEntity],
  props: {
    entity: { type: Object, required: true }
  },
  data() {
    return {
      fetchedChapters: [],
      // Chosen before anything is playing; set for real once playback starts.
      pendingSleep: 0
    }
  },
  computed: {
    coverColorUrl() {
      return this.coverSrc
    },
    isStarting() {
      return this.$store.state.playerIsStartingPlayback
    },
    chapters() {
      return (this.isOpen && this.$store.state.currentPlaybackSession.chapters) || this.item.media?.chapters || this.fetchedChapters
    },
    chapter() {
      return chapterAt(this.chapters, this.currentTime)
    },
    waveValue() {
      return this.chapter ? this.currentTime - this.chapter.start : this.currentTime
    },
    waveMax() {
      return this.chapter ? this.chapter.end - this.chapter.start : this.duration || 1
    },
    details() {
      const first = this.chapter ? [this.author, this.$getString('LabelChapterOf', [this.chapter.index + 1, this.chapters.length])].filter(Boolean).join(' · ') : this.author
      const left = this.duration ? this.$getString('LabelTimeLeft', [prettyDuration(this.duration - this.currentTime)]) : ''
      return [first, this.chapter ? '' : left].filter(Boolean).join(' · ')
    },
    sleepTimer() {
      return this.isOpen ? this.$store.state.sleepTimer : null
    },
    timerLeft() {
      return prettyDuration(this.sleepTimer.remaining)
    },
    sleepChoice() {
      return this.sleepTimer ? this.sleepTimer.choice : this.pendingSleep
    },
    sleepOptions() {
      const options = [
        { value: 0, text: this.$strings.LabelOff },
        { value: 15, text: this.$getString('LabelMinutesShort', [15]) },
        { value: 30, text: this.$getString('LabelMinutesShort', [30]) }
      ]
      if (this.chapters.length) options.push({ value: 'chapter', text: this.$strings.LabelChapterEnd })
      return options
    }
  },
  watch: {
    'item.id': {
      immediate: true,
      handler: 'fetchChapters'
    },
    isPlaying(playing) {
      if (!playing || !this.pendingSleep) return
      this.$eventBus.$emit('set-sleep-timer', this.pendingSleep)
      this.pendingSleep = 0
    },
    coverSchemes: {
      immediate: true,
      handler(schemes) {
        this.$store.commit('globals/setScreenScheme', { owner: 'home', schemes })
      }
    }
  },
  methods: {
    prettyDuration,
    open() {
      if (this.isOpen) this.$eventBus.$emit('open-player')
      else this.$router.push(this.itemPath)
    },
    async chooseSleep(choice) {
      await this.$hapticsImpact()
      if (this.isPlaying) this.$eventBus.$emit('set-sleep-timer', choice)
      else {
        if (!choice && this.sleepTimer) this.$eventBus.$emit('set-sleep-timer', 0)
        this.pendingSleep = choice
      }
    },
    /** Shelves come without chapters, so the one item shown here is asked for in full. */
    async fetchChapters(id) {
      this.fetchedChapters = []
      if (!id || this.episode || this.item.isLocal || this.isOpen || !this.$store.state.networkConnected) return
      // Kept between visits to Home: the full details can run to a megabyte.
      const key = `${id} ${this.item.updatedAt}`
      if (lastChapters.key !== key) {
        const item = await this.$nativeHttp.get(`/api/items/${id}?expanded=1`).catch(() => null)
        if (!item) return
        lastChapters = { key, chapters: item.media?.chapters || [] }
      }
      if (this.item?.id === id) this.fetchedChapters = lastChapters.chapters
    }
  },
  beforeDestroy() {
    this.$store.commit('globals/setScreenScheme', { owner: 'home', schemes: null })
  }
}
</script>

<style>
.ns-hero {
  display: flex;
  flex-direction: column;
  /* Fills the screen, but never squeezes the controls: a short screen scrolls. */
  min-height: max(100%, 540px);
  background-color: rgb(var(--md-surface));
  color: rgb(var(--md-on-surface));
}
.ns-hero__cover {
  flex: 1 1 0;
  display: grid;
  place-items: center;
  min-height: 160px;
  padding: 20px 24px 0;
  position: relative;
}
.ns-hero__cover img {
  position: absolute;
  top: 20px;
  left: 50%;
  height: calc(100% - 20px);
  max-height: 340px;
  max-width: calc(100% - 48px);
  transform: translateX(-50%);
  border-radius: 48px;
  object-fit: cover;
}
.ns-hero__deck {
  flex: none;
  display: grid;
  gap: 18px;
  padding-bottom: 14px;
  background-color: rgb(var(--md-surface));
  color: rgb(var(--md-on-surface));
}

/* A phone on its side: cover on the left, everything you press on the right. */
@media (orientation: landscape) and (max-height: 520px) {
  .ns-hero {
    display: grid;
    grid-template: 56px 1fr / 34% 1fr;
    min-height: 100%;
    background: linear-gradient(90deg, rgb(var(--md-surface)) 34%, var(--ns-below) 34%);
  }
  .ns-hero__cover {
    grid-area: 1 / 1 / 3 / 2;
    padding: 0;
  }
  .ns-hero__cover img {
    top: 50%;
    height: auto;
    max-height: calc(100% - 32px);
    max-width: calc(100% - 32px);
    transform: translate(-50%, -50%);
  }
  .ns-hero > .ns-edge {
    grid-area: 1 / 2 / 2 / 3;
    --ns-below: transparent;
    margin: -4px 20px 0;
  }
  .ns-hero__deck {
    grid-area: 2 / 2 / 3 / 3;
    gap: 10px;
    align-content: space-between;
  }
}
</style>
