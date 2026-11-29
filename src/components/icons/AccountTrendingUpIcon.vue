<template>
  <svg class="account-icon" :style="{ width: size ?? '1.25rem', height: size ?? '1.25rem' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
    <polyline points="17 6 23 6 23 12"></polyline>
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
