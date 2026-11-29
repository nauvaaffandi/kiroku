<template>
  <svg class="account-icon" :style="{ width: size ?? '1.25rem', height: size ?? '1.25rem' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M5 12l5 5 5-5"></path>
    <polyline points="12 2 2 7 12 12"></polyline>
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
