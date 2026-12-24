<template>
  <div class="recurrency-widget">
    <div class="recurrency-group">
      <label class="recurrency-label">{{ t('scheduled.labelRepeat') }}</label>
      <BaseSelect
        v-model="recurrency.repeat"
        :options="repeatOptions"
        :placeholder="t('scheduled.placeholderRepeat')"
      />
    </div>

    <div class="recurrency-group">
      <label class="recurrency-label">{{ t('scheduled.labelInterval') }}</label>
      <div class="interval-row">
        <BaseInput
          v-model="intervalStr"
          type="number"
          :min="1"
          :placeholder="t('scheduled.placeholderInterval')"
          @input="onIntervalInput"
        />
        <span class="interval-unit">{{ repeatUnitLabel(recurrency.repeat) }}</span>
      </div>
    </div>

    <!-- input ke 3: dinamis berdasarkan repeat freq -->
    <div v-if="recurrency.repeat === 'weekly'" class="recurrency-group">
      <label class="recurrency-label">{{ t('scheduled.labelWeekdays') }}</label>
      <div class="weekday-picker">
        <button
          v-for="d in weekdays"
          :key="d"
          :class="['weekday-btn', { active: selectedWeekdays.includes(d) }]"
          @click="toggleWeekday(d)"
        >
          {{ weekdayLabel(d) }}
        </button>
      </div>
    </div>

    <div v-else-if="recurrency.repeat === 'monthly'" class="recurrency-group">
      <label class="recurrency-label">{{ t('scheduled.labelMonthlyMode') }}</label>
      <div class="monthly-mode">
        <label class="monthly-radio">
          <input
            type="radio"
            v-model="recurrency.monthly_mode"
            value="same_day"
          />
          {{ t('scheduled.labelSameDay') }}
        </label>
        <label class="monthly-radio">
          <input
            type="radio"
            v-model="recurrency.monthly_mode"
            value="fourth_saturday"
          />
          {{ t('scheduled.labelFourthSaturday') }}
        </label>
      </div>
    </div>

    <!-- input ke 4: end type -->
    <div class="recurrency-group">
      <label class="recurrency-label">{{ t('scheduled.labelEndType') }}</label>
      <BaseSelect
        v-model="recurrency.end_type"
        :options="endTypeOptions"
        :placeholder="t('scheduled.placeholderEndType')"
      />
    </div>

    <div v-if="recurrency.end_type === 'until_date'" class="recurrency-group">
      <label class="recurrency-label">{{ t('scheduled.labelEndDate') }}</label>
      <BaseInput
        v-model="endDateStr"
        type="date"
        :placeholder="t('scheduled.placeholderEndDate')"
        @input="onEndDateInput"
      />
    </div>

    <div v-else-if="recurrency.end_type === 'count'" class="recurrency-group">
      <label class="recurrency-label">{{ t('scheduled.labelOccurrences') }}</label>
      <BaseInput
        v-model="occurrencesStr"
        type="number"
        :min="1"
        :placeholder="t('scheduled.placeholderOccurrences')"
        @input="onOccurrencesInput"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { BaseSelect, BaseInput } from '@/components/ui'
import { useI18n } from '@/locales'
import type { RecurrencyConfig, RepeatFreq } from '@/types'

const { t } = useI18n()

interface Props {
  modelValue: RecurrencyConfig | null
}

const defaultConfig: RecurrencyConfig = {
  repeat: 'monthly',
  interval: 1,
  weekdays: [],
  monthly_mode: 'same_day',
  end_type: 'forever',
  end_date: null,
  occurrences: null
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => ({
    repeat: 'monthly',
    interval: 1,
    weekdays: [],
    monthly_mode: 'same_day',
    end_type: 'forever',
    end_date: null,
    occurrences: null
  })
})

const emit = defineEmits<{
  'update:modelValue': [value: RecurrencyConfig]
}>()

const recurrency = ref<RecurrencyConfig>({ ...defaultConfig, ...props.modelValue })

