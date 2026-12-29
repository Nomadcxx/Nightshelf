<template>
  <div class="w-full h-full" :style="colors">
    <home-resume-hero v-if="heroEntity" :entity="heroEntity" />
    <h1 v-else class="ns-title text-[2rem] px-6 pt-6 pb-2">{{ currentLibraryName || $strings.ButtonHome }}</h1>

    <p v-if="attemptingConnection" class="flex items-center gap-3 px-6 py-3 text-on-surface-variant" role="status"><widgets-spinner-icon />{{ $strings.MessageAttemptingServerConnection }}</p>

    <div v-if="!shelves.length && !attemptingConnection">
      <ui-loading-indicator v-if="isLoading" class="mt-16" :text="$strings.MessageLoading" />
      <div v-else class="flex flex-col items-center gap-4 px-8 py-16 text-center">
        <p class="text-lg text-on-surface-variant">{{ user ? $strings.MessageBookshelfEmpty : $strings.MessageAudiobookshelfServerNotConnected }}</p>
        <ui-btn v-if="!user" color="filled" @click="$router.push('/connect')">{{ $strings.ButtonConnect }}</ui-btn>
      </div>
    </div>

    <div class="pb-4">
      <bookshelf-shelf v-for="shelf in displayedShelves" :key="shelf.id" :shelf-id="shelf.id" :label="getShelfLabel(shelf)" :entities="shelfEntities(shelf)" :type="shelf.type" />
    </div>
  </div>
</template>

<script>
import { schemeVars } from '@/utils/coverScheme'
import { CONTINUE_SHELVES } from '@/utils/inProgress'

