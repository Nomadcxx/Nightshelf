<template>
  <ui-disclosure :title="$strings.HeaderAudioTracks" :count="tracks.length">
    <div v-for="track in tracks" :key="track.index" class="ns-row !min-h-[52px]">
      <span class="flex-1 min-w-0 break-words">{{ (track.metadata && track.metadata.filename) || track.title }}</span>
      <span class="tabular-nums text-on-surface-variant">{{ $secondsToTimestamp(track.duration) }}</span>
    </div>
  </ui-disclosure>
</template>

<script>
export default {
  props: {
    tracks: {
      type: Array,
      default: () => []
    },
    libraryItemId: String
  }
}
</script>
