<template>
  <form @submit.prevent="handleSubmit" class="scheduled-form">
    <div class="form-group">
      <label class="form-label">{{ t('scheduled.labelName') }}</label>
      <BaseInput
        v-model="formData.name"
        type="text"
        required
        :placeholder="t('scheduled.placeholderName')"
      />
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label">{{ t('scheduled.labelType') }}</label>
        <BaseSelect
          v-model="formData.type"
          :options="typeOptions"
          required
        />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('scheduled.labelFrequency') }}</label>
        <BaseSelect
          v-model="formData.frequency"
          :options="frequencyOptions"
          required
          @change="handleFrequencyChange"
        />
      </div>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label">{{ t('scheduled.labelStartDate') }}</label>
        <BaseInput
          v-model="formData.start_date"
          type="date"
          required
        />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('scheduled.labelNotification') }}</label>
        <BaseSelect
          v-model="formData.notification"
          :options="notificationOptions"
          required
        />
      </div>
    </div>

    <div class="form-group" v-if="formData.frequency === 'recurrent'">
      <BaseButton type="button" variant="secondary" @click="openRecurrencyModal">
        {{ t('scheduled.btnSetRecurrency') }}
      </BaseButton>
      <div v-if="recurrencyConfig" class="recurrency-summary">
        <span class="recurrency-badge">{{ formatRecurrencySummary() }}</span>
      </div>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label">{{ t('common.amount') }}</label>
        <BaseInput
          v-model="formData.amount"
          type="number"
          required
          :min="0"
          :step="0.01"
          placeholder="0.00"
        />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('common.currency') }}</label>
        <BaseInput
          v-model="formData.currency"
          type="text"
          required
          maxlength="3"
          :placeholder="t('scheduled.placeholderCurrency')"
        />
      </div>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label">{{ t('common.fromAccount') }}</label>
        <BaseSelect
          v-model="formData.from_account_id"
          :options="accountOptions"
          required
        />
      </div>
      <div class="form-group" v-if="formData.type === 'transfer'">
        <label class="form-label">{{ t('common.toAccount') }}</label>
        <BaseSelect
          v-model="formData.to_account_id"
          :options="accountOptions"
          required
        />
      </div>
      <div class="form-group" v-else>
        <label class="form-label">{{ t('common.category') }}</label>
        <button
          type="button"
          class="category-picker-trigger"
          @click="showCategoryPicker = true"
          :aria-label="t('common.category')"
        >
          <span class="category-value">{{ selectedCategoryName || t('scheduled.placeholderCategory') }}</span>
        </button>
      </div>

      <CategoryPicker
        v-if="showCategoryPicker"
        :model-value="formData.category_id"
        :categories="props.categories"
        @update:model-value="onCategoryPicked"
        @close="showCategoryPicker = false"
        @edit="onEditCategory"
      />
    </div>

    <div class="form-group">
      <label class="form-label">{{ t('common.payeePayer') }}</label>
      <BaseInput
        v-model="formData.payee_payer"
        type="text"
        :placeholder="t('scheduled.placeholderPayeePayer')"
      />
    </div>

    <div class="form-group">
      <label class="form-label">{{ t('common.note') }}</label>
      <BaseInput
        v-model="formData.note"
        type="text"
        :placeholder="t('scheduled.placeholderNote')"
      />
    </div>

    <div class="form-group form-checkbox">
      <label class="form-label">{{ t('scheduled.active') }}</label>
      <input
        v-model="formData.active"
        type="checkbox"
        class="form-checkbox-input"
      />
    </div>

    <div class="modal-actions">
      <BaseButton type="button" variant="secondary" @click="$emit('cancel')">
        {{ t('common.cancel') }}
      </BaseButton>
      <BaseButton type="submit" :loading="isSubmitting">
        {{ submitLabel }}
      </BaseButton>
    </div>
  </form>

  <!-- Recurrency popup widget -->
  <BaseModal
    v-model="showRecurrencyModal"
    :title="t('scheduled.modalTitleRecurrency')"
    size="md"
    closable
    @update:modelValue="showRecurrencyModal = $event"
  >
    <RecurrencyWidget v-model="recurrencyConfig" />
    <template #actions>
      <BaseButton type="button" variant="secondary" @click="showRecurrencyModal = false">
        {{ t('common.cancel') }}
      </BaseButton>
      <BaseButton type="button" variant="primary" @click="confirmRecurrency">
        {{ t('common.save') }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { BaseModal, BaseInput, BaseSelect, BaseButton } from '@/components/ui'
import { useI18n } from '@/locales'
import type { ScheduledPayment, RecurrencyConfig, Account, Category } from '@/types'
import { RecurrencyWidget } from './index'
import { CategoryPicker } from '@/widgets'
import { useCategoryName } from '@/utils/categoryName'
interface Props {
  modelValue?: ScheduledPayment | null
  accounts?: Account[]
  categories?: Category[]
  isSubmitting?: boolean
  submitLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  accounts: () => [],
  categories: () => [],
  isSubmitting: () => false,
  submitLabel: () => 'Save'
})

const emit = defineEmits<{
  submit: [data: Partial<ScheduledPayment>]
  cancel: []
}>()

const { t } = useI18n()
const { translate } = useCategoryName()

const accounts = computed(() => props.accounts ?? [])
const categories = computed(() => props.categories ?? [])
const showCategoryPicker = ref(false)

