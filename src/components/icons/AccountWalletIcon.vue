<template>
  <svg class="account-icon" :style="{ width: size ?? '1.25rem', height: size ?? '1.25rem' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect>
    <line x1="2" y1="10" x2="22" y2="10"></line>
    <line x1="6" y1="4" x2="6" y2="20"></line>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ size?: string }>()
</script>

<style scoped>
@reference "tailwindcss";

.account-icon {
  @apply inline-block shrink-0 align-middle text-current;
}
</style>
