<template>
  <div v-if="activeDay" class="modal-backdrop" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <h3>{{ t('calendar.dayTransactions', { date: activeDay.date }) }}</h3>
      <div class="detail-list">
        <div v-for="txn in activeDay.transactions" :key="txn.id" class="detail-item">
          <span :class="['badge', txn.type === 'income' ? 'badge-success' : 'badge-danger']">
            {{ txn.type === 'income' ? t('transactions.typeIncome') : t('transactions.typeExpense') }}
          </span>
          <div class="detail-info">
            <span class="detail-name">{{ txn.name }}</span>
            <span class="detail-cat">{{ txn.category }}</span>
          </div>
          <span :class="['detail-amt', txn.type === 'income' ? 'text-success' : 'text-danger']">
            {{ txn.type === 'income' ? '+' : '-' }}{{ formatCurrency(txn.amount) }}
          </span>
        </div>
        <div v-for="txn in activeDay.scheduled" :key="txn.id" class="detail-item scheduled-item">
          <span class="badge badge-warning">{{ t('calendar.scheduledBadge') }}</span>
          <div class="detail-info">
            <span class="detail-name">{{ txn.name }}</span>
            <span class="detail-cat">{{ txn.category }}</span>
          </div>
          <span class="detail-amt">{{ formatCurrency(txn.amount) }}</span>
        </div>
        <div v-if="activeDay.transactions.length === 0 && activeDay.scheduled.length === 0" class="empty-msg">
          {{ t('calendar.noTransactions') }}
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn-primary" @click="$emit('add-transaction', activeDay.date)">{{ t('calendar.addTransaction') }}</button>
        <button class="btn-secondary" @click="$emit('close')">{{ t('common.close') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DisplayDay } from '@/types'
import { useI18n } from '@/locales'
import { useAmount } from '@/composables'

const { t } = useI18n()
const { format } = useAmount()

defineProps<{
  activeDay: DisplayDay | null
}>()

defineEmits(['close', 'add-transaction'])

function formatCurrency(val: number): string {
  return format(val)
}
</script>

<style scoped>
@reference "tailwindcss";
.modal-backdrop {
  background-color: rgba(0, 0, 0, 0.5);
  @apply fixed inset-0 flex items-center justify-center z-50 p-4;
}
.modal-content {
  @apply rounded max-w-md w-full p-6 flex flex-col gap-4 border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-[var(--shadow-xl)];
}
.modal-content h3 {
  @apply text-lg font-semibold m-0 text-[var(--text-primary)];
}
.detail-list {
  @apply flex flex-col gap-2 max-h-[300px] overflow-y-auto;
}
.detail-item {
  @apply flex items-center justify-between p-2 rounded-sm gap-3 bg-[var(--bg-secondary)];
}
.detail-info {
  @apply flex flex-col flex-1 min-w-0;
}
.detail-name {
  @apply text-sm font-medium text-[var(--text-primary)];
}
.detail-cat {
  @apply text-xs text-[var(--text-muted)];
}
.detail-amt {
  @apply text-sm font-bold;
}
.detail-amt.text-success {
  @apply text-[var(--success)];
}
.detail-amt.text-danger {
  @apply text-[var(--error)];
}
.badge {
  @apply px-2 py-0.5 text-xs rounded-full font-medium;
}
.badge-success {
  @apply bg-[var(--success-light)] text-[var(--success)];
}
.badge-danger {
  @apply bg-[var(--error-light)] text-[var(--error)];
}
.badge-warning {
  @apply bg-[var(--warning-light)] text-[var(--warning)];
}
.empty-msg {
  @apply text-center p-4 text-sm text-[var(--text-muted)];
}
.modal-actions {
  @apply flex justify-end gap-2 mt-2;
}
.btn-primary {
  @apply px-4 py-2 rounded-sm text-sm font-medium cursor-pointer hover:bg-[var(--accent-hover)] bg-[var(--accent)] text-white;
}
.btn-secondary {
  @apply px-4 py-2 rounded-sm text-sm font-medium cursor-pointer hover:bg-[var(--bg-hover)] border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)];
}
</style>