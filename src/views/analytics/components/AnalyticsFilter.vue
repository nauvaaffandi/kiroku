<template>
  <div class="analytics-filter" :class="{ compact: isCompact }">
    <div class="filter-section">
      <label class="filter-section-title">{{ t('analytics.filter.timeRange') }}</label>

      <div v-if="!isCompact" class="mode-segment">
        <button
          type="button"
          class="mode-btn"
          :class="{ active: filter.mode === 'preset' }"
          :aria-pressed="filter.mode === 'preset'"
          @click="setMode('preset')"
        >
          {{ t('analytics.filter.modePreset') }}
        </button>
        <button
          type="button"
          class="mode-btn"
          :class="{ active: filter.mode === 'relative' }"
          :aria-pressed="filter.mode === 'relative'"
          @click="setMode('relative')"
        >
          {{ t('analytics.filter.modeRelative') }}
        </button>
        <button
          type="button"
          class="mode-btn"
          :class="{ active: filter.mode === 'custom' }"
          :aria-pressed="filter.mode === 'custom'"
          @click="setMode('custom')"
        >
          {{ t('analytics.filter.modeCustom') }}
        </button>
      </div>

      <!-- Mode 1: Preset rolling range -->
      <div v-if="isCompact || filter.mode === 'preset'" class="preset-group">
        <button
          type="button"
          v-for="preset in presets"
          :key="preset.value"
          class="preset-btn"
          :class="{ active: filter.preset === preset.value }"
          :aria-pressed="filter.preset === preset.value"
          @click="setPreset(preset.value)"
        >
          {{ preset.label }}
        </button>
      </div>

      <!-- Mode 2: Relative period navigation -->
      <div v-else-if="!isCompact && filter.mode === 'relative'" class="relative-nav">
        <button
          type="button"
          class="nav-btn"
          :aria-label="t('analytics.filter.prev')"
          @click="navigateRelative(-1)"
        >
          <ChevronLeft :size="18" stroke-width="2" />
        </button>

        <div class="period-picker" :class="{ open: periodOpen }">
          <button
            type="button"
            class="period-btn"
            :aria-label="t('analytics.filter.selectPeriod')"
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
              :class="{ active: filter.relativePeriod === 'today' }"
              @click="selectRelativePeriod('today')"
            >
              {{ t('analytics.filter.periodToday') }}
            </button>
            <button
              type="button"
              class="period-item"
              :class="{ active: filter.relativePeriod === 'week' }"
              @click="selectRelativePeriod('week')"
            >
              {{ t('analytics.filter.periodWeek') }}
            </button>
            <button
              type="button"
              class="period-item"
              :class="{ active: filter.relativePeriod === 'month' }"
              @click="selectRelativePeriod('month')"
            >
              {{ t('analytics.filter.periodMonth') }}
            </button>
            <button
              type="button"
              class="period-item"
              :class="{ active: filter.relativePeriod === 'year' }"
              @click="selectRelativePeriod('year')"
            >
              {{ t('analytics.filter.periodYear') }}
            </button>
          </div>
        </div>

        <button
          type="button"
          class="nav-btn"
          :aria-label="t('analytics.filter.next')"
          @click="navigateRelative(1)"
        >
          <ChevronRight :size="18" stroke-width="2" />
        </button>
      </div>

      <!-- Mode 3: Custom date range -->
      <div v-else-if="!isCompact && filter.mode === 'custom'" class="custom-range">
        <div class="date-field">
          <label class="date-field-label">{{ t('analytics.filter.from') }}</label>
          <input
            type="date"
            class="date-input"
            :value="filter.customFrom || ''"
            :max="filter.customTo || undefined"
            @input="onFromInput($event)"
          />
        </div>
        <span class="range-separator">{{ t('common.of') }}</span>
        <div class="date-field">
          <label class="date-field-label">{{ t('analytics.filter.to') }}</label>
          <input
            type="date"
            class="date-input"
            :value="filter.customTo || ''"
            :min="filter.customFrom || undefined"
            @input="onToInput($event)"
          />
        </div>
      </div>
    </div>

    <div class="filter-section" v-if="!isCompact">
      <label class="filter-section-title">{{ t('analytics.filter.account') }}</label>

      <div class="account-choice">
        <label class="account-all">
          <input
            type="checkbox"
            :checked="isAllAccounts"
            @change="toggleAllAccounts"
          />
          <span>{{ t('analytics.filter.allAccounts') }}</span>
        </label>
      </div>

      <div class="account-list" v-if="!isAllAccounts">
        <label
          v-for="account in accounts"
          :key="account.id"
          class="account-item"
        >
          <input
            type="checkbox"
            :checked="isSelected(account.id)"
            @change="toggleAccount(account.id)"
          />
          <span class="account-name">{{ account.name }}</span>
          <span class="account-currency" v-if="account.currency">
            {{ account.currency }}
          </span>
        </label>
      </div>

      <p v-if="accounts.length === 0" class="empty-accounts">
        {{ t('analytics.filter.noAccounts') }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, ChevronLeft, ChevronRight } from '@lucide/vue'
