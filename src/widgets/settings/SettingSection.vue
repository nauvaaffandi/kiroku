<template>
  <section class="settings-section">
    <h2 class="section-title">{{ title }}</h2>
    <slot />
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<style scoped>
@reference "tailwindcss";
.settings-section {
  @apply mb-8;
}

.section-title {
  @apply text-lg font-semibold pb-2 mb-4 mt-0 border-b border-b-[var(--border-primary)] text-[var(--text-primary)];
}
</style>