<template>
  <div class="flex flex-col items-center gap-3 rounded-xl bg-surface-container-high px-8 py-6" role="status">
    <widgets-loading-spinner />
    <p class="text-sm font-semibold">{{ text || $strings.MessageLoading }}</p>
  </div>
</template>

<script>
export default {
  props: {
    text: String
  }
}
</script>