export default {
  props: {},
  data() {
    return {
      shelves: [],
      isFirstNetworkConnection: true,
      lastServerFetch: 0,
      lastServerFetchLibraryId: null,
      lastLocalFetch: 0,
      localLibraryItems: [],
      isLoading: false
    }
  },
  watch: {
    openEntity: {
      immediate: true,
      handler(entity) {
        this.$store.commit('setHomeShowsPlayer', !!entity)
      }
    },
    networkConnected(newVal) {
      // Update shelves when network connect status changes
      console.log(`[categories] Network changed to ${newVal} - fetch categories. ${this.lastServerFetch}/${this.lastLocalFetch}`)

      if (newVal) {
        // Fetch right away the first time network connects
        if (this.isFirstNetworkConnection) {
          this.isFirstNetworkConnection = false
          console.log(`[categories] networkConnected true first network connection. lastServerFetch=${this.lastServerFetch}`)
          this.fetchCategories()
          return
        }

        setTimeout(() => {
          // Using timeout because making this fetch as soon as network gets connected will often fail on Android
          console.log(`[categories] networkConnected true so fetching categories. lastServerFetch=${this.lastServerFetch}`)
          this.fetchCategories()
        }, 4000)
      } else {
        console.log(`[categories] networkConnected false so fetching categories`)
        this.fetchCategories()
      }
    },
    user(newVal, oldVal) {
      if ((newVal && !oldVal) || (!newVal && oldVal)) {
        console.log(`[categories] user changed so fetching categories`)
        this.fetchCategories()
      }
    }
  },
  computed: {
    /** The shelves below the book carry on in its colours. */
    colors() {
      return this.heroEntity ? schemeVars(this.$store.getters['globals/screenScheme']) : null
    },
    user() {
      return this.$store.state.user.user
    },
    networkConnected() {
      return this.$store.state.networkConnected
    },
    isIos() {
      return this.$platform === 'ios'
    },
    currentLibraryName() {
      return this.$store.getters['libraries/getCurrentLibraryName']
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    currentLibraryMediaType() {
      return this.$store.getters['libraries/getCurrentLibraryMediaType']
    },
    currentLibraryIsPodcast() {
      return this.currentLibraryMediaType === 'podcast'
    },
    currentShelves() {
      return this.$store.getters['globals/withoutRemoved'](this.shelves)
    },
    displayedShelves() {
      // The hero consumes the first item of the continue shelf, so with exactly
      // one thing in progress that shelf is left with nothing. Rendering it
      // anyway produces a heading over empty space, which reads as a failed
      // load rather than as an empty state.
      return this.currentShelves.filter((shelf) => this.shelfEntities(shelf).length > 0)
    },
    /** The server's own idea of what is in progress, or the device's when offline. */
    continueShelf() {
      return this.currentShelves.find((shelf) => CONTINUE_SHELVES.includes(shelf.id) && shelf.entities.length) || null
    },
    /** What is open in the player, in the shape shelves use. */
    openEntity() {
      const session = this.$store.state.currentPlaybackSession
      if (!session) return null
      const item = session.libraryItem ? { ...session.libraryItem, localLibraryItem: session.localLibraryItem || null } : session.localLibraryItem && { ...session.localLibraryItem, isLocal: true }
      if (!item) return null
      const episodeId = session.libraryItem ? session.episodeId : session.localEpisodeId
      return episodeId ? { ...item, recentEpisode: { id: episodeId, title: session.displayTitle, duration: session.duration } } : item
    },
    heroEntity() {
      return this.openEntity || this.continueShelf?.entities?.[0] || null
    },
    attemptingConnection() {
      return this.$store.state.attemptingConnection
    },
    localMediaProgress() {
      return this.$store.state.globals.localMediaProgress
    }
  },
  methods: {
    /** The hero's own item is left out of the continue shelf, so no cover appears twice. */
    shelfEntities(shelf) {
      if (shelf !== this.continueShelf || !this.heroEntity) return shelf.entities
      const key = (entity) => entity.recentEpisode?.id || entity.id
      return shelf.entities.filter((entity) => key(entity) !== key(this.heroEntity))
    },
    getShelfLabel(shelf) {
      if (shelf.labelStringKey && this.$strings[shelf.labelStringKey]) return this.$strings[shelf.labelStringKey]
      return shelf.label
    },
    getLocalMediaItemCategories() {
      const localMedia = this.localLibraryItems
      if (!localMedia?.length) return []

      const categories = []
      const books = []
      const podcasts = []
      const booksContinueListening = []
      const podcastEpisodesContinueListening = []
      localMedia.forEach((item) => {
        if (item.mediaType == 'book') {
          item.progress = this.$store.getters['globals/getLocalMediaProgressById'](item.id)
          if (item.progress && !item.progress.isFinished && item.progress.progress > 0) booksContinueListening.push(item)
          books.push(item)
        } else if (item.mediaType == 'podcast') {
          const podcastEpisodeItemCloner = { ...item }
          item.media.episodes = item.media.episodes.map((ep) => {
            ep.progress = this.$store.getters['globals/getLocalMediaProgressById'](item.id, ep.id)
            if (ep.progress && !ep.progress.isFinished && ep.progress.progress > 0) {
              podcastEpisodesContinueListening.push({
                ...podcastEpisodeItemCloner,
                recentEpisode: ep
              })
            }
            return ep
          })
          podcasts.push(item)
        }
      })

      // Local continue listening shelves, only shown offline
      if (booksContinueListening.length) {
        categories.push({
          id: 'local-books-continue',
          label: this.$strings.LabelContinueBooks,
          type: 'book',
          localOnly: true,
          entities: booksContinueListening.sort((a, b) => {
            if (a.progress && b.progress) {
              return b.progress.lastUpdate > a.progress.lastUpdate ? 1 : -1
            }
            return 0
          })
        })
      }
      if (podcastEpisodesContinueListening.length) {
        categories.push({
          id: 'local-episodes-continue',
          label: this.$strings.LabelContinueEpisodes,
          type: 'episode',
          localOnly: true,
          entities: podcastEpisodesContinueListening.sort((a, b) => {
            if (a.recentEpisode.progress && b.recentEpisode.progress) {
              return b.recentEpisode.progress.lastUpdate > a.recentEpisode.progress.lastUpdate ? 1 : -1
            }
            return 0
          })
        })
      }

      // Local books and local podcast shelves
      if (books.length) {
        categories.push({
          id: 'local-books',
          label: this.$strings.LabelLocalBooks,
          type: 'book',
          entities: books.sort((a, b) => {
            if (a.progress && a.progress.isFinished) return 1
            else if (b.progress && b.progress.isFinished) return -1
            else if (a.progress && b.progress) {
              return b.progress.lastUpdate > a.progress.lastUpdate ? 1 : -1
            }
            return 0
          })
        })
      }
      if (podcasts.length) {
        categories.push({
          id: 'local-podcasts',
          label: this.$strings.LabelLocalPodcasts,
          type: 'podcast',
          entities: podcasts
        })
      }

      return categories
    },
    async fetchCategories() {
      console.log(`[categories] fetchCategories networkConnected=${this.networkConnected}, lastServerFetch=${this.lastServerFetch}, lastLocalFetch=${this.lastLocalFetch}`)

      // TODO: Find a better way to keep the shelf up-to-date with local vs server library because this is a disaster
      const isConnectedToServerWithInternet = this.user && this.currentLibraryId && this.networkConnected
      if (isConnectedToServerWithInternet) {
        if (this.lastServerFetch && Date.now() - this.lastServerFetch < 5000 && this.lastServerFetchLibraryId == this.currentLibraryId) {
          console.log(`[categories] fetchCategories server fetch was ${Date.now() - this.lastServerFetch}ms ago so not doing it.`)
          return
        } else {
          console.log(`[categories] fetchCategories fetching from server. Last was ${this.lastServerFetch ? Date.now() - this.lastServerFetch + 'ms' : 'Never'} ago. lastServerFetchLibraryId=${this.lastServerFetchLibraryId} and currentLibraryId=${this.currentLibraryId}`)
          this.lastServerFetchLibraryId = this.currentLibraryId
          this.lastServerFetch = Date.now()
          this.lastLocalFetch = 0
        }
      } else {
        if (this.lastLocalFetch && Date.now() - this.lastLocalFetch < 5000) {
          console.log(`[categories] fetchCategories local fetch was ${Date.now() - this.lastLocalFetch}ms ago so not doing it.`)
          return
        } else {
          console.log(`[categories] fetchCategories fetching from local. Last was ${this.lastLocalFetch ? Date.now() - this.lastLocalFetch + 'ms' : 'Never'} ago`)
          this.lastServerFetchLibraryId = null
          this.lastServerFetch = 0
          this.lastLocalFetch = Date.now()
        }
      }

      this.isLoading = true

      // Set local library items first
      this.localLibraryItems = await this.$db.getLocalLibraryItems()
      const localCategories = this.getLocalMediaItemCategories()
      this.shelves = localCategories
      console.log('[categories] Local shelves set', this.shelves.length, this.lastLocalFetch)

      if (isConnectedToServerWithInternet) {
        const categories = await this.$nativeHttp.get(`/api/libraries/${this.currentLibraryId}/personalized?minified=1&include=rssfeed,numEpisodesIncomplete`, { connectTimeout: 10000 }).catch((error) => {
          console.error('[categories] Failed to fetch categories', error)
          return []
        })
        if (!categories.length) {
          // Failed to load categories so use local shelves
          console.warn(`[categories] Failed to get server categories so using local categories`)
          this.lastServerFetch = 0
          this.lastLocalFetch = Date.now()
          this.isLoading = false
          console.log('[categories] Local shelves set from failure', this.shelves.length, this.lastLocalFetch)
          return
        }

        this.shelves = categories.map((cat) => {
          if (cat.type == 'book' || cat.type == 'podcast' || cat.type == 'episode') {
            // Map localLibraryItem to entities
            cat.entities = cat.entities.map((entity) => {
              const localLibraryItem = this.localLibraryItems.find((lli) => {
                return lli.libraryItemId == entity.id
              })
              if (localLibraryItem) {
                entity.localLibraryItem = localLibraryItem
              }
              return entity
            })
          }
          return cat
        })

        // Only add the local shelf with the same media type
        const localShelves = localCategories.filter((cat) => cat.type === this.currentLibraryMediaType && !cat.localOnly)
        this.shelves.push(...localShelves)
        console.log('[categories] Server shelves set', this.shelves.length, this.lastServerFetch)
      }

      this.isLoading = false
    },
    libraryChanged() {
      if (this.currentLibraryId) {
        console.log(`[categories] libraryChanged so fetching categories`)
        this.fetchCategories()
      }
    },
    localLibraryItemRemoved(id) {
      this.shelves = this.shelves.map((shelf) => ({ ...shelf, entities: shelf.entities.filter((entity) => entity.id !== id) }))
    },
    initListeners() {
      this.$eventBus.$on('local-library-item-removed', this.localLibraryItemRemoved)
      this.$eventBus.$on('library-changed', this.libraryChanged)
    },
    removeListeners() {
      this.$eventBus.$off('local-library-item-removed', this.localLibraryItemRemoved)
      this.$eventBus.$off('library-changed', this.libraryChanged)
    }
  },
  async mounted() {
    if (this.$route.query.error) {
      this.$toast.error(this.$route.query.error)
    }

    this.initListeners()
    await this.$store.dispatch('globals/loadLocalMediaProgress')
    console.log(`[categories] mounted so fetching categories`)
    this.fetchCategories()
  },
  beforeDestroy() {
    this.$store.commit('setHomeShowsPlayer', false)
    this.removeListeners()
  }
}
</script>
