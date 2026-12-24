<template>
  <div class="scheduled-card">
    <div class="scheduled-header">
      <div class="scheduled-info">
        <h3 class="scheduled-name">{{ scheduled.name }}</h3>
        <p class="scheduled-description">{{ scheduled.payee_payer || scheduled.note }}</p>
      </div>
      <div class="scheduled-badges">
        <span class="scheduled-type-badge" :class="scheduled.type">{{ scheduled.type }}</span>
        <span v-if="scheduled.active" class="scheduled-status-badge active">{{ t('scheduled.active') }}</span>
        <span v-else class="scheduled-status-badge inactive">{{ t('scheduled.inactive') }}</span>
      </div>
    </div>
    <div class="scheduled-details">
      <div class="detail-item">
        <span class="detail-label">{{ t('scheduled.labelFrequency') }}</span>
        <span class="detail-value">{{ formatFrequency(scheduled.frequency) }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">{{ t('common.amount') }}</span>
        <span class="detail-value amount">{{ formatCurrency(scheduled.amount) }} {{ scheduled.currency }}</span>
      </div>
      <div class="detail-item" v-if="scheduled.next_run">
        <span class="detail-label">{{ t('scheduled.labelNextRun') }}</span>
        <span class="detail-value">{{ formatDate(scheduled.next_run) }}</span>
      </div>
      <div class="detail-item" v-if="scheduled.notification !== 'none'">
        <span class="detail-label">{{ t('scheduled.labelNotification') }}</span>
        <span class="detail-value">{{ formatNotification(scheduled.notification) }}</span>
      </div>
    </div>
    <div class="scheduled-actions">
      <BaseButton variant="secondary" size="sm" @click="$emit('edit', scheduled)">
        {{ t('common.edit') }}
      </BaseButton>
      <BaseButton variant="secondary" size="sm" @click="$emit('toggle', scheduled)">
        {{ scheduled.active ? t('scheduled.pause') : t('scheduled.resume') }}
      </BaseButton>
      <BaseButton variant="danger" size="sm" @click="$emit('delete', scheduled.id)">
        {{ t('common.delete') }}
      </BaseButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BaseButton } from '@/components/ui'
import { useI18n } from '@/locales'
import { useAmount, useDateFormat } from '@/composables'
import type { ScheduledPayment, NotificationTiming } from '@/types'

defineProps<{
  scheduled: ScheduledPayment
}>()

defineEmits<{
  edit: [scheduled: ScheduledPayment]
  toggle: [scheduled: ScheduledPayment]
  delete: [id: string]
}>()

const { t } = useI18n()
const { format } = useAmount()
const { formatDate } = useDateFormat()

const formatCurrency = (num: number) => {
  return format(num)
}

const formatFrequency = (freq: string) => {
  const map: Record<string, string> = {
    one_time: t('scheduled.frequencyOneTime'),
    recurrent: t('scheduled.frequencyRecurrent'),
    daily: t('scheduled.frequencyDaily'),
    weekly: t('scheduled.frequencyWeekly'),
    monthly: t('scheduled.frequencyMonthly'),
    yearly: t('scheduled.frequencyYearly')
  }
  return map[freq] || freq
}

const formatNotification = (timing: NotificationTiming) => {
  const map: Record<NotificationTiming, string> = {
    none: t('scheduled.notificationNone'),
    on_due_date: t('scheduled.notificationOnDueDate'),
    one_day_before: t('scheduled.notificationOneDayBefore'),
    three_days_before: t('scheduled.notificationThreeDaysBefore'),
    week_before: t('scheduled.notificationWeekBefore')
  }
  return map[timing] || timing
}
</script>

<style scoped>
@reference "tailwindcss";

.scheduled-card {
  @apply p-5 flex flex-col gap-4 border border-[var(--border-primary)] bg-[var(--bg-card)] rounded-[var(--radius-lg)];
}

.scheduled-header {
  @apply flex justify-between items-start;
}

.scheduled-info {
  @apply flex-1;
}

.scheduled-name {
  @apply text-base font-semibold mb-1 mt-0 text-[var(--text-primary)];
}

.scheduled-description {
  @apply text-[0.8125rem] m-0 text-[var(--text-muted)];
}

.scheduled-badges {
  @apply flex gap-2 items-center flex-wrap;
}

.scheduled-type-badge {
  @apply text-xs px-2 py-0.5 rounded-full capitalize bg-[var(--bg-primary)] text-[var(--text-muted)];
}

.scheduled-status-badge {
  @apply text-xs px-2 py-0.5 rounded-full;
}

.scheduled-status-badge.active {
  @apply bg-[var(--success-light)] text-[var(--success)];
}

.scheduled-status-badge.inactive {
  @apply bg-[var(--warning-light)] text-[var(--warning)];
}

.scheduled-details { @apply border-t border-t-[var(--border-primary)] flex gap-6 pt-3; }

.detail-item {
  @apply flex flex-col gap-1;
}

.detail-label {
  @apply text-xs uppercase tracking-wider text-[var(--text-muted)];
}

.detail-value {
  @apply text-sm font-medium text-[var(--text-primary)];
}

.detail-value.amount {
  @apply font-semibold text-base;
}

.scheduled-actions { @apply border-t border-t-[var(--border-primary)] flex gap-2 pt-3 mt-2; }
</style>
