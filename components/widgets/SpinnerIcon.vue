<template>
  <svg class="ns-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 3a9 9 0 1 1-8.5 6" /></svg>
</template>

<script>
export default {}
</script>

<style>
.ns-spinner {
  width: 24px;
  height: 24px;
  animation: ns-spin 900ms linear infinite;
}
@keyframes ns-spin {
  to {
    transform: rotate(360deg);
  }
}
/* Still shown, because it is the only sign that work is in progress. */
[data-motion='reduced'] .ns-spinner {
  animation: none;
}
</style>
