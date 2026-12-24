<template>
  <div class="flex items-center gap-4 min-h-[72px] py-2 rounded-2xl"><span class="w-14 h-14 flex-none rounded-full grid place-items-center bg-secondary-container text-on-secondary-container"><ui-icon name="record_voice_over" :size="26" /></span><p class="font-bold min-w-0 truncate">{{ narrator }}</p></div>
</template>

<script>
export default {
  props: {
    narrator: String
  },
  data() {
    return {}
  },
  computed: {},
  methods: {},
  mounted() {}
}
</script>

