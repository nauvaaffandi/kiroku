<template>
  <svg class="account-icon" :style="{ width: size ?? '1.25rem', height: size ?? '1.25rem' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14a2 2 0 0 0 1.73 3h13.74a2 2 0 0 0 1.73-3z"></path>
    <line x1="12" y1="9" x2="12" y2="15"></line>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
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
