<template>
  <button
    type="button"
    class="chip-btn"
    :class="{ active: isActive }"
    :aria-pressed="isActive"
    @click="emit('select', value)"
  >
    {{ label }}
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  value: string
  label: string
  active: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  select: [value: string]
}>()

const isActive = computed(() => props.active)
</script>

<style scoped>
@reference "tailwindcss";

.chip-btn {
  @apply px-3 py-1.5 text-xs rounded-full border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors duration-120 dark:border-[var(--border-primary)] dark:bg-[var(--bg-secondary)] dark:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)];
}

.chip-btn.active {
  @apply bg-[var(--accent)] text-white border-[var(--accent)] dark:bg-[var(--accent)] dark:text-white dark:border-[var(--accent)];
}
</style>