const selectedCategoryName = computed(() => {
  if (!formData.value.category_id) return ''
  const cat = categories.value.find((c) => c.id === formData.value.category_id)
  return cat ? translate(cat) : ''
})

function onCategoryPicked(id: string) {
  formData.value.category_id = id
  showCategoryPicker.value = false
}

function onEditCategory() {
  showCategoryPicker.value = false
}

interface FormData {
  name: string
  type: string
  frequency: string
  start_date: string
  end_date: string
  notification: string
  recurrency: string | null
  amount: string
  currency: string
  from_account_id: string
  to_account_id: string
  category_id: string
  payee_payer: string
  note: string
  active: boolean
}

const emptyFormData: FormData = {
  name: '',
  type: 'expense',
  frequency: 'one_time',
  start_date: new Date().toISOString().split('T')[0],
  end_date: '',
  notification: 'none',
  recurrency: null,
  amount: '0',
  currency: 'JPY',
  from_account_id: '',
  to_account_id: '',
  category_id: '',
  payee_payer: '',
  note: '',
  active: true
}

const initialFormData: FormData = props.modelValue
  ? {
      name: props.modelValue.name,
      type: props.modelValue.type,
      frequency: props.modelValue.frequency,
      start_date: props.modelValue.start_date,
      end_date: props.modelValue.end_date ?? '',
      notification: props.modelValue.notification,
      recurrency: props.modelValue.recurrency ? JSON.stringify(props.modelValue.recurrency) : null,
      amount: String(props.modelValue.amount),
      currency: props.modelValue.currency,
      from_account_id: props.modelValue.from_account_id ?? '',
      to_account_id: props.modelValue.to_account_id ?? '',
      category_id: props.modelValue.category_id ?? '',
      payee_payer: props.modelValue.payee_payer,
      note: props.modelValue.note,
      active: props.modelValue.active
    }
  : { ...emptyFormData }

const formData = ref<FormData>(initialFormData)

const showRecurrencyModal = ref(false)
const recurrencyConfig = ref<RecurrencyConfig | null>(null)

const typeOptions = [
  { value: 'income', label: t('transactions.typeIncome') },
  { value: 'expense', label: t('transactions.typeExpense') },
  { value: 'transfer', label: t('transactions.typeTransfer') }
]

const frequencyOptions = [
  { value: 'one_time', label: t('scheduled.frequencyOneTime') },
  { value: 'recurrent', label: t('scheduled.frequencyRecurrent') }
]

const notificationOptions = [
  { value: 'none', label: t('scheduled.notificationNone') },
  { value: 'on_due_date', label: t('scheduled.notificationOnDueDate') },
  { value: 'one_day_before', label: t('scheduled.notificationOneDayBefore') },
  { value: 'three_days_before', label: t('scheduled.notificationThreeDaysBefore') },
  { value: 'week_before', label: t('scheduled.notificationWeekBefore') }
]

const accountOptions = computed(() =>
  accounts.value.map((a) => ({ value: a.id, label: a.name }))
)









const submitLabel = computed(() => props.submitLabel || t('common.save'))

const handleFrequencyChange = () => {
  if (formData.value.frequency !== 'recurrent') {
    recurrencyConfig.value = null
  }
}

const openRecurrencyModal = () => {
  showRecurrencyModal.value = true
}

const confirmRecurrency = () => {
  showRecurrencyModal.value = false
}

const formatRecurrencySummary = (): string => {
  const r = recurrencyConfig.value
  if (!r) return ''
  return `${r.interval} ${r.repeat}`
}

const handleSubmit = () => {
  let recurrency: RecurrencyConfig | undefined = undefined
  if (formData.value.frequency === 'recurrent' && formData.value.recurrency) {
    try {
      recurrency = JSON.parse(formData.value.recurrency) as RecurrencyConfig
    } catch {
      recurrency = recurrencyConfig.value ?? undefined
    }
  }

  emit('submit', {
    name: formData.value.name,
    type: formData.value.type as ScheduledPayment['type'],
    frequency: formData.value.frequency as ScheduledPayment['frequency'],
    start_date: formData.value.start_date,
    end_date: formData.value.end_date || null,
    notification: formData.value.notification as ScheduledPayment['notification'],
    recurrency,
    amount: Number(formData.value.amount) || 0,
    currency: formData.value.currency,
    from_account_id: formData.value.from_account_id || null,
    to_account_id: formData.value.to_account_id || null,
    category_id: formData.value.category_id || null,
    payee_payer: formData.value.payee_payer,
    note: formData.value.note,
    active: formData.value.active
  })
}
</script>

<style scoped>
@reference "tailwindcss";

.scheduled-form {
  @apply space-y-4;
}

.form-row {
  @apply grid gap-4 grid-cols-[repeat(auto-fit,minmax(200px,1fr))];
}

.recurrency-summary {
  @apply mt-2 flex items-center gap-2;
}

.recurrency-badge {
  @apply px-2 py-1 rounded border border-[var(--border-primary)] bg-[var(--bg-hover)] text-[var(--text-muted)] text-xs;
}

.category-picker-trigger {
  @apply flex items-center justify-between w-full min-h-[44px] px-3 py-2 rounded-[var(--radius)] border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] text-sm hover:bg-[var(--bg-hover)] transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[var(--radius)] focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)] dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)] dark:focus-visible:ring-[var(--accent)];
}

.category-value {
  @apply text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}
</style>
