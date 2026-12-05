<template>
  <div class="statistics-filter" :class="{ compact: isCompact }">
    <div class="filter-section">
      <label class="filter-section-title">{{ t('statistics.filter.timeRange') }}</label>

      <ModeSegment v-if="!isCompact" />

      <div v-if="isCompact || activeMode === 'preset'">
        <PresetGroup />
      </div>

      <RelativeNav v-else-if="!isCompact && activeMode === 'relative'" />
      <CustomRange v-else-if="!isCompact && activeMode === 'custom'" />
    </div>

    <AccountChoice v-if="!isCompact" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStatisticsStore } from '@/stores/statistics'
import { useI18n } from '@/locales'
import ModeSegment from './ModeSegment.vue'
import PresetGroup from './PresetGroup.vue'
import RelativeNav from './RelativeNav.vue'
import CustomRange from './CustomRange.vue'
import AccountChoice from './AccountChoice.vue'
import type { DateRangeMode } from '@/stores/statistics'

const store = useStatisticsStore()
const { t } = useI18n()

const props = defineProps<{
  compact?: boolean
}>()

const isCompact = computed(() => !!props.compact)
const activeMode = computed<DateRangeMode>(() => store.filter.mode)
</script>

<style scoped>
@reference "tailwindcss";

.statistics-filter {
  @apply flex flex-col gap-4;
}

.statistics-filter.compact {
  @apply gap-2;
}

.filter-section {
  @apply flex flex-col gap-2 p-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-[var(--radius)] dark:bg-[var(--bg-card)] dark:border-[var(--border-primary)] dark:rounded-[var(--radius)];
}

.filter-section-title {
  @apply text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider dark:text-[var(--text-secondary)];
}
</style>
