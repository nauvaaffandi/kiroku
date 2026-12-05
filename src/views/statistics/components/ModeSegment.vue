<template>
  <div class="mode-segment">
    <button
      type="button"
      class="mode-btn"
      :class="{ active: activeMode === 'preset' }"
      :aria-pressed="activeMode === 'preset'"
      @click="setMode('preset')"
    >
      {{ t('statistics.filter.modePreset') }}
    </button>
    <button
      type="button"
      class="mode-btn"
      :class="{ active: activeMode === 'relative' }"
      :aria-pressed="activeMode === 'relative'"
      @click="setMode('relative')"
    >
      {{ t('statistics.filter.modeRelative') }}
    </button>
    <button
      type="button"
      class="mode-btn"
      :class="{ active: activeMode === 'custom' }"
      :aria-pressed="activeMode === 'custom'"
      @click="setMode('custom')"
    >
      {{ t('statistics.filter.modeCustom') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStatisticsStore } from '@/stores/statistics'
import { useI18n } from '@/locales'

const store = useStatisticsStore()
const { t } = useI18n()

const activeMode = computed(() => store.filter.mode)

function setMode(mode: 'preset' | 'relative' | 'custom') {
  store.setMode(mode)
}
</script>

<style scoped>
@reference "tailwindcss";

.mode-segment {
  @apply flex gap-1;
}

.mode-btn {
  @apply flex-1 flex items-center justify-center px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] dark:bg-[var(--bg-secondary)] dark:text-[var(--text-primary)] dark:border-[var(--border-primary)] dark:hover:bg-[var(--bg-hover)] transition-colors duration-120;
}

.mode-btn.active {
  @apply bg-[var(--accent)] text-white border-[var(--accent)] dark:bg-[var(--accent)] dark:text-white dark:border-[var(--accent)];
}
</style>