import { useAnalyticsStore } from '@/stores/analytics'
import { useI18n } from '@/locales'
import type { PresetRange, RelativePeriod } from '@/stores/analytics'

const props = defineProps<{
  compact?: boolean
}>()

const store = useAnalyticsStore()
const { t } = useI18n()

const filter = computed(() => store.filter)
const accounts = computed(() => store.accounts)
const isAllAccounts = computed(() => store.isAllAccounts)
const isCompact = computed(() => !!props.compact)

const periodOpen = ref(false)

const presets: { value: PresetRange; label: string }[] = [
  { value: '7d', label: '' },
  { value: '30d', label: '' },
  { value: '12w', label: '' },
  { value: '6m', label: '' },
  { value: '1y', label: '' },
]

const periodLabel = computed(() => {
  const period = filter.value.relativePeriod ?? 'month'
  const offset = filter.value.relativeOffset
  const base =
    period === 'today'
      ? t('analytics.filter.periodToday')
      : period === 'week'
        ? t('analytics.filter.periodWeek')
        : period === 'month'
          ? t('analytics.filter.periodMonth')
          : t('analytics.filter.periodYear')
  if (offset === 0) return `This ${base}`
  if (offset < 0) return `Previous ${base}`
  return `Next ${base}`
})

function setMode(mode: 'preset' | 'relative' | 'custom') {
  store.setMode(mode)
}

function setPreset(preset: PresetRange) {
  store.setPreset(preset)
}

function selectRelativePeriod(period: RelativePeriod) {
  store.setRelativePeriod(period)
  periodOpen.value = false
}

function navigateRelative(delta: number) {
  store.navigateRelative(delta)
  periodOpen.value = false
}

function onFromInput(event: Event) {
  const value = (event.target as HTMLInputElement).value || null
  store.setCustomRange(value, filter.value.customTo)
}

function onToInput(event: Event) {
  const value = (event.target as HTMLInputElement).value || null
  store.setCustomRange(filter.value.customFrom, value)
}

function toggleAllAccounts() {
  store.setSelectedAccounts(isAllAccounts.value ? [] : accounts.value.map((a) => a.id))
}

function isSelected(accountId: string) {
  return filter.value.selectedAccounts.includes(accountId)
}

function toggleAccount(accountId: string) {
  store.toggleAccount(accountId)
}
</script>

<style scoped>
@reference "tailwindcss";

.analytics-filter {
  @apply flex flex-col gap-4;
}

.analytics-filter.compact {
  @apply gap-2;
}

.filter-section {
  @apply flex flex-col gap-2 p-3
    bg-[var(--bg-card)] border border-[var(--border-primary)]
    rounded-[var(--radius)];
}

.analytics-filter.compact .filter-section {
  @apply p-2;
}

.filter-section-title {
  @apply text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider;
}

.mode-segment {
  @apply flex gap-1;
}

