<template>
  <span class="sort-icon">
    <svg v-if="current === field" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
      <path v-if="dir === 'asc'" d="M12 5l7 14H5z"/>
      <path v-else d="M12 19l-7-14h14z"/>
    </svg>
    <svg v-else width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="opacity:0.3">
      <path d="M12 5l7 14H5z"/>
    </svg>
  </span>
</template>

<script setup>
defineProps(['field', 'current', 'dir'])
</script>

<style scoped>
.sort-icon { margin-left: 4px; vertical-align: middle; }
</style>
