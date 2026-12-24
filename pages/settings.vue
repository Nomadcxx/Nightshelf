<template>
  <div class="w-full h-full px-3 pt-2 pb-6 overflow-y-auto">
    <section class="mb-6">
      <h2 class="ns-section-title px-3 mb-2">{{ $strings.HeaderUserInterfaceSettings || "Appearance" }}</h2>
      <div class="ns-group">
        <ui-setting-select :label="$strings.LabelTheme" :value="themeOption" @click="showThemeOptions" />
        <div class="px-5 py-3">
          <p class="font-semibold mb-2">{{ $strings.LabelDefaultLibraryView }}</p>
          <div class="ns-segments"><button v-for="option in libraryViewModeOptions" :key="option.value" type="button" class="ns-press" :aria-pressed="option.value === libraryViewMode ? 'true' : 'false'" @click="setLibraryViewMode(option.value)">{{ option.label }}</button></div>
        </div>
        <ui-setting-switch v-if="!isiOS" :value="lockCurrentOrientation" :label="$strings.LabelLockOrientation" @input="toggleLockOrientation" />
        <ui-setting-select :label="$strings.LabelHapticFeedback" :value="hapticFeedbackOption" @click="showHapticFeedbackOptions" />
        <ui-setting-select :label="$strings.LabelMotionAndEffects" :value="motionPreferenceOption" @click="showMotionPreferenceOptions" />
      </div>
    </section>
    <section class="mb-6">
      <h2 class="ns-section-title px-3 mb-2">{{ $strings.HeaderPlaybackSettings || "Playback" }}</h2>
      <div class="ns-group">
        <ui-setting-select :label="$strings.LabelJumpBackwardsTime" :value="jumpBackwardsOption" @click="showJumpBackwardsOptions" />
        <ui-setting-select :label="$strings.LabelJumpForwardsTime" :value="jumpForwardOption" @click="showJumpForwardOptions" />
        <ui-setting-switch v-model="settings.disableAutoRewind" :label="$strings.LabelDisableAutoRewind" @input="saveSettings" />
        <ui-setting-switch v-if="!isiOS" v-model="settings.enableMp3IndexSeeking" :label="$strings.LabelEnableMp3IndexSeeking" @info="showConfirmMp3IndexSeeking" @input="saveSettings" />
        <ui-setting-switch v-model="settings.allowSeekingOnMediaControls" :label="$strings.LabelAllowSeekingOnMediaControls" @input="saveSettings" />
      </div>
    </section>
    <section class="mb-6">
      <h2 class="ns-section-title px-3 mb-2">{{ $strings.LabelSleepTimer }}</h2>
      <div class="ns-group">
        <ui-setting-switch v-if="!isiOS" v-model="settings.disableShakeToResetSleepTimer" :label="$strings.LabelDisableShakeToReset" @info="showInfo('disableShakeToResetSleepTimer')" @input="saveSettings" />
        <ui-setting-select v-if="!isiOS && !settings.disableShakeToResetSleepTimer" :label="$strings.LabelShakeSensitivity" :value="shakeSensitivityOption" @click="showShakeSensitivityOptions" />
        <ui-setting-switch v-model="settings.disableSleepTimerFadeOut" :label="$strings.LabelDisableAudioFadeOut" @info="showInfo('disableSleepTimerFadeOut')" @input="saveSettings" />
        <ui-setting-switch v-if="!isiOS" v-model="settings.disableSleepTimerResetFeedback" :label="$strings.LabelDisableVibrateOnReset" @info="showInfo('disableSleepTimerResetFeedback')" @input="saveSettings" />
        <ui-setting-switch v-if="!isiOS" v-model="settings.enableSleepTimerAlmostDoneChime" :label="$strings.LabelSleepTimerAlmostDoneChime" @info="showInfo('enableSleepTimerAlmostDoneChime')" @input="saveSettings" />
        <ui-setting-switch v-if="!isiOS" v-model="settings.autoSleepTimer" :label="$strings.LabelAutoSleepTimer" @info="showInfo('autoSleepTimer')" @input="saveSettings" />
        <label v-if="settings.autoSleepTimer" class="ns-row !min-h-16"><span class="flex-1 font-semibold">{{ $strings.LabelStartTime }}</span><ui-text-input v-model="settings.autoSleepTimerStartTime" type="time" class="w-32 flex-none" @input="autoSleepTimerTimeUpdated" /></label>
        <label v-if="settings.autoSleepTimer" class="ns-row !min-h-16"><span class="flex-1 font-semibold">{{ $strings.LabelEndTime }}</span><ui-text-input v-model="settings.autoSleepTimerEndTime" type="time" class="w-32 flex-none" @input="autoSleepTimerTimeUpdated" /></label>
        <ui-setting-select v-if="settings.autoSleepTimer" :label="$strings.LabelSleepTimer" :value="sleepTimerLengthOption" @click="showSleepTimerOptions" />
        <ui-setting-switch v-if="settings.autoSleepTimer" v-model="settings.autoSleepTimerAutoRewind" :label="$strings.LabelAutoSleepTimerAutoRewind" @info="showInfo('autoSleepTimerAutoRewind')" @input="saveSettings" />
        <ui-setting-select v-if="settings.autoSleepTimerAutoRewind" :label="$strings.LabelAutoRewindTime" :value="autoSleepTimerRewindLengthOption" @click="showAutoSleepTimerRewindOptions" />
      </div>
    </section>
    <section class="mb-6">
      <h2 class="ns-section-title px-3 mb-2">{{ $strings.HeaderDataSettings || "Data" }}</h2>
      <div class="ns-group">
        <ui-setting-select :label="$strings.LabelDownloadUsingCellular" :value="downloadUsingCellularOption" @click="showDownloadUsingCellularOptions" />
        <ui-setting-select :label="$strings.LabelStreamingUsingCellular" :value="streamingUsingCellularOption" @click="showStreamingUsingCellularOptions" />
      </div>
    </section>
    <section v-if="!isiOS" class="mb-6">
      <h2 class="ns-section-title px-3 mb-2">Android Auto</h2>
      <div class="ns-group">
        <label class="ns-row !min-h-16"><span class="flex-1 font-semibold">{{ $strings.LabelAndroidAutoBrowseLimitForGrouping }}</span><ui-text-input v-model="settings.androidAutoBrowseLimitForGrouping" type="number" class="w-32 flex-none" @input="androidAutoBrowseLimitForGroupingUpdated" /></label>
        <ui-setting-select :label="$strings.LabelAndroidAutoBrowseSeriesSequenceOrder" :value="androidAutoBrowseSeriesSequenceOrderOption" @click="showAndroidAutoBrowseSeriesSequenceOrderOptions" />
      </div>
    </section>

    <div v-show="loading" class="fixed inset-0 flex items-center justify-center z-10"><ui-loading-indicator /></div>
    <modals-dialog v-model="showMoreMenuDialog" :title="moreMenuTitle" :items="moreMenuItems" :selected="moreMenuSelected" @action="clickMenuAction" />
    <modals-sleep-timer-length-modal v-model="showSleepTimerLengthModal" @change="sleepTimerLengthModalSelection" />
    <modals-auto-sleep-timer-rewind-length-modal v-model="showAutoSleepTimerRewindLengthModal" @change="showAutoSleepTimerRewindLengthModalSelection" />
  </div>