.mode-btn {
  @apply flex-1 flex items-center justify-center px-3 py-2 text-sm
    rounded-[var(--radius-sm)] border border-[var(--border-primary)]
    bg-[var(--bg-secondary)] text-[var(--text-primary)]
    hover:bg-[var(--bg-hover)] transition-colors duration-120;
}

.mode-btn.active {
  @apply bg-[var(--accent)] text-white border-[var(--accent)];
}

.preset-group {
  @apply flex flex-wrap gap-1;
}

.preset-btn {
  @apply flex-1 flex items-center justify-center px-3 py-2 text-sm
    rounded-[var(--radius-sm)] border border-[var(--border-primary)]
    bg-[var(--bg-secondary)] text-[var(--text-primary)]
    hover:bg-[var(--bg-hover)] transition-colors duration-120;
}

.preset-btn.active {
  @apply bg-[var(--accent)] text-white border-[var(--accent)];
}

.relative-nav {
  @apply flex items-center justify-between gap-2;
}

.nav-btn {
  @apply flex items-center justify-center p-2 rounded-[var(--radius-sm)]
    min-w-[10px] min-h-[10px]
    bg-[var(--bg-secondary)] text-[var(--text-primary)]
    border border-[var(--border-primary)]
    hover:bg-[var(--bg-hover)] transition-colors duration-120;
  background: transparent;
  border-style: solid;
  cursor: pointer;
}

.period-picker {
  @apply relative flex-1;
}

.period-btn {
  @apply w-full flex items-center justify-between px-3 py-2 text-sm
    rounded-[var(--radius-sm)] border border-[var(--border-primary)]
    bg-[var(--bg-secondary)] text-[var(--text-primary)]
    hover:bg-[var(--bg-hover)] transition-colors duration-120;
  background: transparent;
  border-style: solid;
  cursor: pointer;
  text-align: left;
}

.period-arrow {
  @apply shrink-0;
}

.period-list {
  @apply absolute z-[600] w-full mt-1 rounded-[var(--radius)]
    bg-[var(--bg-card)] border border-[var(--border-primary)]
    shadow-[var(--shadow-lg)] flex flex-col overflow-hidden;
  max-height: 240px;
  overflow-y: auto;
}

.period-item {
  @apply flex items-center justify-between px-3 py-2.5 text-sm
    text-[var(--text-primary)] hover:bg-[var(--bg-hover)]
    transition-colors duration-120;
  background: transparent;
  border: none;
  text-align: left;
  cursor: pointer;
  width: 100%;
}

.period-item.active {
  @apply bg-[var(--bg-active)] text-[var(--accent)] font-medium;
}

.custom-range {
  @apply flex items-center gap-3 flex-wrap;
}

.date-field {
  @apply flex flex-col gap-1;
}

.date-field-label {
  @apply text-xs text-[var(--text-secondary)];
}

.date-input {
  @apply w-[140px] px-2.5 py-1.5 text-sm rounded-[var(--radius-sm)]
    border border-[var(--border-primary)] bg-[var(--bg-input)]
    text-[var(--text-primary)]
    focus-visible:ring-2 focus-visible:ring-[var(--accent)]
    focus-visible:outline-none;
}

.range-separator {
  @apply text-sm text-[var(--text-muted)] self-center;
}

.account-choice {
  @apply flex items-center gap-2;
}

.account-all {
  @apply flex items-center gap-2 cursor-pointer text-sm
    text-[var(--text-primary)] select-none;
}

.account-list {
  @apply flex flex-col gap-1 max-h-[260px] overflow-y-auto;
}

.account-item {
  @apply flex items-center justify-between gap-2 px-3 py-2
    rounded-[var(--radius-sm)] border border-transparent
    bg-[var(--bg-secondary)] text-[var(--text-primary)]
    cursor-pointer hover:bg-[var(--bg-hover)] transition-colors duration-120;
}

.account-item input {
  @apply shrink-0;
}

.account-name {
  @apply flex-1 truncate;
}

.account-currency {
  @apply shrink-0 text-xs text-[var(--text-secondary)];
}

.empty-accounts {
  @apply text-xs text-[var(--text-muted)] text-center;
}
</style>
