<template>
  <div class="transaction-edit-page">
    <header class="page-header">
      <button
        type="button"
        class="back-btn"
        @click="goBack"
        :aria-label="t('common.back')"
      >
        <ArrowLeft class="back-icon" aria-hidden="true" />
      </button>
      <h1 class="page-title">{{ t('transactions.editTransaction') }}</h1>
    </header>

    <form @submit.prevent="handleSubmit" class="transaction-form">
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">{{ t('transactions.labelType') }} *</label>
          <BaseSelect
            v-model="form.type"
            :options="typeOptions"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('transactions.labelDateTime') }} *</label>
          <BaseInput
            v-model="form.date_time"
            type="datetime-local"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('common.amount') }} *</label>
          <BaseInput
            v-model.number="form.amount"
            type="number"
            :min="0"
            :step="0.01"
            required
            :placeholder="t('transactions.placeholderAmount')"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('common.currency') }} *</label>
          <BaseSelect
            v-model="form.currency"
            :options="currencyOptions"
            required
          />
        </div>

        <div class="form-group" v-if="form.type !== 'transfer'">
          <label class="form-label">{{ t('common.account') }} *</label>
          <BaseSelect
            v-model="form.from_account_id"
            :options="accountOptions"
            required
          />
        </div>

        <div class="form-group" v-if="form.type === 'transfer'">
          <label class="form-label">{{ t('common.fromAccount') }} *</label>
          <BaseSelect
            v-model="form.from_account_id"
            :options="accountOptions"
            required
          />
        </div>

        <div class="form-group" v-if="form.type === 'transfer'">
          <label class="form-label">{{ t('common.toAccount') }} *</label>
          <BaseSelect
            v-model="form.to_account_id"
            :options="toAccountOptions"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('common.category') }}</label>
          <BaseSelect
            v-model="form.category_id"
            :options="categoryOptions"
            placeholder="Select category (optional)"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('common.paymentType') }}</label>
          <BaseInput
            v-model="form.payment_type"
            :placeholder="t('transactions.placeholderPaymentType')"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('transactions.labelPayeePayer') }}</label>
          <BaseInput
            v-model="form.payee_payer"
            :placeholder="t('transactions.placeholderPayeePayer')"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('transactions.labelLabels') }}</label>
          <BaseInput
            v-model="form.labels"
            :placeholder="t('transactions.placeholderLabels')"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('common.note') }}</label>
          <textarea
            v-model="form.note"
            class="form-textarea"
            rows="3"
            :placeholder="t('common.optionalNote')"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('transactions.labelPlace') }}</label>
          <BaseInput
            v-model="form.place_name"
            :placeholder="t('common.locationName')"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('common.status') }} *</label>
          <BaseSelect
            v-model="form.status"
            :options="statusOptions"
            required
          />
        </div>

        <div class="form-group" v-if="form.type === 'expense' || form.type === 'income'">
          <label class="form-label">{{ t('common.warrantyUntil') }}</label>
          <BaseInput
            v-model="form.warranty_until"
            type="date"
          />
        </div>
      </div>

      <div class="form-actions">
        <BaseButton
          type="button"
          variant="secondary"
          @click="goBack"
        >
          {{ t('common.cancel') }}
        </BaseButton>
        <BaseButton
          type="submit"
          :disabled="isSubmitting"
        >
          {{ t('common.save') }}
        </BaseButton>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  transactionRepository,
  accountRepository,
  categoryRepository,
  currencyRepository
} from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'
import type {
  Transaction,
  TransactionType,
  TransactionStatus,
  Account,
  Category
} from '@/types'
import { BaseButton, BaseInput, BaseSelect } from '@/components/ui'
import { ArrowLeft } from '@lucide/vue'
import { useLogger } from '@/composables'

const logger = useLogger()

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
const { t } = useI18n()
const settingsStore = useSettingsStore()
const router = useRouter()
const route = useRoute()

const transaction = ref<Transaction | null>(null)
const accounts = ref<Account[]>([])
const categories = ref<Category[]>([])
const currencies = ref<string[]>([])
const isSubmitting = ref(false)

const form = ref<{
  type: TransactionType
  date_time: string
  amount: string
  currency: string
  from_account_id: string
  to_account_id: string
  category_id: string
  payment_type: string
  payee_payer: string
  labels: string
  note: string
  place_name: string
  warranty_until: string
  status: TransactionStatus
}>({
  type: 'expense',
  date_time: '',
  amount: '0',
  currency: settingsStore.baseCurrency,
  from_account_id: '',
  to_account_id: '',
  category_id: '',
  payment_type: '',
  payee_payer: '',
  labels: '',
  note: '',
  place_name: '',
  warranty_until: '',
  status: 'cleared'
})

