<template>
  <div class="px-3 pb-4">
    <ui-state-message v-if="viewState !== 'ready'" :state="viewState" :title-key="section === 'downloaded' ? 'MessageNoDownloads' : 'MessageNothingInProgress'" :body-key="section === 'downloaded' ? 'MessageNoDownloadsHint' : 'MessageNothingInProgressHint'" @retry="load" />
    <div class="grid grid-cols-1 gap-2 md:grid-cols-2">
      <cards-item-row v-for="entity in shownEntities" :key="keyOf(entity)" :entity="entity" />
    </div>
  </div>
</template>

<script>
import { resolveViewState } from '@/utils/appStates'
import { isInProgress } from '@/utils/inProgress'

/** The In progress and Downloaded parts of the library: short lists, shown as rows you can play from. */
export default {
  props: {
    section: { type: String, required: true }
  },
  data() {
    return {
      entities: [],
      /** Titles that had progress when the list was loaded; if it has gone since, it was discarded. */
      startedAtLoad: new Set(),
      loading: true,
      error: null,
      requestId: 0
    }
  },
  computed: {
    libraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    online() {
      return !!this.$store.state.user.user && this.$store.state.networkConnected
    },
    viewState() {
      return resolveViewState({ isLoading: this.loading, error: this.error, isOffline: !!this.error && !this.$store.state.networkConnected, itemCount: this.shownEntities.length })
    },
    /** Kept in step with progress, so a title leaves as soon as it is removed, discarded or finished. */
    shownEntities() {
      if (this.section === 'downloaded') return this.entities
      const { removedFromProgress } = this.$store.state.globals
      return this.entities.filter((entity) => {
        const progress = this.$store.getters['globals/progressOf'](entity)
        if (!progress) return !this.startedAtLoad.has(this.keyOf(entity))
        // The list is newer than what the app knows of this title, so believe the list.
        if (entity.progressLastUpdate > progress.lastUpdate) return true
        return isInProgress(progress, removedFromProgress)
      })
    }
  },
  watch: {
    section: 'load',
    libraryId: 'load',
    online: 'load',
    'shownEntities.length': 'emitTotal'
  },
  methods: {
    keyOf(entity) {
      return entity.recentEpisode?.id || entity.id
    },
    emitTotal() {
      this.$eventBus.$emit('bookshelf-total-entities', this.shownEntities.length)
    },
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
        // Removed titles are in the answer too, and newest first, so a short limit would crowd out the rest.
        const payload = await this.$nativeHttp.get('/api/me/items-in-progress?limit=1000').catch((failure) => {
          error = failure
          return null
        })
        const localByServerId = new Map(localItems.map((item) => [item.libraryItemId, item]))
        entities = (payload?.libraryItems || []).filter((item) => !this.libraryId || item.libraryId === this.libraryId).map((item) => ({ ...item, localLibraryItem: localByServerId.get(item.id) || null }))
      }
      if (requestId !== this.requestId) return
      this.startedAtLoad = new Set(entities.filter((entity) => this.$store.getters['globals/progressOf'](entity)).map(this.keyOf))
      this.entities = entities
      this.error = error
      this.loading = false
      this.emitTotal()
    }
  },
  mounted() {
    this.$eventBus.$on('new-local-library-item', this.load)
    this.$eventBus.$on('local-library-item-removed', this.load)
    this.load()
  },
  beforeDestroy() {
    this.requestId++
    this.$eventBus.$off('new-local-library-item', this.load)
    this.$eventBus.$off('local-library-item-removed', this.load)
  }
}
</script>
