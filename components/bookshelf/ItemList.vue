<template>
  <div class="px-3 pb-4">
    <ui-state-message v-if="viewState !== 'ready'" :state="viewState" :title-key="section === 'downloaded' ? 'MessageNoDownloads' : 'MessageNothingInProgress'" :body-key="section === 'downloaded' ? 'MessageNoDownloadsHint' : 'MessageNothingInProgressHint'" @retry="load" />
    <div class="grid gap-2 md:grid-cols-2">
      <cards-item-row v-for="entity in entities" :key="entity.recentEpisode ? entity.recentEpisode.id : entity.id" :entity="entity" />
    </div>
  </div>
</template>

<script>
import { resolveViewState } from '@/utils/appStates'

/** The In progress and Downloaded parts of the library: short lists, shown as rows you can play from. */
export default {
  props: {
    section: { type: String, required: true }
  },
  data() {
    return { entities: [], loading: true, error: null, requestId: 0 }
  },
  computed: {
    libraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    online() {
      return !!this.$store.state.user.user && this.$store.state.networkConnected
    },
    viewState() {
      return resolveViewState({ isLoading: this.loading, error: this.error, isOffline: !!this.error && !this.$store.state.networkConnected, itemCount: this.entities.length })
    }
  },
  watch: {
    section: 'load',
    libraryId: 'load',
    online: 'load'
  },
  methods: {
    localInProgress(localItems) {
      const found = []
      for (const item of localItems) {
        const candidates = item.mediaType === 'podcast' ? item.media.episodes.map((episode) => ({ ...item, recentEpisode: episode })) : [item]
        for (const entity of candidates) {
          const progress = this.$store.getters['globals/getLocalMediaProgressById'](item.id, entity.recentEpisode?.id)
          if (progress && !progress.isFinished && progress.progress > 0) found.push({ entity, at: progress.lastUpdate })
        }
      }
      return found.sort((a, b) => b.at - a.at).map((entry) => entry.entity)
    },
    async load() {
      const requestId = ++this.requestId
      this.loading = true
      this.error = null
      const localItems = (await this.$db.getLocalLibraryItems()) || []
      let entities = []
      let error = null
      if (this.section === 'downloaded') entities = localItems
      else if (!this.online) entities = this.localInProgress(localItems)
      else {
        const payload = await this.$nativeHttp.get('/api/me/items-in-progress?limit=100').catch((failure) => {
          error = failure
          return null
        })
        const localByServerId = new Map(localItems.map((item) => [item.libraryItemId, item]))
        entities = (payload?.libraryItems || []).filter((item) => !this.libraryId || item.libraryId === this.libraryId).map((item) => ({ ...item, localLibraryItem: localByServerId.get(item.id) || null }))
      }
      if (requestId !== this.requestId) return
      this.entities = entities
      this.error = error
      this.loading = false
      this.$eventBus.$emit('bookshelf-total-entities', entities.length)
    }
  },
  mounted() {
    this.$eventBus.$on('new-local-library-item', this.load)
    this.load()
  },
  beforeDestroy() {
    this.requestId++
    this.$eventBus.$off('new-local-library-item', this.load)
  }
}
</script>
