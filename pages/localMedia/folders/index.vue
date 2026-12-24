<template>
  <div class="w-full h-full overflow-y-auto px-3 pt-2 pb-6">
    <div class="flex items-center pl-3 mb-2"><h2 class="ns-section-title flex-1">{{ $strings.HeaderLocalFolders }}</h2><ui-icon-btn icon="info" borderless :aria-label="$strings.LabelMoreInfo" @click="showLocalFolderMoreInfo" /></div>
    <template v-if="!isIos">
      <div v-if="localFolders.length" class="ns-group">
        <nuxt-link v-for="folder in localFolders" :key="folder.id" :to="`/localMedia/folders/${folder.id}`" class="ns-row ns-press !min-h-16"><ui-icon name="folder" fill class="text-primary" /><span class="flex-1 min-w-0 truncate font-semibold">{{ folder.name }}</span><span class="text-on-surface-variant capitalize">{{ folder.mediaType }}s</span><ui-icon name="chevron_right" /></nuxt-link>
      </div>
      <p v-else class="px-3 text-on-surface-variant">{{ $strings.MessageNoMediaFolders }}</p>
      <div class="mt-6 grid gap-3">
        <template v-if="!isAndroid10OrBelow || overrideFolderRestriction">
          <ui-dropdown v-model="newFolderMediaType" :placeholder="$strings.LabelSelectMediaType" :items="mediaTypeItems" />
          <ui-btn color="filled" @click="selectFolder"><ui-icon name="add" :size="24" />{{ $strings.ButtonNewFolder }}</ui-btn>
        </template>
        <template v-else><p class="px-3">{{ $strings.MessageAndroid10Downloads }}</p><ui-btn @click="overrideFolderRestriction = true">{{ $strings.ButtonOverride }}</ui-btn></template>
      </div>
    </template>
  </div>
</template>

<script>
import { AbsFileSystem } from '@/plugins/capacitor'
import { Dialog } from '@capacitor/dialog'

export default {
  data() {
    return {
      localFolders: [],
      localLibraryItems: [],
      newFolderMediaType: null,
      mediaTypeItems: [
        {
          value: 'book',
          text: this.$strings.LabelBooks
        },
        {
          value: 'podcast',
          text: this.$strings.LabelPodcasts
        }
      ],
      syncing: false,
      isAndroid10OrBelow: false,
      overrideFolderRestriction: false
    }
  },
  computed: {
    isIos() {
      return this.$platform === 'ios'
    }
  },
  methods: {
    async selectFolder() {
      if (!this.newFolderMediaType) {
        return this.$toast.error('Must select a media type')
      }
      var folderObj = await AbsFileSystem.selectFolder({ mediaType: this.newFolderMediaType })
      if (!folderObj) return
      if (folderObj.error) {
        return this.$toast.error(`Error: ${folderObj.error || 'Unknown Error'}`)
      }

      const indexOfExisting = this.localFolders.findIndex((lf) => lf.id == folderObj.id)
      if (indexOfExisting >= 0) {
        this.localFolders.splice(indexOfExisting, 1, folderObj)
      } else {
        this.localFolders.push(folderObj)
      }

      const permissionsGood = await AbsFileSystem.checkFolderPermissions({ folderUrl: folderObj.contentUrl })

      if (!permissionsGood) {
        this.$toast.error('Folder permissions failed')
        return
      } else {
        this.$toast.success('Folder permission success')
      }
    },
    async showLocalFolderMoreInfo() {
      const confirmResult = await Dialog.confirm({
        title: this.$strings.HeaderLocalFolders,
        message: this.$strings.MessageLocalFolderDescription,
        cancelButtonTitle: 'View More'
      })
      if (!confirmResult.value) {
        window.open('https://www.audiobookshelf.org/guides/android_app_shared_storage', '_blank')
      }
    },
    async init() {
      const androidSdkVersion = await this.$getAndroidSDKVersion()
      this.isAndroid10OrBelow = !!androidSdkVersion && androidSdkVersion <= 29
      console.log(`androidSdkVersion=${androidSdkVersion}, isAndroid10OrBelow=${this.isAndroid10OrBelow}`)

      this.localFolders = (await this.$db.getLocalFolders()) || []
      this.localLibraryItems = await this.$db.getLocalLibraryItems()
    }
  },
  mounted() {
    this.init()
  }
}
</script>
