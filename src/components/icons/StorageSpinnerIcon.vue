<template>
  <svg class="storage-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <circle cx="12" cy="12" r="10" stroke-dasharray="60 20"></circle>
    <animate
      attributeName="stroke-dashoffset"
      values="0;60"
      dur="1s"
      repeatCount="indefinite"
    />
  </svg>
</template>
<script setup lang="ts"></script>
<style scoped>
@reference "tailwindcss";
.storage-spinner {
  @apply w-6 h-6;
}
</style>
