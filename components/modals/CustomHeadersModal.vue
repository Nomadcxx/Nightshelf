<template>
  <modals-modal v-model="show" sheet :title="$strings.LabelCustomHeaders">
    <form v-if="showAddHeader" class="px-6 pt-2 grid gap-4" @submit.prevent="submitForm">
      <ui-text-input-with-label v-model="newHeaderKey" :label="$strings.LabelName" />
      <ui-text-input-with-label v-model="newHeaderValue" :label="$strings.LabelValue" />
      <div class="flex justify-end gap-2 mt-2">
        <ui-btn color="text" @click="showAddHeader = false">{{ $strings.ButtonCancel }}</ui-btn>
        <ui-btn color="filled" type="submit" :disabled="!newHeaderKey.trim()">{{ $strings.ButtonSave }}</ui-btn>
      </div>
    </form>
    <div v-else>
      <div v-for="(value, key) in headersCopy" :key="key" class="flex items-center pl-6 pr-3 py-2">
        <div class="flex-1 min-w-0">
          <p class="font-semibold truncate">{{ key }}</p>
          <p class="text-sm text-on-surface-variant truncate">{{ value }}</p>
        </div>
        <ui-icon-btn icon="delete" borderless :aria-label="`${$strings.ButtonDelete} ${key}`" @click="removeHeader(key)" />
      </div>
      <p v-if="!Object.keys(headersCopy).length" class="px-6 py-4 text-on-surface-variant">{{ $strings.MessageNoCustomHeaders }}</p>
      <div class="px-6 pt-2"><ui-btn class="w-full" @click="showAddHeader = true"><ui-icon name="add" :size="24" />{{ $strings.ButtonAddCustomHeader }}</ui-btn></div>
    </div>
  </modals-modal>
</template>

<script>
export default {
  props: {
    value: Boolean,
    customHeaders: {
      type: Object,
      default: () => {}
    }
  },
  data() {
    return {
      newHeaderKey: '',
      newHeaderValue: '',
      headersCopy: {},
      showAddHeader: false
    }
  },
  watch: {
    show(val) {
      if (val) this.init()
    }
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    }
  },
  methods: {
    removeHeader(key) {
      this.$delete(this.headersCopy, key)
      this.$emit('update:customHeaders', { ...this.headersCopy })
    },
    submitForm() {
      this.$set(this.headersCopy, this.newHeaderKey.trim(), this.newHeaderValue)
      this.newHeaderKey = ''
      this.newHeaderValue = ''
      this.showAddHeader = false
      this.$emit('update:customHeaders', { ...this.headersCopy })
    },
    init() {
      this.newHeaderKey = ''
      this.newHeaderValue = ''
      this.headersCopy = this.customHeaders ? { ...this.customHeaders } : {}
    }
  }
}
</script>
