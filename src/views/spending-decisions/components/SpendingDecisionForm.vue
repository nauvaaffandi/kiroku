<template>
  <BaseModal
    v-model="showForm"
    :title="editing ? t('spendingDecisions.form.editTitle') : t('spendingDecisions.form.createTitle')"
    size="md"
  >
    <form @submit.prevent="handleSubmit" class="form-wrap">
      <BaseInput
        v-model="itemName"
        :label="t('spendingDecisions.form.label.itemName')"
        :placeholder="t('spendingDecisions.form.placeholder.itemName')"
        required
      />

      <div class="form-row">
        <BaseInput
          v-model="amountStr"
          type="number"
          :label="t('spendingDecisions.form.label.amount')"
          :placeholder="t('spendingDecisions.form.placeholder.amount')"
          required
        />
        <BaseSelect
          v-model="currency"
          :label="t('spendingDecisions.form.label.currency')"
          :options="currencyOptions"
        />
      </div>

      <BaseSelect
        v-model="categoryString"
        :label="t('spendingDecisions.form.label.category')"
        :options="categoryOptions"
        :hint="t('spendingDecisions.form.hint.category')"
      />

      <div class="form-row" v-if="category === 'large'">
        <BaseInput
          v-model="coolingOffHoursStr"
          type="number"
          :label="t('spendingDecisions.form.label.coolingOffHours')"
          :placeholder="t('spendingDecisions.form.placeholder.coolingOffHours')"
          :hint="t('spendingDecisions.form.hint.coolingOffHours')"
        />
      </div>

      <BaseInput
        v-model="note"
        :label="t('spendingDecisions.form.label.note')"
        :placeholder="t('spendingDecisions.form.placeholder.note')"
      />

      <div class="form-actions">
        <BaseButton variant="secondary" size="sm" @click="closeForm">{{ t('common.cancel') }}</BaseButton>
        <BaseButton variant="primary" size="sm" :loading="submitting" type="submit">{{ t('common.save') }}</BaseButton>
      </div>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useI18n } from '@/locales'
import type { CreateSpendingDecisionRequest } from '@/types/spending-decision'
import { BaseModal, BaseInput, BaseButton, BaseSelect } from '@/components/ui'

const props = defineProps<{
  modelValue: boolean
  loading: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [payload: CreateSpendingDecisionRequest]
}>()

const { t } = useI18n()

const showForm = ref<boolean>(props.modelValue)

const editing = ref(false)
const submitting = ref(false)

const itemName = ref('')
const amountStr = ref('0')
const currency = ref('USD')
const category = ref<'small' | 'medium' | 'large' | undefined>(undefined)
const coolingOffHoursStr = ref('0')
const note = ref('')

const currencyOptions = [
  { value: 'USD', label: 'USD' },
  { value: 'IDR', label: 'IDR' },
  { value: 'JPY', label: 'JPY' },
  { value: 'EUR', label: 'EUR' },
]

const categoryString = computed<string>({
  get: () => category.value ?? '',
  set: (val: string) => { category.value = (val || undefined) as 'small' | 'medium' | 'large' | undefined },
})

const categoryOptions = [
  { value: 'small', label: t('spendingDecisions.category.small') },
  { value: 'medium', label: t('spendingDecisions.category.medium') },
  { value: 'large', label: t('spendingDecisions.category.large') },
]

const closeForm = () => {
  emit('update:modelValue', false)
  resetForm()
}

const resetForm = () => {
  itemName.value = ''
  amountStr.value = '0'
  currency.value = 'USD'
  category.value = undefined
  coolingOffHoursStr.value = '0'
  note.value = ''
  editing.value = false
  submitting.value = false
}

watch(
  showForm,
  (val) => emit('update:modelValue', val)
)

watch(
  () => props.modelValue,
  (val) => {
    showForm.value = val
    if (val) {
      resetForm()
    }
  }
)

const handleSubmit = () => {
  if (!itemName.value.trim()) return
  submitting.value = true
  const payload: CreateSpendingDecisionRequest = {
    itemName: itemName.value,
    amount: parseFloat(amountStr.value) || 0,
    currency: currency.value,
    category: category.value as 'small' | 'medium' | 'large' | undefined,
    coolingOffHours: category.value === 'large' ? (parseFloat(coolingOffHoursStr.value) || undefined) : undefined,
    note: note.value || undefined,
  }
  emit('submit', payload)
  submitting.value = false
  emit('update:modelValue', false)
  resetForm()
}
</script>

<style scoped>
@reference "tailwindcss";

.form-wrap {
  @apply flex flex-col gap-3;
}

.form-row {
  @apply grid grid-cols-2 gap-3;
}
</style>
