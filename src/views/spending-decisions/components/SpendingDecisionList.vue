<template>
  <ul class="decision-list">
    <li v-for="d in decisions" :key="d.id" class="decision-item">
      <div class="item-wrap" :class="{ 'item-wrap--ready': d.status === 'ready_for_validation' }">
        <div class="item-header">
          <div class="item-title">{{ d.itemName }}</div>
          <div class="item-badge" :class="`badge-${d.category}`">
            {{ categoryLabel(d.category) }}
          </div>
        </div>

        <div class="item-meta">
          <span class="meta-amount">{{ formatAmount(d.amount, d.currency) }}</span>
          <span class="meta-divider">·</span>
          <span class="meta-currency">{{ d.currency }}</span>
          <span class="meta-divider">·</span>
          <span class="meta-status" :class="`status-${d.status}`">
            {{ statusLabel(d.status) }}
          </span>
        </div>

        <div class="item-timer" v-if="d.status === 'waiting' || d.status === 'ready_for_validation'">
          <span class="timer-label">{{ t('spendingDecisions.timer.remaining') }}</span>
          <span class="timer-value">{{ timeRemaining(d) }}</span>
        </div>

        <div class="item-actions">
          <BaseButton
            v-if="d.status === 'waiting'"
            variant="ghost"
            size="sm"
            @click.stop="handleEdit(d.id)"
          >
            {{ t('spendingDecisions.btn.edit') }}
          </BaseButton>
          <BaseButton
            v-if="d.status === 'waiting'"
            variant="danger"
            size="sm"
            @click.stop="handleDelete(d.id)"
          >
            {{ t('common.delete') }}
          </BaseButton>
          <BaseButton
            v-if="d.status === 'ready_for_validation'"
            variant="primary"
            size="sm"
            @click.stop="handleValidate(d.id)"
          >
            {{ t('spendingDecisions.btn.validate') }}
          </BaseButton>
          <BaseButton
            v-if="d.status === 'ready_for_validation'"
            variant="secondary"
            size="sm"
            @click.stop="handleExtend3d(d.id)"
          >
            {{ t('spendingDecisions.btn.extend3d') }}
          </BaseButton>
          <BaseButton
            v-if="d.status === 'waiting'"
            variant="secondary"
            size="sm"
            @click.stop="handleExtend3d(d.id)"
          >
            {{ t('spendingDecisions.btn.extend3d') }}
          </BaseButton>
        </div>
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'
import type { SpendingDecision } from '@/types/spending-decision'
import { BaseButton } from '@/components/ui'

const props = defineProps<{
  decisions: SpendingDecision[]
  loading: boolean
}>()

const emit = defineEmits<{
  edit: [id: string]
  delete: [id: string]
  validate: [id: string]
  extend3d: [id: string]
}>()

const { t } = useI18n()

const handleEdit = (id: string) => emit('edit', id)
const handleDelete = (id: string) => emit('delete', id)
const handleValidate = (id: string) => emit('validate', id)
const handleExtend3d = (id: string) => emit('extend3d', id)

const categoryLabel = (category: string) => {
  const map: Record<string, string> = {
    small: t('spendingDecisions.category.small'),
    medium: t('spendingDecisions.category.medium'),
    large: t('spendingDecisions.category.large'),
  }
  return map[category] || category
}

const statusLabel = (status: string) => {
  const map: Record<string, string> = {
    waiting: t('spendingDecisions.status.waiting'),
    ready_for_validation: t('spendingDecisions.status.readyForValidation'),
    approved: t('spendingDecisions.status.approved'),
    rejected: t('spendingDecisions.status.rejected'),
    extended: t('spendingDecisions.status.extended'),
  }
  return map[status] || status
}

const formatAmount = (amount: number, currency: string) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
  }).format(amount)
}

const timeRemaining = (d: SpendingDecision) => {
  if (!d.expiresAt) return '-'
  const now = new Date()
  const expires = new Date(d.expiresAt)
  const diffMs = expires.getTime() - now.getTime()
  if (diffMs <= 0) return t('spendingDecisions.timer.expired')
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffHours / 24)
  const remainingHours = diffHours % 24
  if (diffDays > 0) {
    return `${diffDays}d ${remainingHours}h`
  }
  return `${remainingHours}h`
}
</script>

<style scoped>
@reference "tailwindcss";

.decision-list {
  @apply list-none p-0 m-0 space-y-2;
}

.decision-item {
  @apply w-full;
}

.item-wrap {
  @apply flex flex-col gap-2 px-4 py-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-card)] dark:bg-[var(--bg-card)];
}

.item-wrap--ready {
  @apply border-[var(--accent)] bg-[var(--bg-hover)] dark:bg-[var(--bg-hover)];
}

.item-header {
  @apply flex items-center justify-between gap-2;
}

.item-title {
  @apply font-semibold text-[var(--text-primary)] text-sm;
}

.item-badge {
  @apply px-2 py-0.5 rounded-full text-xs font-medium border border-transparent;
}

.badge-small {
  @apply bg-[var(--success-light)] text-[var(--success)] dark:bg-[var(--success-light)] dark:text-[var(--success)];
}

.badge-medium {
  @apply bg-[var(--warning-light)] text-[var(--warning)] dark:bg-[var(--warning-light)] dark:text-[var(--warning)];
}

.badge-large {
  @apply bg-[var(--error-light)] text-[var(--error)] dark:bg-[var(--error-light)] dark:text-[var(--error)];
}

.item-meta {
  @apply flex items-center gap-1 text-[var(--text-muted)] text-xs;
}

.meta-amount {
  @apply font-semibold text-[var(--text-primary)] tabular-nums;
}

.meta-divider {
  @apply mx-0.5;
}

.meta-status {
  @apply font-medium;
}

.status-waiting {
  @apply text-[var(--text-muted)];
}

.status-ready_for_validation {
  @apply text-[var(--accent)] font-bold;
}

.status-approved {
  @apply text-[var(--success)];
}

.status-rejected {
  @apply text-[var(--error)];
}

.status-extended {
  @apply text-[var(--warning)];
}

.item-timer {
  @apply flex items-center gap-1 text-xs font-mono text-[var(--text-secondary)];
}

.timer-label {
  @apply text-[var(--text-muted)];
}

.item-actions {
  @apply flex items-center gap-2;
}
</style>
