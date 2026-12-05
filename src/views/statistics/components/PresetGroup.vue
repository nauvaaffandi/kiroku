<template>
  <div class="preset-group">
    <button
      type="button"
      v-for="preset in presets"
      :key="preset.value"
      class="preset-btn"
      :class="{ active: activePreset === preset.value }"
      :aria-pressed="activePreset === preset.value"
      @click="setPreset(preset.value)"
    >
      {{ preset.value }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStatisticsStore } from '@/stores/statistics'
import type { PresetRange } from '@/stores/statistics'

const store = useStatisticsStore()

const activePreset = computed(() => store.filter.preset)

const presets: { value: PresetRange }[] = [
  { value: '7d' },
  { value: '30d' },
  { value: '12w' },
  { value: '6m' },
  { value: '1y' },
]

function setPreset(preset: PresetRange) {
  store.setPreset(preset)
}
</script>

<style scoped>
@reference "tailwindcss";

.preset-group {
  @apply flex flex-wrap gap-1;
}

.preset-btn {
  @apply flex-1 flex items-center justify-center px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] dark:bg-[var(--bg-secondary)] dark:text-[var(--text-primary)] dark:border-[var(--border-primary)] dark:hover:bg-[var(--bg-hover)] transition-colors duration-120;
}

.preset-btn.active {
  @apply bg-[var(--accent)] text-white border-[var(--accent)] dark:bg-[var(--accent)] dark:text-white dark:border-[var(--accent)];
}
</style>
