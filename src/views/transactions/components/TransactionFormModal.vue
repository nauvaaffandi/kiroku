<template>
  <BaseModal
    v-model="isOpen"
    :title="isEditing ? t('transactions.editTransaction') : t('transactions.createTransaction')"
    size="lg"
    @update:modelValue="$emit('update:modelValue', $event)"
  >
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
          <label class="form-label">{{ t('transactions.labelDate') }} *</label>
          <BaseInput
            v-model="form.date"
            type="date"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('transactions.labelTime') }} *</label>
          <BaseInput
            v-model="form.time"
            type="time"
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
          <button
            type="button"
            class="category-picker-trigger"
            @click="showCategoryPicker = true"
            :aria-label="t('common.category')"
          >
            <span class="category-value">{{ selectedCategoryName || t('transactions.placeholderCategoryOptional') }}</span>
          </button>
        </div>

        <CategoryPicker
          v-if="showCategoryPicker"
          :model-value="form.category_id"
          :categories="props.categories"
          @update:model-value="onCategoryPicked"
          @close="showCategoryPicker = false"
          @edit="onEditCategory"
        />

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

      <div class="modal-actions">
        <BaseButton type="button" variant="secondary" @click="isOpen = false">
          {{ t('common.cancel') }}
        </BaseButton>
        <BaseButton type="submit">
          {{ isEditing ? t('common.save') : t('transactions.createTransaction') }}
        </BaseButton>
      </div>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted } from 'vue'
import { BaseModal, BaseInput, BaseSelect, BaseButton } from '@/components/ui'
import { useI18n } from '@/locales'
import { currencyRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useDefaultAccount } from '@/composables/useDefaultAccount'
import { composeDateTime, splitDateTime } from '@/utils'
import { useCategoryName } from '@/utils/categoryName'
import { CategoryPicker } from '@/widgets'
import type { Transaction, Category, Account, TransactionType, TransactionStatus } from '@/types'
import { useSettingsStore } from '@/stores/settings'

interface Props {
  modelValue: boolean
  transaction?: Transaction | null
  accounts: Account[]
  categories: Category[]
  initialDateTime?: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: Partial<Transaction>]
}>()

const { t } = useI18n()
const { translate } = useCategoryName()

const settingsStore = useSettingsStore()
const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
const currencies = ref<string[]>([])

const fetchCurrencies = async () => {
  currencies.value = (await currencyRepo.findPicked()).map((c) => c.code)
}

onMounted(() => {
  fetchCurrencies()
})

const currencyOptions = computed(() => currencies.value.map(c => ({ value: c, label: c })))

const defaultCurrency = computed(() => settingsStore.baseCurrency)

const isOpen = ref(props.modelValue)
const isEditing = computed(() => !!props.transaction)
const defaultAccount = useDefaultAccount()
const showCategoryPicker = ref(false)

const selectedCategoryName = computed(() => {
  if (!form.value.category_id) return ''
  const cat = (props.categories || []).find((c) => c.id === form.value.category_id)
  return cat ? translate(cat) : ''
})

function onCategoryPicked(id: string) {
  form.value.category_id = id
  showCategoryPicker.value = false
}

function onEditCategory() {
  showCategoryPicker.value = false
}

interface FormData {
  type: TransactionType
  date: string
  time: string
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
}

const defaultForm = (): FormData => {
  const now = new Date().toISOString()
  return {
    type: 'expense',
    date: now.slice(0, 10),
    time: now.slice(11, 16),
    amount: '0',
    currency: defaultCurrency.value,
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
  }
}

const form = ref<FormData>(defaultForm())

const typeOptions = [
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfer' }
]

const statusOptions = [
  { value: 'cleared', label: 'Cleared' },
  { value: 'pending', label: 'Pending' }
]

const accountOptions = computed(() => (props.accounts || []).map(a => ({
  value: a.id,
  label: a.name
})))

const toAccountOptions = computed(() => {
  const fromId = form.value.from_account_id
  return (props.accounts || [])
    .filter(a => a.id !== fromId)
    .map(a => ({ value: a.id, label: a.name }))
})

watch(() => props.modelValue, async (val) => {
  isOpen.value = val
  if (val && props.transaction) {
    const { date, time } = splitDateTime(props.transaction.date_time)
    form.value = {
      type: props.transaction.type,
      date: date,
      time: time,
      amount: String(props.transaction.amount),
      currency: props.transaction.currency,
      from_account_id: props.transaction.from_account_id || '',
      to_account_id: props.transaction.to_account_id || '',
      category_id: props.transaction.category_id || '',
      payment_type: props.transaction.payment_type || '',
      payee_payer: props.transaction.payee_payer || '',
       labels: Array.isArray(props.transaction.labels) ? props.transaction.labels.join(', ') : (props.transaction.labels || ''),
      note: props.transaction.note || '',
      place_name: props.transaction.place_name || '',
      warranty_until: props.transaction.warranty_until || '',
      status: props.transaction.status
    }
  } else if (val) {
    form.value = defaultForm()
    if (props.initialDateTime) {
      const { date, time } = splitDateTime(props.initialDateTime)
      form.value.date = date
      form.value.time = time
    }
    const def = await defaultAccount.load()
    const accountIds = new Set((props.accounts || []).map((a) => a.id))
    const pick = (id: string) => id && accountIds.has(id) ? id : ''
    if (form.value.type === 'transfer') {
      if (!form.value.from_account_id) form.value.from_account_id = pick(def.transferFrom)
      if (!form.value.to_account_id) form.value.to_account_id = pick(def.transferTo)
    } else {
      if (!form.value.from_account_id) {
        form.value.from_account_id = pick(form.value.type === 'expense' ? def.expense : def.income)
      }
    }
  }
})

watch(isOpen, (val) => {
  emit('update:modelValue', val)
})

watch(() => form.value.type, (newType) => {
  if (newType === 'transfer') {
    if (!form.value.to_account_id && form.value.from_account_id) {
      const match = (props.accounts || []).find(a => a.id !== form.value.from_account_id)
      form.value.to_account_id = match ? match.id : ''
    }
  }
})

const handleSubmit = () => {
  emit('submit', {
    ...form.value,
    date_time: composeDateTime(form.value.date, form.value.time),
    amount: Number(form.value.amount),
    from_account_id: form.value.from_account_id || null,
    to_account_id: form.value.to_account_id || null,
    category_id: form.value.category_id || null,
    warranty_until: form.value.warranty_until || null
  })
  isOpen.value = false
}
</script>

<style scoped>
@reference "tailwindcss";
.transaction-form {
  @apply flex flex-col gap-6;
}

.form-grid {
  @apply grid gap-4 grid-cols-[repeat(auto-fit,minmax(280px,1fr))];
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

.modal-actions {
  @apply flex justify-end gap-3 mt-4;
}

.category-picker-trigger {
  @apply flex items-center justify-between w-full min-h-[44px] px-3 py-2 rounded-[var(--radius)] border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] text-sm hover:bg-[var(--bg-hover)] transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[var(--radius)] focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)] dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)] dark:focus-visible:ring-[var(--accent)];
}

.category-value {
  @apply text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}
</style>