<template>
  <section class="rounded-3xl bg-surface-container p-5">
    <h2 class="ns-section-title">{{ $strings.HeaderStatsMinutesListeningChart }}</h2>
    <ol class="ns-week mt-4">
      <li v-for="day in week" :key="day.date" :aria-label="`${day.dayOfWeek}: ${day.minutes} ${$strings.LabelStatsMinutes}`">
        <span class="text-sm font-bold tabular-nums">{{ day.minutes || '' }}</span>
        <span class="ns-week__bar" :style="{ height: `${day.share * 132 + 6}px` }" :class="{ 'is-best': day.minutes && day.minutes === mostListenedDay }" />
        <span class="text-sm text-on-surface-variant">{{ day.dayOfWeek.slice(0, 3) }}</span>
      </li>
    </ol>
    <dl class="grid grid-cols-2 gap-x-4 gap-y-4 mt-6">
      <div v-for="fact in facts" :key="fact.label" class="flex flex-col-reverse"><dt class="text-on-surface-variant">{{ fact.label }}</dt><dd class="font-extrabold text-2xl">{{ fact.value }} <span class="text-base font-semibold">{{ fact.unit }}</span></dd></div>
    </dl>
  </section>
</template>

<script>
export default {
  props: {
    listeningStats: {
      type: Object,
      default: () => {}
    }
  },
  computed: {
    week() {
      const best = this.mostListenedDay || 1
      return this.last7Days.map((day) => {
        const minutes = this.getMinutesListeningForDate(day.date)
        return { ...day, minutes, share: minutes / best }
      })
    },
    facts() {
      const minutes = this.$strings.LabelStatsMinutes
      return [
        { label: this.$strings.LabelStatsWeekListening, value: this.$formatNumber(this.totalMinutesListeningThisWeek), unit: minutes },
        { label: this.$strings.LabelStatsDailyAverage, value: this.$formatNumber(this.averageMinutesPerDay), unit: minutes },
        { label: this.$strings.LabelStatsBestDay, value: this.$formatNumber(this.mostListenedDay), unit: minutes },
        { label: this.$strings.LabelStatsInARow, value: this.$formatNumber(this.daysInARow), unit: this.daysInARow === 1 ? this.$strings.LabelStatsDay : this.$strings.LabelStatsDays }
      ]
    },
    last7Days() {
      var days = []
      for (let i = 6; i >= 0; i--) {
        var _date = this.$addDaysToToday(i * -1)
        days.push({
          dayOfWeek: this.$formatJsDate(_date, 'EEEE'),
          date: this.$formatJsDate(_date, 'yyyy-MM-dd')
        })
      }
      return days
    },
    mostListenedDay() {
      return Math.max(...this.last7Days.map((day) => this.getMinutesListeningForDate(day.date)))
    },
    totalMinutesListeningThisWeek() {
      return this.last7Days.reduce((sum, day) => sum + this.getMinutesListeningForDate(day.date), 0)
    },
    averageMinutesPerDay() {
      return Math.round(this.totalMinutesListeningThisWeek / 7)
    },
    daysInARow() {
      var count = 0
      while (true) {
        const _date = this.$addDaysToToday(count * -1 - 1)
        const datestr = this.$formatJsDate(_date, 'yyyy-MM-dd')

        if (!this.listeningStatsDays[datestr] || this.listeningStatsDays[datestr] === 0) {
          // don't require listening today to count towards days in a row, but do count it if already listened today
          const today = this.$formatJsDate(new Date(), 'yyyy-MM-dd')
          if (this.listeningStatsDays[today]) {
            count++
          }

          return count
        }
        count++

        if (count > 9999) {
          console.error('Overflow protection')
          return 0
        }
      }
    },
    listeningStatsDays() {
      return this.listeningStats ? this.listeningStats.days || [] : []
    }
  },
  methods: {
    getMinutesListeningForDate(date) {
      if (!this.listeningStats || !this.listeningStats.days) return 0
      return Math.round((this.listeningStats.days[date] || 0) / 60)
    }
  }
}
</script>

<style>
.ns-week {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
  align-items: end;
  min-height: 190px;
}
.ns-week > li {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.ns-week__bar {
  width: 100%;
  max-width: 44px;
  border-radius: 12px;
  background-color: rgb(var(--md-primary-container));
}
.ns-week__bar.is-best {
  background-color: rgb(var(--md-primary));
}
</style>