</template>

<script>
import { Dialog } from '@capacitor/dialog'
import jumpLabelMixin from '@/mixins/jumpLabel'
import { THEMES, THEME_IDS } from '@/utils/themes'

export default {
  mixins: [jumpLabelMixin],
  data() {
    return {
      loading: false,
      deviceData: null,
      showMoreMenuDialog: false,
      showSleepTimerLengthModal: false,
      showAutoSleepTimerRewindLengthModal: false,
      moreMenuSetting: '',
      settings: {
        disableAutoRewind: false,
        enableAltView: true,
        allowSeekingOnMediaControls: false,
        jumpForwardTime: 10,
        jumpBackwardsTime: 10,
        enableMp3IndexSeeking: false,
        disableShakeToResetSleepTimer: false,
        shakeSensitivity: 'MEDIUM',
        lockOrientation: 0,
        hapticFeedback: 'LIGHT',
        motionPreference: 'SYSTEM',
        autoSleepTimer: false,
        autoSleepTimerStartTime: '22:00',
        autoSleepTimerEndTime: '06:00',
        sleepTimerLength: 900000, // 15 minutes
        disableSleepTimerFadeOut: false,
        disableSleepTimerResetFeedback: false,
        enableSleepTimerAlmostDoneChime: false,
        autoSleepTimerAutoRewind: false,
        autoSleepTimerAutoRewindTime: 300000, // 5 minutes
        languageCode: 'en-us',
        downloadUsingCellular: 'ALWAYS',
        streamingUsingCellular: 'ALWAYS',
        androidAutoBrowseLimitForGrouping: 100,
        androidAutoBrowseSeriesSequenceOrder: 'ASC'
      },
      theme: 'night',
      libraryViewMode: 'rails',
      lockCurrentOrientation: false,
      settingInfo: {
        disableShakeToResetSleepTimer: {
          name: this.$strings.LabelDisableShakeToReset,
          message: this.$strings.LabelDisableShakeToResetHelp
        },
        autoSleepTimer: {
          name: this.$strings.LabelAutoSleepTimer,
          message: this.$strings.LabelAutoSleepTimerHelp
        },
        disableSleepTimerFadeOut: {
          name: this.$strings.LabelDisableAudioFadeOut,
          message: this.$strings.LabelDisableAudioFadeOutHelp
        },
        disableSleepTimerResetFeedback: {
          name: this.$strings.LabelDisableVibrateOnReset,
          message: this.$strings.LabelDisableVibrateOnResetHelp
        },
        enableSleepTimerAlmostDoneChime: {
          name: this.$strings.LabelSleepTimerAlmostDoneChime,
          message: this.$strings.LabelSleepTimerAlmostDoneChimeHelp
        },
        autoSleepTimerAutoRewind: {
          name: this.$strings.LabelAutoSleepTimerAutoRewind,
          message: this.$strings.LabelAutoSleepTimerAutoRewindHelp
        },
        enableMp3IndexSeeking: {
          name: this.$strings.LabelEnableMp3IndexSeeking,
          message: this.$strings.LabelEnableMp3IndexSeekingHelp
        },
        androidAutoBrowseLimitForGrouping: {
          name: this.$strings.LabelAndroidAutoBrowseLimitForGrouping,
          message: this.$strings.LabelAndroidAutoBrowseLimitForGroupingHelp
        }
      },
      motionPreferenceItems: [
        {
          text: this.$strings.LabelMotionSystem,
          value: 'SYSTEM'
        },
        {
          text: this.$strings.LabelMotionFull,
          value: 'FULL'
        },
        {
          text: this.$strings.LabelMotionReduced,
          value: 'REDUCED'
        }
      ],
      hapticFeedbackItems: [
        {
          text: this.$strings.LabelOff,
          value: 'OFF'
        },
        {
          text: this.$strings.LabelLight,
          value: 'LIGHT'
        },
        {
          text: this.$strings.LabelMedium,
          value: 'MEDIUM'
        },
        {
          text: this.$strings.LabelHeavy,
          value: 'HEAVY'
        }
      ],
      shakeSensitivityItems: [
        {
          text: this.$strings.LabelVeryLow,
          value: 'VERY_LOW'
        },
        {
          text: this.$strings.LabelLow,
          value: 'LOW'
        },
        {
          text: this.$strings.LabelMedium,
          value: 'MEDIUM'
        },
        {
          text: this.$strings.LabelHigh,
          value: 'HIGH'
        },
        {
          text: this.$strings.LabelVeryHigh,
          value: 'VERY_HIGH'
        }
      ],
      downloadUsingCellularItems: [
        {
          text: this.$strings.LabelAskConfirmation,
          value: 'ASK'
        },
        {
          text: this.$strings.LabelAlways,
          value: 'ALWAYS'
        },
        {
          text: this.$strings.LabelNever,
          value: 'NEVER'
        }
      ],
      streamingUsingCellularItems: [
        {
          text: this.$strings.LabelAskConfirmation,
          value: 'ASK'
        },
        {
          text: this.$strings.LabelAlways,
          value: 'ALWAYS'
        },
        {
          text: this.$strings.LabelNever,
          value: 'NEVER'
        }
      ],
      androidAutoBrowseSeriesSequenceOrderItems: [
        {
          text: this.$strings.LabelSequenceAscending,
          value: 'ASC'
        },
        {
          text: this.$strings.LabelSequenceDescending,
          value: 'DESC'
        }
      ]
    }
  },
  computed: {
    isiOS() {
      return this.$platform === 'ios'
    },
    jumpForwardSecondsOptions() {
      return this.$store.state.globals.jumpForwardSecondsOptions || []
    },
    jumpBackwardsSecondsOptions() {
      return this.$store.state.globals.jumpBackwardsSecondsOptions || []
    },
    jumpForwardOption() {
      return this.getJumpLabel(this.settings.jumpForwardTime)
    },
    jumpBackwardsOption() {
      return this.getJumpLabel(this.settings.jumpBackwardsTime)
    },
    themeOptionItems() {
      // Driven by the registry so a new theme appears here by existing, rather
      // than by someone remembering to add it in a fourth place.
      return THEME_IDS.map((id) => ({
        text: this.$strings[THEMES[id].stringKey] || THEMES[id].label,
        value: id
      }))
    },
    libraryViewModeOptions() {
      return [
        { value: 'rails', label: this.$strings.LabelCuratedRails },
        { value: 'grid', label: this.$strings.LabelCoverGrid },
        { value: 'compact', label: this.$strings.LabelCompactList }
      ]
    },
    shakeSensitivityOption() {
      const item = this.shakeSensitivityItems.find((i) => i.value === this.settings.shakeSensitivity)
      return item?.text || 'Error'
    },
    hapticFeedbackOption() {
      const item = this.hapticFeedbackItems.find((i) => i.value === this.settings.hapticFeedback)
      return item?.text || 'Error'
    },
    motionPreferenceOption() {
      const item = this.motionPreferenceItems.find((i) => i.value === this.settings.motionPreference)
      return item?.text || 'Error'
    },
    themeOption() {
      return this.themeOptionItems.find((i) => i.value === this.theme)?.text || ''
    },
    sleepTimerLengthOption() {
      if (!this.settings.sleepTimerLength) return this.$strings.LabelEndOfChapter
      const minutes = Number(this.settings.sleepTimerLength) / 1000 / 60
      return `${minutes} min`
    },
    autoSleepTimerRewindLengthOption() {
      const minutes = Number(this.settings.autoSleepTimerAutoRewindTime) / 1000 / 60
      return `${minutes} min`
    },
    downloadUsingCellularOption() {
      const item = this.downloadUsingCellularItems.find((i) => i.value === this.settings.downloadUsingCellular)
      return item?.text || 'Error'
    },
    streamingUsingCellularOption() {
      const item = this.streamingUsingCellularItems.find((i) => i.value === this.settings.streamingUsingCellular)
      return item?.text || 'Error'
    },
    androidAutoBrowseSeriesSequenceOrderOption() {
      const item = this.androidAutoBrowseSeriesSequenceOrderItems.find((i) => i.value === this.settings.androidAutoBrowseSeriesSequenceOrder)
      return item?.text || 'Error'
    },
    moreMenuItems() {
      if (this.moreMenuSetting === 'shakeSensitivity') return this.shakeSensitivityItems
      else if (this.moreMenuSetting === 'hapticFeedback') return this.hapticFeedbackItems
      else if (this.moreMenuSetting === 'motionPreference') return this.motionPreferenceItems
      else if (this.moreMenuSetting === 'theme') return this.themeOptionItems
      else if (this.moreMenuSetting === 'downloadUsingCellular') return this.downloadUsingCellularItems
      else if (this.moreMenuSetting === 'streamingUsingCellular') return this.streamingUsingCellularItems
      else if (this.moreMenuSetting === 'androidAutoBrowseSeriesSequenceOrder') return this.androidAutoBrowseSeriesSequenceOrderItems
      else if (this.moreMenuSetting === 'jumpForward')
        return this.jumpForwardSecondsOptions.map((value) => ({
          text: this.getJumpLabel(value),
          value: value
        }))
      else if (this.moreMenuSetting === 'jumpBackwards')
        return this.jumpBackwardsSecondsOptions.map((value) => ({
          text: this.getJumpLabel(value),
          value: value
        }))
      return []
    },
    moreMenuTitle() {
      const labels = {
        theme: 'LabelTheme',
        hapticFeedback: 'LabelHapticFeedback',
        motionPreference: 'LabelMotionAndEffects',
        shakeSensitivity: 'LabelShakeSensitivity',
        jumpForward: 'LabelJumpForwardsTime',
        jumpBackwards: 'LabelJumpBackwardsTime',
        downloadUsingCellular: 'LabelDownloadUsingCellular',
        streamingUsingCellular: 'LabelStreamingUsingCellular',
        androidAutoBrowseSeriesSequenceOrder: 'LabelAndroidAutoBrowseSeriesSequenceOrder'
      }
      return this.$strings[labels[this.moreMenuSetting]]
    },
    moreMenuSelected() {
      if (this.moreMenuSetting === 'jumpForward') return this.settings.jumpForwardTime
      if (this.moreMenuSetting === 'jumpBackwards') return this.settings.jumpBackwardsTime
      if (this.moreMenuSetting === 'theme') return this.theme
      if (this.moreMenuSetting === 'downloadUsingCellular') return this.settings.downloadUsingCellular
      if (this.moreMenuSetting === 'streamingUsingCellular') return this.settings.streamingUsingCellular
      if (this.moreMenuSetting === 'androidAutoBrowseSeriesSequenceOrder') return this.settings.androidAutoBrowseSeriesSequenceOrder
      if (this.moreMenuSetting === 'shakeSensitivity') return this.settings.shakeSensitivity
      if (this.moreMenuSetting === 'hapticFeedback') return this.settings.hapticFeedback
      if (this.moreMenuSetting === 'motionPreference') return this.settings.motionPreference
      return null
    }
  },
  methods: {
    async setLibraryViewMode(mode) {
      this.libraryViewMode = mode
      this.$store.commit('globals/setLibraryViewMode', mode)
      await this.$localStore.setLibraryViewMode(mode)
      await this.$hapticsImpact()
    },
    sleepTimerLengthModalSelection(value) {
      this.settings.sleepTimerLength = value
      this.saveSettings()
    },
    showAutoSleepTimerRewindLengthModalSelection(value) {
      this.settings.autoSleepTimerAutoRewindTime = value
      this.saveSettings()
    },
    showSleepTimerOptions() {
      this.showSleepTimerLengthModal = true
    },
    showAutoSleepTimerRewindOptions() {
      this.showAutoSleepTimerRewindLengthModal = true
    },
    showHapticFeedbackOptions() {
      this.moreMenuSetting = 'hapticFeedback'
      this.showMoreMenuDialog = true
    },
    showMotionPreferenceOptions() {
      this.moreMenuSetting = 'motionPreference'
      this.showMoreMenuDialog = true
    },
    showShakeSensitivityOptions() {
      this.moreMenuSetting = 'shakeSensitivity'
      this.showMoreMenuDialog = true
    },
    showThemeOptions() {
      this.moreMenuSetting = 'theme'
      this.showMoreMenuDialog = true
    },
    showJumpForwardOptions() {
      this.moreMenuSetting = 'jumpForward'
      this.showMoreMenuDialog = true
    },
    showJumpBackwardsOptions() {
      this.moreMenuSetting = 'jumpBackwards'
      this.showMoreMenuDialog = true
    },
    showDownloadUsingCellularOptions() {
      this.moreMenuSetting = 'downloadUsingCellular'
      this.showMoreMenuDialog = true
    },
    showStreamingUsingCellularOptions() {
      this.moreMenuSetting = 'streamingUsingCellular'
      this.showMoreMenuDialog = true
    },
    showAndroidAutoBrowseSeriesSequenceOrderOptions() {
      this.moreMenuSetting = 'androidAutoBrowseSeriesSequenceOrder'
      this.showMoreMenuDialog = true
    },
    clickMenuAction(action) {
      this.showMoreMenuDialog = false
      if (this.moreMenuSetting === 'shakeSensitivity') {
        this.settings.shakeSensitivity = action
        this.saveSettings()
      } else if (this.moreMenuSetting === 'hapticFeedback') {
        this.settings.hapticFeedback = action
        this.hapticFeedbackUpdated(action)
      } else if (this.moreMenuSetting === 'motionPreference') {
        this.settings.motionPreference = action
        this.motionPreferenceUpdated(action)
      } else if (this.moreMenuSetting === 'theme') {
        this.theme = action
        this.saveTheme(action)
      } else if (this.moreMenuSetting === 'downloadUsingCellular') {
        this.settings.downloadUsingCellular = action
        this.saveSettings()
      } else if (this.moreMenuSetting === 'streamingUsingCellular') {
        this.settings.streamingUsingCellular = action
        this.saveSettings()
      } else if (this.moreMenuSetting === 'androidAutoBrowseSeriesSequenceOrder') {
        this.settings.androidAutoBrowseSeriesSequenceOrder = action
        this.saveSettings()
      } else if (this.moreMenuSetting === 'jumpForward') {
        this.settings.jumpForwardTime = action
        this.saveSettings()
      } else if (this.moreMenuSetting === 'jumpBackwards') {
        this.settings.jumpBackwardsTime = action
        this.saveSettings()
      }
    },
    async saveTheme(theme) {
      this.theme = await this.$applyTheme(theme)
    },
    autoSleepTimerTimeUpdated(val) {
      if (!val) return // invalid times return falsy
      this.saveSettings()
    },
    androidAutoBrowseLimitForGroupingUpdated(val) {
      if (!val) return // invalid times return falsy
      if (val > 1000) val = 1000
      if (val < 30) val = 30
      this.saveSettings()
    },
    hapticFeedbackUpdated(val) {
      this.$store.commit('globals/setHapticFeedback', val)
      this.saveSettings()
    },
    /**
     * Motion is a device preference rather than a server-synced setting, so it
     * persists through localStore. The store commit updates data-motion on the
     * root immediately — no reload needed.
     */
    motionPreferenceUpdated(val) {
      this.$store.commit('globals/setMotionPreference', val)
      this.$localStore.setMotionPreference(val)
    },
    showInfo(setting) {
      if (this.settingInfo[setting]) {
        Dialog.alert({
          title: this.settingInfo[setting].name,
          message: this.settingInfo[setting].message
        })
      }
    },
    async showConfirmMp3IndexSeeking() {
      const confirmResult = await Dialog.confirm({
        title: this.settingInfo.enableMp3IndexSeeking.name,
        message: this.settingInfo.enableMp3IndexSeeking.message,
        cancelButtonTitle: 'View More'
      })
      if (!confirmResult.value) {
        window.open('https://exoplayer.dev/troubleshooting.html#why-is-seeking-inaccurate-in-some-mp3-files', '_blank')
      }
    },
    getCurrentOrientation() {
      const orientation = window.screen?.orientation || {}
      const type = orientation.type || ''

      if (type.includes('landscape')) return 'LANDSCAPE'
      return 'PORTRAIT' // default
    },
    toggleLockOrientation() {
      this.lockCurrentOrientation = !this.lockCurrentOrientation
      if (this.lockCurrentOrientation) {
        this.settings.lockOrientation = this.getCurrentOrientation()
      } else {
        this.settings.lockOrientation = 'NONE'
      }
      this.$setOrientationLock(this.settings.lockOrientation)
      this.saveSettings()
    },
    async saveSettings() {
      await this.$hapticsImpact()
      const updatedDeviceData = await this.$db.updateDeviceSettings({ ...this.settings })
      if (updatedDeviceData) {
        this.$store.commit('setDeviceData', updatedDeviceData)
        this.deviceData = updatedDeviceData
        this.$setLanguageCode(updatedDeviceData.deviceSettings?.languageCode || 'en-us')
        this.setDeviceSettings()
      }
    },
    setDeviceSettings() {
      const deviceSettings = this.deviceData.deviceSettings || {}
      this.settings.disableAutoRewind = !!deviceSettings.disableAutoRewind
      this.settings.enableAltView = !!deviceSettings.enableAltView
      this.settings.allowSeekingOnMediaControls = !!deviceSettings.allowSeekingOnMediaControls
      this.settings.jumpForwardTime = deviceSettings.jumpForwardTime || 10
      this.settings.jumpBackwardsTime = deviceSettings.jumpBackwardsTime || 10
      this.settings.enableMp3IndexSeeking = !!deviceSettings.enableMp3IndexSeeking

      this.settings.lockOrientation = deviceSettings.lockOrientation || 'NONE'
      this.lockCurrentOrientation = this.settings.lockOrientation !== 'NONE'
      this.settings.hapticFeedback = deviceSettings.hapticFeedback || 'LIGHT'
      // Motion lives in localStore, not deviceSettings, so read it from the store
      // where the default layout already resolved it on startup.
      this.settings.motionPreference = this.$store.state.globals.motionPreference || 'SYSTEM'

      this.settings.disableShakeToResetSleepTimer = !!deviceSettings.disableShakeToResetSleepTimer
      this.settings.shakeSensitivity = deviceSettings.shakeSensitivity || 'MEDIUM'
      this.settings.autoSleepTimer = !!deviceSettings.autoSleepTimer
      this.settings.autoSleepTimerStartTime = deviceSettings.autoSleepTimerStartTime || '22:00'
      this.settings.autoSleepTimerEndTime = deviceSettings.autoSleepTimerEndTime || '06:00'
      this.settings.sleepTimerLength = !isNaN(deviceSettings.sleepTimerLength) ? deviceSettings.sleepTimerLength : 900000 // 15 minutes
      this.settings.disableSleepTimerFadeOut = !!deviceSettings.disableSleepTimerFadeOut
      this.settings.disableSleepTimerResetFeedback = !!deviceSettings.disableSleepTimerResetFeedback
      this.settings.enableSleepTimerAlmostDoneChime = !!deviceSettings.enableSleepTimerAlmostDoneChime

      this.settings.autoSleepTimerAutoRewind = !!deviceSettings.autoSleepTimerAutoRewind
      this.settings.autoSleepTimerAutoRewindTime = !isNaN(deviceSettings.autoSleepTimerAutoRewindTime) ? deviceSettings.autoSleepTimerAutoRewindTime : 300000 // 5 minutes

      this.settings.languageCode = 'en-us'

      this.settings.downloadUsingCellular = deviceSettings.downloadUsingCellular || 'ALWAYS'
      this.settings.streamingUsingCellular = deviceSettings.streamingUsingCellular || 'ALWAYS'

      this.settings.androidAutoBrowseLimitForGrouping = deviceSettings.androidAutoBrowseLimitForGrouping
      this.settings.androidAutoBrowseSeriesSequenceOrder = deviceSettings.androidAutoBrowseSeriesSequenceOrder || 'ASC'
    },
    async init() {
      this.loading = true
      this.theme = await this.$applyTheme(await this.$localStore.getTheme())
      this.libraryViewMode = await this.$localStore.getLibraryViewMode()
      this.$store.commit('globals/setLibraryViewMode', this.libraryViewMode)
      this.deviceData = await this.$db.getDeviceData()
      this.$store.commit('setDeviceData', this.deviceData)
      this.setDeviceSettings()
      this.loading = false
    }
  },
  mounted() {
    this.init()
  }
}
</script>
