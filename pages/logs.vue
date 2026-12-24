<template>
  <div class="w-full h-full flex flex-col">
    <div class="flex justify-end px-2 flex-none">
      <ui-icon-btn borderless :icon="isCopied ? 'check' : 'content_copy'" :aria-label="$strings.ButtonCopy" @click="copyToClipboard" />
      <ui-icon-btn borderless icon="share" :aria-label="$strings.ButtonShare" @click="shareLogs" />
      <ui-icon-btn borderless icon="more_vert" :aria-label="$strings.ButtonMoreOptions" @click="showDialog = true" />
    </div>
    <div ref="logContainer" class="flex-1 min-h-0 overflow-y-auto px-3 pb-6">
      <p v-if="!logs.length && !isLoading" class="px-3 py-6 text-on-surface-variant">{{ $strings.MessageNoLogs }}</p>
      <div v-else class="ns-group">
        <div v-for="log in logs" :key="log.id" class="px-4 py-3">
          <p class="flex flex-wrap gap-x-3 text-sm text-on-surface-variant"><span class="font-bold" :class="log.level === 'error' ? 'text-error' : 'text-primary'">{{ log.level }}</span><span>{{ formatEpochToDatetimeString(log.timestamp) }}</span><span>{{ log.tag }}</span></p>
          <p class="mt-1 text-[0.9375rem] break-words">{{ maskServerAddress ? log.maskedMessage : log.message }}</p>
        </div>
      </div>
    </div>
    <modals-dialog v-model="showDialog" :title="$strings.ButtonLogs" :items="dialogItems" @action="dialogAction" />
  </div>
</template>

<script>
import { AbsLogger } from '@/plugins/capacitor'
import { FileSharer } from '@webnativellc/capacitor-filesharer'

export default {
  data() {
    return {
      logs: [],
      isLoading: true,
      isCopied: false,
      maskServerAddress: true,
      showDialog: false
    }
  },
  computed: {
    dialogItems() {
      return [
        {
          text: this.maskServerAddress ? this.$strings.ButtonUnmaskServerAddress : this.$strings.ButtonMaskServerAddress,
          value: 'toggle-mask-server-address',
          icon: this.maskServerAddress ? 'remove_moderator' : 'shield'
        },
        {
          text: this.$strings.ButtonClearLogs,
          value: 'clear-logs',
          icon: 'delete'
        }
      ]
    }
  },
  methods: {
    async dialogAction(action) {
      await this.$hapticsImpact()

      if (action === 'clear-logs') {
        await AbsLogger.clearLogs()
        this.logs = []
      } else if (action === 'toggle-mask-server-address') {
        this.maskServerAddress = !this.maskServerAddress
      }
      this.showDialog = false
    },
    toggleMaskServerAddress() {
      this.maskServerAddress = !this.maskServerAddress
    },
    async copyToClipboard() {
      await this.$hapticsImpact()
      this.$copyToClipboard(this.getLogsString()).then(() => {
        this.isCopied = true
        setTimeout(() => {
          this.isCopied = false
        }, 2000)
      })
    },
    /**
     * Formats an epoch timestamp to YYYY-MM-DD HH:mm:ss.SSS
     * Use 24 hour time format
     * @param {number} epoch
     * @returns {string}
     */
    formatEpochToDatetimeString(epoch) {
      return new Date(epoch)
        .toLocaleString('en-US', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          fractionalSecondDigits: 3,
          hour12: false
        })
        .replace(',', '')
    },
    getLogsString() {
      return this.logs
        .map((log) => {
          const logMessage = this.maskServerAddress ? log.maskedMessage : log.message
          return `${this.formatEpochToDatetimeString(log.timestamp)} [${log.level.toUpperCase()}] ${logMessage}`
        })
        .join('\n')
    },
    async shareLogs() {
      await this.$hapticsImpact()
      // Share .txt file with logs
      const base64Data = Buffer.from(this.getLogsString()).toString('base64')

      FileSharer.share({
        filename: `abs_logs_${this.$platform}_${this.$config.version}.txt`,
        contentType: 'text/plain',
        base64Data
      }).catch((error) => {
        if (error.message !== 'USER_CANCELLED') {
          console.error('Failed to share', error.message)
          this.$toast.error('Failed to share: ' + error.message)
        }
      })
    },
    onLog(log) {
      log.maskedMessage = this.maskLogMessage(log.message)
      this.logs.push(log)
      this.logs.sort((a, b) => a.timestamp - b.timestamp)
      this.$nextTick(this.scrollToBottom)
    },
    scrollToBottom() {
      if (!this.$refs.logContainer) return
      this.$refs.logContainer.scrollTop = this.$refs.logContainer.scrollHeight
    },
    maskLogMessage(message) {
      return message.replace(/(https?:\/\/)\S+/g, '$1[SERVER_ADDRESS]')
    },
    loadLogs() {
      this.isLoading = true
      AbsLogger.getAllLogs()
        .then((logData) => {
          const logs = logData.value || []
          this.logs = logs.map((log) => {
            log.maskedMessage = this.maskLogMessage(log.message)
            return log
          })
          this.$nextTick(() => {
            this.scrollToBottom()
          })
          this.isLoading = false
        })
        .catch((error) => {
          this.isLoading = false
          console.error('Failed to load logs', error)
          this.$toast.error('Failed to load logs: ' + error.message)
        })
    }
  },
  async mounted() {
    this.loadLogs()
    const listener = await AbsLogger.addListener('onLog', this.onLog)
    if (this._isDestroyed) listener.remove()
    else this.logListener = listener
  },
  beforeDestroy() {
    this.logListener?.remove()
  }
}
</script>

