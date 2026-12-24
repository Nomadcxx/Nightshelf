<template>
  <div class="w-full h-full overflow-y-auto px-3 pb-6">
    <h1 class="ns-title text-[2rem] px-3 pt-6 pb-4">{{ $strings.ButtonMore }}</h1>

    <div class="ns-group mb-4">
      <div v-if="serverConnectionConfig" class="ns-row !py-4">
        <ui-icon name="person" />
        <div class="min-w-0 flex-1">
          <p class="font-bold truncate">{{ username }}</p>
          <p class="text-sm text-on-surface-variant break-all">{{ serverConnectionConfig.address }}</p>
          <p v-if="serverVersion" class="text-sm text-on-surface-variant">v{{ serverVersion }}</p>
        </div>
        <widgets-connection-indicator />
      </div>
      <nuxt-link v-else to="/connect" class="ns-row ns-press"><ui-icon name="login" /><span class="flex-1">{{ $strings.ButtonConnectToServer }}</span><ui-icon name="chevron_right" /></nuxt-link>
    </div>

    <div v-for="(group, index) in groups" :key="index" class="ns-group mb-4">
      <template v-for="item in group">
        <nuxt-link v-if="item.to" :key="item.text" :to="item.to" class="ns-row ns-press"><ui-icon :name="item.icon" /><span class="flex-1 min-w-0">{{ item.text }}</span><ui-icon name="chevron_right" class="text-on-surface-variant" /></nuxt-link>
        <button v-else :key="item.text" type="button" class="ns-row ns-press" @click="run(item.action)"><ui-icon :name="item.icon" /><span class="flex-1 min-w-0">{{ item.text }}</span></button>
      </template>
    </div>

    <p class="px-3 text-sm text-on-surface-variant">Nightshelf v{{ $config.version }}</p>
  </div>
</template>

<script>
export default {
  computed: {
    serverConnectionConfig() {
      return this.$store.state.user.serverConnectionConfig
    },
    username() {
      return this.$store.state.user.user?.username || ''
    },
    serverVersion() {
      return this.$store.state.serverSettings?.version
    },
    groups() {
      const connected = !!this.serverConnectionConfig
      const { $strings } = this
      const you = []
      if (connected) {
        if (this.$store.state.libraries.libraries.length > 1) you.push({ icon: 'collections_bookmark', text: $strings.HeaderLibraries, action: 'switchLibrary' })
        you.push({ icon: 'equalizer', text: $strings.ButtonUserStats, to: '/stats' }, { icon: 'person', text: $strings.HeaderAccount, to: '/account' })
      }
      const app = [{ icon: 'settings', text: $strings.HeaderSettings, to: '/settings' }]
      if (this.$platform !== 'ios') app.push({ icon: 'folder', text: $strings.ButtonLocalMedia, to: '/localMedia/folders' })
      app.push({ icon: 'bug_report', text: $strings.ButtonLogs, to: '/logs' })
      const server = connected
        ? [
            { icon: 'language', text: $strings.ButtonGoToWebClient, action: 'openWebClient' },
            { icon: 'login', text: $strings.ButtonSwitchServerUser, action: 'logout' }
          ]
        : []
      return [you, app, server].filter((group) => group.length)
    }
  },
  methods: {
    async run(action) {
      await this.$hapticsImpact()
      if (action === 'switchLibrary') this.$store.commit('libraries/setShowModal', true)
      else if (action === 'openWebClient') await this.$store.dispatch('user/openWebClient', `/library/${this.$store.state.libraries.currentLibraryId}`)
      else if (action === 'logout') {
        await this.$store.dispatch('user/logout')
        this.$router.push('/connect')
      }
    }
  }
}
</script>
