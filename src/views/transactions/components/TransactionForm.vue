<template>
  <form @submit.prevent="emit('submit', localForm)" class="transaction-form">
    <div class="form-card">
      <FormField :label="t('transactions.labelType')" :required="true">
        <div class="type-group">
          <button
            v-for="(opt, index) in props.typeOptions"
            :key="opt.value"
            type="button"
            :class="[
              'type-btn',
              { 'type-active': props.modelValue.type === opt.value },
              { 'border-r-0': index === props.typeOptions.length - 1 }
            ]"
            @click="setType(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
      </FormField>

      <div class="form-row">
        <FormField :label="t('transactions.labelDate')" :required="true">
          <BaseInput
            v-model="localForm.date"
            type="date"
            required
          />
        </FormField>
        <FormField :label="t('transactions.labelTime')" :required="true">
          <BaseInput
            v-model="localForm.time"
            type="time"
            required
          />
        </FormField>
      </div>

      <div class="form-row">
        <FormField :label="t('common.amount')" :required="true">
          <BaseInput
            v-model="localForm.amount"
            type="number"
            :min="0"
            :step="0.01"
            required
            :placeholder="t('transactions.placeholderAmount')"
          />
        </FormField>
        <FormField :label="t('common.currency')" :required="true">
          <BaseSelect
            v-model="localForm.currency"
            :options="props.currencyOptions"
            required
          />
        </FormField>
      </div>

      <FormField
        :label="t('common.account')"
        :required="true"
        v-if="localForm.type !== 'transfer'"
      >
        <BaseSelect
          v-model="localForm.from_account_id"
          :options="props.accountOptions"
          required
        />
      </FormField>

      <div class="form-row" v-if="localForm.type === 'transfer'">
        <FormField :label="t('common.fromAccount')" :required="true">
          <BaseSelect
            v-model="localForm.from_account_id"
            :options="props.accountOptions"
            required
          />
        </FormField>
        <FormField :label="t('common.toAccount')" :required="true">
          <BaseSelect
            v-model="localForm.to_account_id"
            :options="props.toAccountOptions"
            required
          />
        </FormField>
      </div>

      <FormField :label="t('common.category')">
        <button
          type="button"
          class="category-picker-trigger"
          @click="showCategoryPicker = true"
          :aria-label="t('common.category')"
        >
          <span class="category-value">{{ selectedCategoryName || t('transactions.placeholderCategoryOptional') }}</span>
        </button>
      </FormField>

      <CategoryPicker
        v-if="showCategoryPicker"
        :model-value="localForm.category_id"
        :categories="props.categories"
        @update:model-value="onCategoryPicked"
        @close="showCategoryPicker = false"
        @edit="onEditCategory"
      />

      <FormField :label="t('transactions.labelLabels')">
        <LabelPicker v-model="labelsArray" :options="props.labelOptions" @add-label="emit('add-label')" />
      </FormField>

      <FormField :label="t('common.note')">
        <textarea
          v-model="localForm.note"
          class="form-textarea"
          rows="3"
          :placeholder="t('common.optionalNote')"
        />
      </FormField>

      <FormField :label="t('common.paymentType')">
        <BaseSelect
          v-model="localForm.payment_type"
          :options="paymentTypeOptions"
          :placeholder="t('transactions.placeholderPaymentType')"
        />
      </FormField>

      <FormField :label="t('transactions.labelPayeePayer')">
        <BaseInput
          v-model="localForm.payee_payer"
          :placeholder="t('transactions.placeholderPayeePayer')"
        />
      </FormField>

      <FormField :label="t('common.status')" :required="true">
        <BaseSelect
          v-model="localForm.status"
          :options="props.statusOptions"
          required
        />
      </FormField>

      <div class="form-row" v-if="localForm.type === 'expense' || localForm.type === 'income'">
        <FormField :label="t('common.warrantyUntil')">
          <BaseInput
            v-model="localForm.warranty_until"
            type="date"
          />
        </FormField>
      </div>

      <FormField :label="t('transactions.labelPlace')">
        <BaseInput
          v-model="localForm.place_name"
          :placeholder="t('common.locationName')"
        />
      </FormField>
    </div>

    <div class="form-actions">
      <BaseButton
        v-if="props.showCancel"
        type="button"
        variant="secondary"
        class="cancel-btn"
        @click="emit('cancel')"
      >
        {{ cancelLabel }}
      </BaseButton>
      <BaseButton
        type="submit"
        class="submit-btn"
        :disabled="props.isSubmitting"
      >
        <span v-if="props.isSubmitting" class="btn-loading" aria-hidden="true"></span>
        {{ submitLabel }}
      </BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, watch, ref } from 'vue'
import { useI18n } from '@/locales'
import { BaseButton, BaseInput, BaseSelect, FormField } from '@/components/ui'
import { LabelPicker, CategoryPicker } from '@/widgets'
import { useCategoryName } from '@/utils/categoryName'
import { PAYMENT_TYPES } from '@/definitions/data/payment-types'
import type { Label, Category } from '@/types'

