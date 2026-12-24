<template>
  <modals-modal v-model="show" sheet :title="currentFeed ? $strings.HeaderRSSFeedIsOpen : $strings.ButtonOpenFeed" :processing="processing">
    <div class="px-6 pt-2 grid gap-4">
      <template v-if="currentFeed">
        <div class="flex items-center gap-2">
          <ui-text-input v-model="fullFeedUrl" class="flex-1" readonly aria-label="RSS" />
          <ui-icon-btn :icon="linkCopied ? 'check' : 'content_copy'" :aria-label="$strings.ButtonCopy" @click="copyToClipboard(fullFeedUrl)" />
        </div>
        <dl v-if="currentFeed.meta" class="grid gap-3">
          <div><dt class="text-on-surface-variant">{{ $strings.LabelRSSFeedPreventIndexing }}</dt><dd class="font-semibold">{{ currentFeed.meta.preventIndexing ? $strings.ButtonYes : $strings.LabelNo }}</dd></div>
          <div v-if="currentFeed.meta.ownerName"><dt class="text-on-surface-variant">{{ $strings.LabelRSSFeedCustomOwnerName }}</dt><dd class="font-semibold">{{ currentFeed.meta.ownerName }}</dd></div>
          <div v-if="currentFeed.meta.ownerEmail"><dt class="text-on-surface-variant">{{ $strings.LabelRSSFeedCustomOwnerEmail }}</dt><dd class="font-semibold">{{ currentFeed.meta.ownerEmail }}</dd></div>
        </dl>
      </template>
      <template v-else>
        <div>
          <ui-text-input-with-label v-model="newFeedSlug" :label="$strings.LabelRSSFeedSlug" />
          <p class="mt-1 text-sm text-on-surface-variant break-all">{{ $getString('MessageFeedURLWillBe', [demoFeedUrl]) }}</p>
        </div>
        <modals-rssfeeds-rss-feed-metadata-builder v-model="metadataDetails" />
        <p v-if="isHttp" class="text-warning">{{ $strings.NoteRSSFeedPodcastAppsHttps }}</p>
        <p v-if="hasEpisodesWithoutPubDate" class="text-warning">{{ $strings.NoteRSSFeedPodcastAppsPubDate }}</p>
      </template>
      <template v-if="userIsAdminOrUp">
        <ui-btn v-if="currentFeed" color="error" class="w-full" @click="closeFeed">{{ $strings.ButtonCloseFeed }}</ui-btn>
        <ui-btn v-else color="filled" class="w-full" @click="openFeed">{{ $strings.ButtonOpenFeed }}</ui-btn>
      </template>
    </div>
  </modals-modal>
</template>

<script>
export default {
  data() {
    return {
      processing: false,
      newFeedSlug: null,
      currentFeed: null,
      metadataDetails: {
        preventIndexing: true,
        ownerName: '',
        ownerEmail: ''
      },
      linkCopied: false
    }
  },
  watch: {
    show: {
      immediate: true,
      handler(newVal) {
        if (newVal) {
          this.linkCopied = false
          this.init()
        }
      }
    }
  },
  computed: {
    show: {
      get() {
        return this.$store.state.globals.showRSSFeedOpenCloseModal
      },
      set(val) {
        this.$store.commit('globals/setShowRSSFeedOpenCloseModal', val)
      }
    },
    serverAddress() {
      return this.$store.getters['user/getServerAddress']
    },
    rssFeedEntity() {
      return this.$store.state.globals.rssFeedEntity || {}
    },
    entityId() {
      return this.rssFeedEntity.id
    },
    entityType() {
      return this.rssFeedEntity.type
    },
    entityFeed() {
      return this.rssFeedEntity.feed
    },
    hasEpisodesWithoutPubDate() {
      return !!this.rssFeedEntity.hasEpisodesWithoutPubDate
    },
    title() {
      return this.rssFeedEntity.name
    },
    userIsAdminOrUp() {
      return this.$store.getters['user/getIsAdminOrUp']
    },
    demoFeedUrl() {
      return `${this.serverAddress}/feed/${this.newFeedSlug}`
    },
    fullFeedUrl() {
      if (!this.currentFeed) return ''
      return `${this.serverAddress}${this.currentFeed.feedUrl}`
    },
    isHttp() {
      return !!this.serverAddress?.startsWith('http://')
    }
  },
  methods: {
    openFeed() {
      if (!this.newFeedSlug) {
        this.$toast.error('Must set a feed slug')
        return
      }

      const sanitized = this.$sanitizeSlug(this.newFeedSlug)
      if (this.newFeedSlug !== sanitized) {
        this.newFeedSlug = sanitized
        this.$toast.warning('Slug had to be modified - Run again')
        return
      }

      const payload = {
        serverAddress: this.serverAddress,
        slug: this.newFeedSlug,
        metadataDetails: this.metadataDetails
      }

      console.log('Payload', payload)
      this.$nativeHttp
        .post(`/api/feeds/${this.entityType}/${this.entityId}/open`, payload)
        .then((data) => {
          console.log('Opened RSS Feed', data)
          this.currentFeed = data.feed
        })
        .catch((error) => {
          console.error('Failed to open RSS Feed', error)
          const errorMsg = error.response ? error.response.data : null
          this.$toast.error(errorMsg || 'Failed to open RSS Feed')
        })
    },
    async copyToClipboard(str) {
      await this.$copyToClipboard(str)
      this.linkCopied = true
    },
    closeFeed() {
      this.processing = true
      this.$nativeHttp
        .post(`/api/feeds/${this.currentFeed.id}/close`)
        .then(() => {
          this.$toast.success(this.$strings.ToastRSSFeedCloseSuccess)
          this.show = false
        })
        .catch((error) => {
          console.error('Failed to close RSS feed', error)
          this.$toast.error(this.$strings.ToastRSSFeedCloseFailed)
        })
        .finally(() => {
          this.processing = false
        })
    },
    init() {
      if (!this.entityId) return
      this.newFeedSlug = this.entityId
      this.currentFeed = this.entityFeed
    }
  },
  mounted() {}
}
</script>
