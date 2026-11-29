<template>
  <svg class="account-icon" :style="{ width: size ?? '1.25rem', height: size ?? '1.25rem' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M19 5v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
    <circle cx="12" cy="13" r="3"></circle>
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