interface Option {
  value: string
  label: string
  disabled?: boolean
}

export interface TransactionFormData {
  type: 'income' | 'expense' | 'transfer'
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
  status: 'cleared' | 'pending'
}

const props = defineProps<{
  modelValue: TransactionFormData
  typeOptions: Option[]
  currencyOptions: Option[]
  accountOptions: Option[]
  toAccountOptions: Option[]
  categories: Category[]
  statusOptions: Option[]
  labelOptions: Label[]
  isSubmitting: boolean
  submitLabel?: string
  cancelLabel?: string
  showCancel?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: TransactionFormData]
  submit: [value: TransactionFormData]
  cancel: []
  'add-label': []
}>()

const { t } = useI18n()
const { translate } = useCategoryName()

const showCategoryPicker = ref(false)

const selectedCategoryName = computed(() => {
  if (!localForm.value.category_id) return ''
  const cat = (props.categories || []).find((c) => c.id === localForm.value.category_id)
  return cat ? translate(cat) : ''
})

function onCategoryPicked(id: string) {
  emit('update:modelValue', { ...localForm.value, category_id: id })
  showCategoryPicker.value = false
}

function onEditCategory() {
  showCategoryPicker.value = false
}

const localForm = computed<TransactionFormData>({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const submitLabel = computed(() => props.submitLabel ?? t('common.save'))
const cancelLabel = computed(() => props.cancelLabel ?? t('common.cancel'))

const paymentTypeOptions = computed(() =>
  PAYMENT_TYPES.map((p) => ({ value: p.value, label: p.label }))
)

const labelsArray = computed<string[]>({
  get: () => {
    const raw = localForm.value.labels
    if (!raw) return []
    return raw.split(',').map((s) => s.trim()).filter(Boolean)
  },
  set: (val) => {
    emit('update:modelValue', { ...localForm.value, labels: val.join(', ') })
  }
})

function setType(value: string) {
  emit('update:modelValue', { ...props.modelValue, type: value as TransactionFormData['type'] })
}

watch(() => localForm.value.type, (newType) => {
  if (newType === 'transfer' && !localForm.value.to_account_id && props.toAccountOptions.length > 0) {
    emit('update:modelValue', {
      ...localForm.value,
      to_account_id: props.toAccountOptions[0].value
    })
  }
})
</script>

<style scoped>
@reference "tailwindcss";

.transaction-form {
  @apply flex-1 flex flex-col px-4 py-6 overflow-y-auto;
}

.form-card {
  @apply flex flex-col gap-4;
}

.form-row {
  @apply grid grid-cols-2 gap-4;
}

.type-group {
  @apply flex overflow-hidden border border-[var(--border-primary)] rounded-sm bg-[var(--bg-card)] dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)];
}

.type-btn {
  @apply flex-1 py-2 text-xs font-medium text-center text-[var(--text-primary)] border-r border-r-[var(--border-primary)] hover:bg-[var(--bg-hover)] transition-colors duration-120 dark:text-[var(--text-primary)] dark:border-r-[var(--border-primary)] dark:hover:bg-[var(--bg-hover)];
}

.type-btn.type-active {
  @apply bg-[var(--accent)] text-white border-r-[var(--accent)] dark:bg-[var(--accent)] dark:text-white dark:border-r-[var(--accent)];
}

.form-textarea {
  @apply w-full px-3 py-2 text-sm font-sans resize-y transition-[border-color,box-shadow] duration-150 ease-in-out border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] rounded-[var(--radius)] focus-visible:border-[var(--border-focus)] focus-visible:ring-3 focus-visible:ring-[var(--accent-light)] focus-visible:outline-none placeholder-[var(--text-muted)] dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:text-[var(--text-primary)] dark:focus-visible:border-[var(--border-focus)] dark:focus-visible:ring-[var(--accent-light)] dark:placeholder-[var(--text-muted)];
}

.form-actions {
  @apply px-4 pb-8 pt-8 grid grid-cols-2 gap-3;
}

.cancel-btn {
  @apply w-full h-[3.25rem] text-base font-medium rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors duration-150 dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)];
}

.submit-btn {
  @apply w-full h-[3.25rem] text-base font-semibold rounded-xl bg-[var(--accent)] text-white hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-150;
}

.btn-loading {
  @apply w-5 h-5 border-2 border-current border-r-transparent rounded-full animate-spin;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.category-picker-trigger {
  @apply flex items-center justify-between w-full min-h-[44px] px-3 py-2 rounded-[var(--radius)] border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] text-sm hover:bg-[var(--bg-hover)] transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[var(--radius)] focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)] dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)] dark:focus-visible:ring-[var(--accent)];
}

.category-value {
  @apply text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}
</style>
