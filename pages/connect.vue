<template>
  <div class="w-full h-full overflow-y-auto flex flex-col px-6">
    <div class="h-16 -mx-4 flex-none flex items-center"><ui-icon-btn icon="arrow_back" borderless :aria-label="$strings.ButtonBack" @click="$router.push('/')" /></div>
    <div class="w-full max-w-md mx-auto my-auto py-4">
      <img src="/logo.svg" alt="" class="h-20 w-20 mb-5" />
      <h1 class="mb-7"><app-wordmark class="h-14" /></h1>
      <connection-server-connect-form v-if="deviceData" />
    </div>
    <a href="https://github.com/Nomadcxx/Nightshelf" target="_blank" class="flex-none self-center flex items-center min-h-12 px-4 mb-2 underline underline-offset-4 text-on-surface-variant">{{ $strings.MessageFollowTheProjectOnGithub }}</a>
  </div>
</template>

<script>
export default {
  layout: 'blank',
  data() {
    return {
      deviceData: null
    }
  },
  methods: {
    async init() {
      await this.$store.dispatch('setupNetworkListener')
      this.deviceData = await this.$db.getDeviceData()
      this.$store.commit('setDeviceData', this.deviceData)
    }
  },
  mounted() {
    this.$store.commit('libraries/reset')
    this.$store.commit('setIsFirstLoad', true)
    this.init()
  }
}
</script>
