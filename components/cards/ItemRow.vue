<template>
  <article class="ns-item" :class="{ 'is-pressed': isPressed }" :style="isOpen ? fieldVars : null">
    <nuxt-link
      :to="itemPath"
      class="ns-item__link"
      draggable="false"
      @click.native.capture="clickLink"
      @pointerdown.native="onPressPointerDown"
      @pointermove.native="onPressPointerMove"
      @pointerup.native="onPressPointerUp"
      @pointercancel.native="onPressPointerCancel"
      @lostpointercapture.native="onPressLostCapture"
      @contextmenu.native="onPressContextMenu"
    >
      <img ref="card" :src="coverSrc" alt="" loading="lazy" decoding="async" draggable="false" />
      <div class="min-w-0">
        <h2 class="text-lg font-bold leading-snug line-clamp-2">{{ title }}</h2>
        <p v-if="author" class="mt-0.5 text-[0.9375rem] text-on-surface-variant truncate">{{ author }}</p>
        <ui-wave v-if="fraction > 0" :progress="fraction" :width="140" class="mt-1.5 block" />
        <p v-if="duration" class="mt-0.5 text-[0.9375rem] text-on-surface-variant">{{ progress && progress.isFinished ? $strings.LabelFinished : fraction > 0 ? $getString('LabelTimeLeft', [timeLeft]) : timeLeft }}</p>
      </div>
    </nuxt-link>
    <button type="button" class="ns-item__play ns-press" :aria-label="`${isPlaying ? $strings.ButtonPause : $strings.ButtonPlay}: ${title}`" @click="togglePlay">
      <ui-icon :name="isPlaying ? 'pause' : 'play_arrow'" fill :size="32" />
    </button>
    <slot />
  </article>
</template>

<script>
import coverColors from '@/mixins/coverColors'
import libraryPressInteraction from '@/mixins/libraryPressInteraction'
import playableEntity from '@/mixins/playableEntity'
import shelfEntityPeek from '@/mixins/shelfEntityPeek'
import { prettyDuration } from '@/utils/duration'

export default {
  mixins: [coverColors, playableEntity, libraryPressInteraction, shelfEntityPeek],
  props: {
    entity: { type: Object, required: true }
  },
  computed: {
    /** Only the open book is coloured, so only its cover is read. */
    coverColorUrl() {
      return this.isOpen ? this.coverSrc : null
    },
    timeLeft() {
      return prettyDuration(this.duration - this.currentTime)
    }
  },
  methods: {
    peekSource() {
      return { entityType: this.episode ? 'episode' : null, libraryItem: this.item, episode: this.episode, mediaProgress: this.progress }
    },
    peekCoverSrc() {
      return this.coverSrc
    },
    /** The click that follows a hold must not also open the book. */
    clickLink(event) {
      if (!this.onPressClick()) return
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }
}
</script>

<style>
.ns-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px 8px 8px;
  border-radius: 28px;
  background-color: rgb(var(--md-surface-container));
  color: rgb(var(--md-on-surface));
  transition: transform var(--motion-instant) var(--ease-night-out);
}
.ns-item.is-pressed {
  transform: scale(var(--press-scale));
}
.ns-item[style] {
  background-color: rgb(var(--md-surface));
}
.ns-item__link {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: 1;
  min-width: 0;
  user-select: none;
  -webkit-touch-callout: none;
}
.ns-item__link img {
  flex: none;
  width: 92px;
  height: 92px;
  border-radius: 20px;
  object-fit: cover;
}
.ns-item__play {
  display: grid;
  place-items: center;
  flex: none;
  width: 60px;
  height: 72px;
  border-radius: 28px;
  background-color: rgb(var(--md-surface-container-highest));
}
.ns-item[style] .ns-item__play {
  background-color: rgb(var(--md-primary));
  color: rgb(var(--md-on-primary));
}
</style>
