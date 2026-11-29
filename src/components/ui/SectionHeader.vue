<template>
  <div class="section-header">
    <h2 class="section-title">{{ title }}</h2>
    <slot name="action" />
  </div>
</template>

<script setup lang="ts">
interface Props {
  title: string
}

const props = defineProps<Props>()
</script>

<style scoped>
@reference "tailwindcss";

.section-header {
  @apply flex items-center justify-between mb-4;
}

.section-title {
  @apply text-base font-semibold text-[var(--text-primary)];
}
</style>
