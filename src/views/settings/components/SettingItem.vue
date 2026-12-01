<template>
  <div class="setting-item">
    <div class="setting-info">
      <span class="setting-label">{{ label }}</span>
      <span class="setting-desc" v-if="description">{{ description }}</span>
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  description?: string
}>()
</script>

<style scoped>
@reference "tailwindcss";
.setting-item {
  @apply flex justify-between items-center p-4 gap-4 border border-[var(--border-primary)] bg-[var(--bg-card)];
  border-radius: var(--radius);
}

.setting-info {
  @apply flex-1 min-w-0;
}

.setting-label {
  @apply block font-medium mb-1 text-[var(--text-primary)];
}

.setting-desc {
  @apply text-[0.8125rem] text-[var(--text-muted)];
}

@media (max-width: 600px) {
  .setting-item {
    @apply flex-col items-start;
  }
}
</style>