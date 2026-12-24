<template>
  <div class="w-full h-full overflow-y-auto px-3 pt-2 pb-6">
    <dl class="ns-group">
      <div class="px-5 py-4"><dt class="text-on-surface-variant">{{ $strings.LabelHost }}</dt><dd class="font-semibold break-all">{{ serverAddress }}</dd></div>
      <div class="px-5 py-4"><dt class="text-on-surface-variant">{{ $strings.LabelUsername }}</dt><dd class="font-semibold">{{ username }}</dd></div>
      <div v-if="serverVersion" class="px-5 py-4"><dt class="text-on-surface-variant">{{ $strings.LabelServerVersion }}</dt><dd class="font-semibold">{{ serverVersion }}</dd></div>
    </dl>
    <ui-btn class="w-full mt-4" @click="logout"><ui-icon name="logout" :size="24" />{{ $strings.ButtonSwitchServerUser }}</ui-btn>
    <p class="mt-6 px-3 text-on-surface-variant">{{ $strings.MessageReportBugsAndContribute }} <a class="underline underline-offset-4" href="https://github.com/Nomadcxx/Nightshelf" target="_blank">GitHub</a></p>
  </div>
</template>

<script>
export default {
  asyncData({ redirect, store }) {
    if (!store.state.socketConnected) {
      return redirect('/connect')
    }
    return {}
  },
  data() {
    return {}
  },
  computed: {
    username() {
      if (!this.user) return ''
      return this.user.username
    },
    user() {
      return this.$store.state.user.user
    },
    serverConnectionConfig() {
      return this.$store.state.user.serverConnectionConfig || {}
    },
    serverAddress() {
      return this.serverConnectionConfig.address
    },
    serverVersion() {
      // Saved in server connection config after 0.9.81
      return this.serverConnectionConfig.version
    }
  },
  methods: {
    async logout() {
      await this.$hapticsImpact()
      await this.$store.dispatch('user/logout')
      this.$router.push('/connect')
    }
  },
  mounted() {}
}
</script>