const typeOptions = [
  { value: 'income', label: t('transactions.typeIncome') },
  { value: 'expense', label: t('transactions.typeExpense') },
  { value: 'transfer', label: t('transactions.typeTransfer') }
]

const statusOptions = [
  { value: 'cleared', label: t('transactions.statusCleared') },
  { value: 'pending', label: t('transactions.statusPending') }
]

const currencyOptions = computed(() =>
  currencies.value.map((c) => ({ value: c, label: c }))
)

const accountOptions = computed(() =>
  accounts.value.map((a) => ({ value: a.id, label: a.name }))
)

const toAccountOptions = computed(() => {
  const fromId = form.value.from_account_id
  return accounts.value
    .filter((a) => a.id !== fromId)
    .map((a) => ({ value: a.id, label: a.name }))
})

const categoryOptions = computed(() =>
  categories.value
    .filter((c) => !c.children || c.children.length === 0)
    .map((c) => ({ value: c.id, label: c.path || c.name }))
)

const goBack = () => {
  router.back()
}

const loadTransaction = async () => {
  const id = route.params.id as string
  logger.info('[TransactionEditView] loading transaction', { id })
  const tx = await txRepo.findById(id)
  if (!tx) return
  transaction.value = tx
  form.value = {
    type: tx.type,
    date_time: tx.date_time,
    amount: String(tx.amount),
    currency: tx.currency,
    from_account_id: tx.from_account_id ?? '',
    to_account_id: tx.to_account_id ?? '',
    category_id: tx.category_id ?? '',
    payment_type: tx.payment_type,
    payee_payer: tx.payee_payer,
    labels: Array.isArray(tx.labels) ? tx.labels.join(', ') : (tx.labels ?? ''),
    note: tx.note,
    place_name: tx.place_name,
    warranty_until: tx.warranty_until ?? '',
    status: tx.status
  }
}

const loadReferenceData = async () => {
  accounts.value = (await acctRepo.findAll()).filter((a) => !a.archived)
  categories.value = await catRepo.findAll()
  currencies.value = (await currencyRepo.findPicked()).map((c) => c.code)
}

watch(() => form.value.type, (newType) => {
  if (newType === 'transfer') {
    if (!form.value.to_account_id && form.value.from_account_id) {
      const match = accounts.value.find((a) => a.id !== form.value.from_account_id)
      form.value.to_account_id = match ? match.id : ''
    }
  }
})

const handleSubmit = async () => {
  if (!transaction.value) return
  isSubmitting.value = true
  try {
    logger.info('[TransactionEditView] updating transaction', {
      id: transaction.value.id,
      data: form.value
    })
    await txRepo.update(transaction.value.id, {
      ...form.value,
      amount: Number(form.value.amount),
      from_account_id: form.value.from_account_id || null,
      to_account_id: form.value.to_account_id || null,
      category_id: form.value.category_id || null,
      warranty_until: form.value.warranty_until || null,
      updated_at: new Date().toISOString()
    } as Transaction)
    logger.info('[TransactionEditView] transaction updated')
    goBack()
  } catch (err) {
    console.error('[TransactionEditView] update failed', err)
  } finally {
    isSubmitting.value = false
  }
}

onMounted(async () => {
  await loadReferenceData()
  await loadTransaction()
})
</script>

<style scoped>
@reference "tailwindcss";

.transaction-edit-page {
  @apply min-h-screen flex flex-col bg-[var(--bg-primary)];
}

.page-header {
  @apply flex justify-between items-start px-4 py-4 bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.page-header svg,
.page-header [class*="lucide-icon"],
.page-header i {
  @apply mr-2;
}

.back-btn {
  @apply flex items-center justify-center rounded-lg bg-[var(--bg-hover)] text-[var(--text-primary)] shrink-0;
}

.back-icon {
  @apply w-5 h-5;
}

.page-title {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)];
}

.transaction-form {
  @apply px-4 py-5;
}

.form-grid {
  @apply grid gap-4;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
}

.form-group {
  @apply flex flex-col gap-1.5;
}

.form-label {
  @apply text-[0.8125rem] font-medium text-[var(--text-primary)];
}

.form-textarea {
  @apply w-full px-3 py-2 text-sm font-sans resize-y transition-[border-color,box-shadow] duration-150 ease-in-out border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] focus-visible:border-[var(--border-focus)] focus-visible:ring-3 focus-visible:ring-[var(--accent-light)] focus-visible:outline-none placeholder-[var(--text-muted)]; border-radius: var(--radius);
}

.form-actions {
  @apply flex justify-end gap-3 mt-6 px-4;
}
</style>
