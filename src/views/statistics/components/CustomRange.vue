<template>
  <div class="custom-range">
    <div class="date-field">
      <label class="date-field-label">{{ t('statistics.filter.from') }}</label>
      <input
        type="date"
        class="date-input"
        :value="customFrom || ''"
        :max="customTo || undefined"
        @input="onFromInput($event)"
      />
    </div>
    <span class="range-separator">{{ t('common.of') }}</span>
    <div class="date-field">
      <label class="date-field-label">{{ t('statistics.filter.to') }}</label>
      <input
        type="date"
        class="date-input"
        :value="customTo || ''"
        :min="customFrom || undefined"
        @input="onToInput($event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStatisticsStore } from '@/stores/statistics'
import { useI18n } from '@/locales'

const store = useStatisticsStore()
const { t } = useI18n()

const customFrom = computed(() => store.filter.customFrom)
const customTo = computed(() => store.filter.customTo)

function onFromInput(event: Event) {
  const value = (event.target as HTMLInputElement).value || null
  store.setCustomRange(value, customTo.value)
}

function onToInput(event: Event) {
  const value = (event.target as HTMLInputElement).value || null
  store.setCustomRange(customFrom.value, value)
}
</script>

<style scoped>
@reference "tailwindcss";

.custom-range {
  @apply flex items-center gap-3 flex-wrap;
}

.date-field {
  @apply flex flex-col gap-1;
}

.date-field-label {
  @apply text-xs text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}

.date-input {
  @apply w-[140px] px-2.5 py-1.5 text-sm rounded-[var(--radius-sm)] border border-[var(--border-primary)] bg-[var(--bg-input)] text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:outline-none dark:border-[var(--border-primary)] dark:bg-[var(--bg-input)] dark:text-[var(--text-primary)] dark:focus-visible:ring-[var(--accent)];
}

.range-separator {
  @apply text-sm text-[var(--text-muted)] self-center dark:text-[var(--text-muted)];
}
</style>