watch(() => props.modelValue, (val) => {
  if (val) {
    recurrency.value = { ...defaultConfig, ...val }
  }
})

const intervalStr = ref(String(recurrency.value.interval))
const occurrencesStr = ref(recurrency.value.occurrences != null ? String(recurrency.value.occurrences) : '')
const endDateStr = ref(recurrency.value.end_date ?? '')

const onIntervalInput = (val: string) => {
  const n = parseInt(val, 10)
  if (!isNaN(n) && n >= 1) {
    recurrency.value.interval = n
  }
  intervalStr.value = val
}

const onOccurrencesInput = (val: string) => {
  const n = parseInt(val, 10)
  if (!isNaN(n) && n >= 1) {
    recurrency.value.occurrences = n
  } else if (val === '') {
    recurrency.value.occurrences = null
  }
  occurrencesStr.value = val
}

const onEndDateInput = (val: string) => {
  recurrency.value.end_date = val || null
  endDateStr.value = val
}

watch(recurrency, (val) => {
  intervalStr.value = String(val.interval)
  occurrencesStr.value = val.occurrences != null ? String(val.occurrences) : ''
  endDateStr.value = val.end_date ?? ''
  emit('update:modelValue', { ...val })
}, { deep: true })

const repeatOptions = [
  { value: 'daily', label: t('scheduled.frequencyDaily') },
  { value: 'weekly', label: t('scheduled.frequencyWeekly') },
  { value: 'monthly', label: t('scheduled.frequencyMonthly') },
  { value: 'yearly', label: t('scheduled.frequencyYearly') }
]

const endTypeOptions = [
  { value: 'forever', label: t('scheduled.endForever') },
  { value: 'until_date', label: t('scheduled.endUntilDate') },
  { value: 'count', label: t('scheduled.endForCount') }
]

const weekdays = [0, 1, 2, 3, 4, 5, 6]

const selectedWeekdays = computed(() => recurrency.value.weekdays ?? [])

const toggleWeekday = (d: number) => {
  const idx = selectedWeekdays.value.indexOf(d)
  const next = [...selectedWeekdays.value]
  if (idx >= 0) {
    next.splice(idx, 1)
  } else {
    next.push(d)
  }
  recurrency.value.weekdays = next.sort((a, b) => a - b)
}

const repeatUnitLabel = (freq: RepeatFreq) => {
  const map: Record<RepeatFreq, string> = {
    daily: t('scheduled.unitDay'),
    weekly: t('scheduled.unitWeek'),
    monthly: t('scheduled.unitMonth'),
    yearly: t('scheduled.unitYear')
  }
  return map[freq]
}

const weekdayLabel = (d: number) => {
  const map: Record<number, string> = {
    0: t('scheduled.daySun'),
    1: t('scheduled.dayMon'),
    2: t('scheduled.dayTue'),
    3: t('scheduled.dayWed'),
    4: t('scheduled.dayThu'),
    5: t('scheduled.dayFri'),
    6: t('scheduled.daySat')
  }
  return map[d]
}
</script>

<style scoped>
@reference "tailwindcss";

.recurrency-widget {
  @apply space-y-4;
}

.recurrency-group {
  @apply flex flex-col gap-2;
}

.recurrency-label {
  @apply text-xs font-medium text-[var(--text-primary)];
}

.interval-row {
  @apply flex items-center gap-2;
}

.interval-unit {
  @apply text-sm text-[var(--text-muted)] whitespace-nowrap;
}

.weekday-picker {
  @apply grid grid-cols-7 gap-2;
}

.weekday-btn {
  @apply h-10 rounded border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] text-xs font-medium transition-colors;
}

.weekday-btn.active {
  @apply bg-[var(--accent)] text-[var(--text-inverse)] border-[var(--accent)];
}

.monthly-mode {
  @apply flex gap-4;
}

.monthly-radio {
  @apply flex items-center gap-2;
}

.monthly-radio input {
  @apply w-4 h-4;
}
</style>
