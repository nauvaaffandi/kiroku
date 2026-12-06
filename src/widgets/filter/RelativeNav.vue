<template>
  <div class="relative-nav">
    <button
      type="button"
      class="nav-btn"
      :aria-label="t('statistics.filter.prev')"
      @click="navigateRelative(-1)"
    >
      <ChevronLeft :size="18" stroke-width="2" />
    </button>

    <div class="period-picker" :class="{ open: periodOpen }">
      <button
        type="button"
        class="period-btn"
        :aria-label="t('statistics.filter.selectPeriod')"
        :aria-expanded="periodOpen"
        @click="periodOpen = !periodOpen"
      >
        {{ periodLabel }}
        <ChevronDown :size="16" stroke-width="2" class="period-arrow" />
      </button>
      <div
        v-if="periodOpen"
        class="period-list"
        @click.self="periodOpen = false"
      >
        <button
          type="button"
          class="period-item"
          :class="{ active: activePeriod === 'today' }"
          @click="selectRelativePeriod('today')"
        >
          {{ t('statistics.filter.periodToday') }}
        </button>
        <button
          type="button"
          class="period-item"
          :class="{ active: activePeriod === 'week' }"
          @click="selectRelativePeriod('week')"
        >
          {{ t('statistics.filter.periodWeek') }}
        </button>
        <button
          type="button"
          class="period-item"
          :class="{ active: activePeriod === 'month' }"
          @click="selectRelativePeriod('month')"
        >
          {{ t('statistics.filter.periodMonth') }}
        </button>
        <button
          type="button"
          class="period-item"
          :class="{ active: activePeriod === 'year' }"
          @click="selectRelativePeriod('year')"
        >
          {{ t('statistics.filter.periodYear') }}
        </button>
      </div>
    </div>

    <button
      type="button"
      class="nav-btn"
      :aria-label="t('statistics.filter.next')"
      @click="navigateRelative(1)"
    >
      <ChevronRight :size="18" stroke-width="2" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { ChevronDown, ChevronLeft, ChevronRight } from '@lucide/vue'
import { useFilterStore } from '@/stores/filter'
import { useI18n } from '@/locales'
import type { RelativePeriod } from '@/stores/filter'

const store = useFilterStore()
const { t } = useI18n()

const activePeriod = computed(() => store.filter.relativePeriod ?? 'month')
const periodOpen = ref(false)

const periodLabel = computed(() => {
  const period = activePeriod.value
  const offset = store.filter.relativeOffset

  const current =
    period === 'today'
      ? t('statistics.filter.periodToday')
      : period === 'week'
        ? t('statistics.filter.periodWeek')
        : period === 'month'
          ? t('statistics.filter.periodMonth')
          : t('statistics.filter.periodYear')

  // offset 0: show translated period label as-is (keeps natural word order per locale).
  if (offset === 0) return current

  // static mapping: tiap locale mengatur urutan kata sendiri, tanpa kunci i18n dinamis.
  const prevLabels = {
    today: t('statistics.filter.relPrevToday'),
    week: t('statistics.filter.relPrevWeek'),
    month: t('statistics.filter.relPrevMonth'),
    year: t('statistics.filter.relPrevYear'),
  }
  const nextLabels = {
    today: t('statistics.filter.relNextToday'),
    week: t('statistics.filter.relNextWeek'),
    month: t('statistics.filter.relNextMonth'),
    year: t('statistics.filter.relNextYear'),
  }

  // offset magnitude 1: ambil dari mapping statis di atas.
  if (offset === -1) return prevLabels[period]
  if (offset === 1) return nextLabels[period]

  // offset magnitude >= 2: concrete date range so repeated clicks stay visible.
  const { from, to } = store.dateRange

  // today is a single day: show just one date instead of an identical range.
  if (period === 'today') return dayjs(from).format('YYYY/MM/DD')

  return `${dayjs(from).format('YYYY/MM/DD')} - ${dayjs(to).format('YYYY/MM/DD')}`
})

function navigateRelative(delta: number) {
  store.navigateRelative(delta)
  periodOpen.value = false
}

function selectRelativePeriod(period: RelativePeriod) {
  store.setRelativePeriod(period)
  periodOpen.value = false
}
</script>

<style scoped>
@reference "tailwindcss";

.relative-nav {
  @apply flex items-center justify-between gap-2;
}

.nav-btn {
  @apply flex items-center justify-center p-2 rounded-[var(--radius-sm)] min-w-[10px] min-h-[10px] bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-primary)] hover:bg-[var(--bg-hover)] dark:bg-[var(--bg-secondary)] dark:text-[var(--text-primary)] dark:border-[var(--border-primary)] dark:hover:bg-[var(--bg-hover)] transition-colors duration-120 bg-transparent border-solid cursor-pointer;
}

.period-picker {
  @apply relative flex-1;
}

.period-btn {
  @apply w-full flex items-center justify-between px-3 py-2 text-sm rounded-[var(--radius-sm)] border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] dark:bg-[var(--bg-secondary)] dark:text-[var(--text-primary)] dark:border-[var(--border-primary)] dark:hover:bg-[var(--bg-hover)] transition-colors duration-120 bg-transparent border-solid cursor-pointer text-left;
}

.period-arrow {
  @apply shrink-0;
}

.period-list {
  @apply absolute z-[600] w-full mt-1 rounded-[var(--radius)] bg-[var(--bg-card)] border border-[var(--border-primary)] shadow-[var(--shadow-lg)] flex flex-col overflow-hidden max-h-[240px] overflow-y-auto dark:bg-[var(--bg-card)] dark:border-[var(--border-primary)] dark:shadow-[var(--shadow-lg)];
}

.period-item {
  @apply flex items-center justify-between px-3 py-2.5 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] dark:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)] transition-colors duration-120 bg-transparent border-0 text-left cursor-pointer w-full;
}

.period-item.active {
  @apply bg-[var(--bg-active)] text-[var(--accent)] font-medium dark:bg-[var(--bg-active)] dark:text-[var(--accent)];
}
</style>
