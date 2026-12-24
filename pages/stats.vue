<template>
  <div class="w-full h-full overflow-y-auto px-3 pt-2 pb-6 grid grid-cols-1 gap-3 content-start">
    <stats-year-in-review-banner v-if="showYearInReviewBanner" />

    <dl class="grid grid-cols-3 gap-1 rounded-3xl overflow-hidden">
      <div v-for="stat in totals" :key="stat.label" class="flex flex-col-reverse justify-end bg-surface-container p-4"><dt class="text-[0.9375rem] leading-snug text-on-surface-variant">{{ stat.label }}</dt><dd class="ns-title text-3xl">{{ stat.value }}</dd></div>
    </dl>

    <stats-daily-listening-chart :listening-stats="listeningStats" />

    <section>
      <h2 class="ns-section-title px-3 pt-3 pb-2">{{ $strings.HeaderStatsRecentSessions }}</h2>
      <p v-if="!mostRecentListeningSessions.length" class="px-3">{{ $strings.MessageNoListeningSessions }}</p>
      <div v-else class="ns-group">
        <div v-for="item in mostRecentListeningSessions" :key="item.id" class="ns-row !min-h-16">
          <span class="flex-1 min-w-0"><span class="block truncate font-semibold">{{ shortTitle(item.mediaMetadata && item.mediaMetadata.title) }}</span><span class="block text-sm text-on-surface-variant">{{ $dateDistanceFromNow(item.updatedAt) }}</span></span>
          <span class="flex-none font-bold">{{ $elapsedPretty(item.timeListening) }}</span>
        </div>
      </div>
    </section>

    <stats-year-in-review-banner v-if="!showYearInReviewBanner" />
  </div>
</template>

<script>
import { shortTitle } from '@/utils/bookTitle'

export default {
  data() {
    return {
      listeningStats: null,
      windowWidth: 0,
      showYearInReviewBanner: false
    }
  },
  watch: {
    currentLibraryId(newVal) {
      if (newVal) {
        this.init()
      }
    }
  },
  computed: {
    totals() {
      return [
        { label: this.$strings.LabelStatsItemsFinished, value: this.$formatNumber(this.userItemsFinished.length) },
        { label: this.$strings.LabelStatsDaysListened, value: this.$formatNumber(this.totalDaysListened) },
        { label: this.$strings.LabelStatsMinutesListening, value: this.$formatNumber(this.totalMinutesListening) }
      ]
    },
    user() {
      return this.$store.state.user.user
    },
    username() {
      return this.user ? this.user.username : ''
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    userMediaProgress() {
      return this.user ? this.user.mediaProgress : []
    },
    userItemsFinished() {
      return this.userMediaProgress.filter((lip) => !!lip.isFinished)
    },
    mostRecentListeningSessions() {
      if (!this.listeningStats) return []
      return this.listeningStats.recentSessions || []
    },
    totalMinutesListening() {
      if (!this.listeningStats) return 0
      return Math.round(this.listeningStats.totalTime / 60)
    },
    totalDaysListened() {
      if (!this.listeningStats) return 0
      return Object.values(this.listeningStats.days).length
    }
  },
  methods: {
    shortTitle,
    async init() {
      this.listeningStats = await this.$nativeHttp.get(`/api/me/listening-stats`).catch((err) => {
        console.error('Failed to load listening sesions', err)
        return []
      })

      let month = new Date().getMonth()
      // January and December show year in review banner
      if (month === 11 || month === 0) {
        this.showYearInReviewBanner = true
      }
    }
  },
  mounted() {
    this.init()
  }
}
</script>
