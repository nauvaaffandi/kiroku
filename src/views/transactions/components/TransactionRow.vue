<template>
  <tr :class="['transaction-row', `type-${transaction.type}`, transaction.status]">
    <td class="cell-date">
      <time>{{ formatDate(transaction.date_time) }} {{ formatTime(transaction.date_time) }}</time>
    </td>
    <td class="cell-type">
      <span :class="['type-badge', typeBadgeClass(transaction.type)]">{{ typeLabel(transaction.type) }}</span>
    </td>
    <td class="cell-amount" :class="amountClass">
      {{ formatRowAmount(transaction.amount, transaction.type) }}
    </td>
    <td class="cell-category">
      <span v-if="category" class="category-cell">
        <span class="category-dot" :style="{ backgroundColor: category.color || 'var(--text-muted)' }" aria-hidden="true" />
        <span class="category-name">{{ translate(category) }}</span>
      </span>
      <span v-else class="placeholder-text">—</span>
    </td>
    <td class="cell-account">
      <span v-if="fromAccount">{{ fromAccount.name }}</span>
      <span v-else class="placeholder-text">—</span>
      <span v-if="transaction.type === 'transfer' && toAccount" class="transfer-arrow">→ {{ toAccount.name }}</span>
    </td>
    <td class="cell-note">{{ transaction.note || '—' }}</td>
    <td class="cell-status">
      <span :class="['status-badge', statusBadgeClass(transaction.status)]">{{ statusLabel(transaction.status) }}</span>
    </td>
    <td class="cell-actions">
      <CrudActions
        :record="transaction"
        :record-id="transaction.id"
        :edit-label="t('transactions.editTransaction')"
        :delete-label="t('transactions.deleteTransaction')"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
      />
    </td>
  </tr>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CrudActions } from '@/components/ui'
import { categoryRepository, accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useAmount } from '@/composables'
import { useCategoryName } from '@/utils/categoryName'
import { useI18n } from '@/locales'
import { useDateFormat } from '@/composables'
import type { Transaction } from '@/types'
import { useLogger } from '@/composables'
import { isDev } from '@/utils/env'

const logger = useLogger()

interface Props {
  transaction: Transaction
}

const props = defineProps<Props>()
defineEmits<{
  edit: [transaction: Transaction]
  delete: [id: string]
}>()

const catRepo = useRepositoryProxy(categoryRepository, 'category')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const { format } = useAmount()
const { translate } = useCategoryName()
const { formatDate, formatTime } = useDateFormat()

const { t } = useI18n()

const TYPE_LABELS: Record<string, string> = {
  income: t('transactions.typeIncome'),
  expense: t('transactions.typeExpense'),
  transfer: t('transactions.typeTransfer'),
}

const categories = ref<any[]>([])
const accounts = ref<any[]>([])

onMounted(async () => {
  [categories.value, accounts.value] = await Promise.all([
    catRepo.findAll(),
    acctRepo.findAll()
  ])
  if (isDev()) logger.trace('[TransactionRow] rendering transaction', {
    id: props.transaction.id,
    type: props.transaction.type,
    amount: props.transaction.amount
  })
})

const category = computed(() => categories.value.find(c => c.id === props.transaction.category_id))
const fromAccount = computed(() => accounts.value.find(a => a.id === props.transaction.from_account_id))
const toAccount = computed(() => accounts.value.find(a => a.id === props.transaction.to_account_id))

const typeLabel = (type: string) => {
  return TYPE_LABELS[type] ?? type
}

const typeBadgeClass = (type: string) => {
  return type === 'income' ? 'income' : type === 'expense' ? 'expense' : 'transfer'
}

const statusLabel = (status: string) => {
  return status === 'pending' ? t('transactions.statusPending') : t('transactions.statusCleared')
}

const statusBadgeClass = (status: string) => {
  return status === 'pending' ? 'pending' : 'cleared'
}

const amountClass = computed(() => {
  if (props.transaction.type === 'income') return 'positive'
  if (props.transaction.type === 'expense') return 'negative'
  return 'neutral'
})

const formatRowAmount = (amount: number, type: 'income' | 'expense' | 'transfer') => {
  if (isDev()) logger.debug('[TransactionRow] formatting amount', { amount, type })
  return format(amount, { type })
}
</script>

<style scoped>
@reference "tailwindcss";

.transaction-row {
  @apply hover:bg-[var(--bg-hover)] transition-colors duration-120 ease-out;
}

.cell-date {
  @apply whitespace-nowrap text-xs text-[var(--text-primary)];
}

.cell-type {
  @apply whitespace-nowrap;
}

.type-badge {
  @apply inline-block px-2 py-0.5 text-[0.625rem] font-medium rounded-full whitespace-nowrap;
}

.type-badge.income {
  @apply bg-[var(--success-light)] text-[var(--success)];
}

.type-badge.expense {
  @apply bg-[var(--error-light)] text-[var(--error)];
}

.type-badge.transfer {
  @apply bg-[var(--accent-light)] text-[var(--accent)];
}

.cell-amount {
  @apply font-semibold tabular-nums text-right text-xs;
}

.cell-amount.positive {
  @apply text-[var(--success)];
}

.cell-amount.negative,
.cell-amount.neutral {
  @apply text-[var(--text-primary)];
}

.cell-category {
  @apply max-w-[140px] text-xs;
}

.category-cell {
  @apply flex items-center gap-1.5;
}

.category-dot {
  @apply w-1.5 h-1.5 rounded-full shrink-0;
}

.category-name {
  @apply truncate text-[var(--text-primary)];
}

.placeholder-text {
  @apply text-[var(--text-muted)];
}

.cell-account {
  @apply text-xs max-w-[130px];
}

.transfer-arrow {
  @apply ml-2 font-medium text-[var(--accent)];
}

.cell-note {
  @apply max-w-[160px] text-xs overflow-hidden text-ellipsis whitespace-nowrap text-[var(--text-secondary)];
}

.cell-status {
  @apply whitespace-nowrap;
}

.status-badge {
  @apply inline-block px-2 py-0.5 text-[0.625rem] font-medium rounded-full whitespace-nowrap;
}

.status-badge.cleared {
  @apply bg-[var(--success-light)] text-[var(--success)];
}

.status-badge.pending {
  @apply bg-[var(--warning-light)] text-[var(--warning)];
}

.cell-actions {
  @apply whitespace-nowrap w-[60px];
}
</style>
