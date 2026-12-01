<template>
  <BaseModal
    v-model="isOpen"
    :title="isEditing ? t('accounts.formTitleEdit') : t('accounts.formTitleCreate')"
    size="lg"
    @update:modelValue="$emit('update:modelValue', $event)"
  >
    <form @submit.prevent="handleSubmit" class="account-form">
      <div class="form-group">
        <label class="form-label">{{ t('accounts.labelName') }} *</label>
        <BaseInput
          v-model="formData.name"
          type="text"
          required
          :placeholder="t('accounts.placeholderName')"
        />
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">{{ t('accounts.labelType') }} *</label>
          <BaseSelect
            v-model="formData.type"
            :options="typeOptions"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('accounts.labelCurrency') }} *</label>
          <BaseInput
            v-model="formData.currency"
            type="text"
            required
            maxlength="3"
            :placeholder="t('accounts.placeholderCurrency')"
          />
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">{{ t('accounts.labelIcon') }}</label>
          <BaseInput
            v-model="formData.icon"
            type="text"
            :placeholder="t('accounts.placeholderIcon')"
            maxlength="4"
          />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('accounts.labelColor') }}</label>
          <ColorPalette v-model="formData.color" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('accounts.labelInitialBalance') }}</label>
        <BaseInput
          v-model="formData.balance"
          type="number"
          :step="0.01"
          :placeholder="t('accounts.placeholderBalance')"
        />
      </div>
      <div class="form-group form-checkbox">
        <label class="form-label">{{ t('accounts.archived') }}</label>
        <input
          v-model="formData.archived"
          type="checkbox"
          class="form-checkbox-input"
        />
      </div>
      <div class="modal-actions">
        <BaseButton type="button" variant="secondary" @click="isOpen = false">
          {{ t('common.cancel') }}
        </BaseButton>
        <BaseButton type="submit">
          {{ isEditing ? t('common.save') : t('accounts.btnCreateAccount') }}
        </BaseButton>
      </div>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, withDefaults } from 'vue'
import { BaseModal, BaseInput, BaseSelect, BaseButton } from '@/components/ui'
import ColorPalette from '@/components/shared/ColorPalette.vue'
import { useI18n } from '@/locales'
import { useFormModal } from '@/composables'
import type { Account, AccountType } from '@/types'

interface Props {
  modelValue: boolean
  account?: Account | null
}

const props = withDefaults(defineProps<Props>(), {})
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: Partial<Account>]
}>()

const { t } = useI18n()
const isEditing = computed(() => !!props.account)

interface FormData {
  name: string
  type: AccountType
  currency: string
  icon: string
  color: string
  balance: string
  archived: boolean
}

const { isOpen, formData } = useFormModal<FormData>(
  () => props.modelValue,
  () => {
    if (props.account) {
      return {
        name: props.account.name,
        type: props.account.type,
        currency: props.account.currency,
        icon: props.account.icon || '',
        color: props.account.color || '#2563eb',
        balance: String(props.account.balance || 0),
        archived: props.account.archived || false
      }
    }
    return {
      name: '',
      type: 'general',
      currency: 'JPY',
      icon: '',
      color: '#2563eb',
      balance: '0',
      archived: false
    }
  },
  emit
)

const typeOptions = computed(() => [
  { value: 'general', label: t('accounts.typeGeneral') },
  { value: 'cash', label: t('accounts.typeCash') },
  { value: 'checking-account', label: t('accounts.typeCheckingAccount') },
  { value: 'credit-card', label: t('accounts.typeCreditCard') },
  { value: 'saving-account', label: t('accounts.typeSavingAccount') },
  { value: 'bonus', label: t('accounts.typeBonus') },
  { value: 'insurance', label: t('accounts.typeInsurance') },
  { value: 'investment', label: t('accounts.typeInvestment') },
  { value: 'loan', label: t('accounts.typeLoan') },
  { value: 'mortgage', label: t('accounts.typeMortgage') },
  { value: 'account-with-overdraft', label: t('accounts.typeAccountWithOverdraft') }
])

const handleSubmit = () => {
  emit('submit', {
    name: formData.value.name,
    type: formData.value.type,
    currency: formData.value.currency,
    icon: formData.value.icon,
    color: formData.value.color,
    balance: Number(formData.value.balance),
    archived: formData.value.archived
  })
  isOpen.value = false
}
</script>
