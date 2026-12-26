<template>
  <div class="review-card" v-if="draft">
    <h3>{{ t('receipt.reviewTitle') }}</h3>
    <p class="text-muted">{{ t('receipt.reviewDesc') }}</p>

    <form @submit.prevent="$emit('confirm', draft)" class="transaction-form">
      <div class="form-grid">
        <div class="form-group">
          <label>{{ t('transactions.typeExpense') }}</label>
          <select v-model="draft.type" class="form-input" required>
            <option value="expense">{{ t('transactions.typeExpense') }}</option>
            <option value="income">{{ t('transactions.typeIncome') }}</option>
          </select>
        </div>

        <div class="form-group">
          <label>{{ t('receipt.dateTime') }}</label>
          <input v-model="draft.date_time" type="datetime-local" class="form-input" required />
        </div>

        <div class="form-group">
          <label>{{ t('common.amount') }}</label>
          <input v-model.number="draft.amount" type="number" step="1" class="form-input" required />
        </div>

        <div class="form-group">
          <label>{{ t('common.currency') }}</label>
          <input v-model="draft.currency" type="text" class="form-input" required maxlength="3" />
        </div>

        <div class="form-group">
          <label>{{ t('common.account') }}</label>
          <select v-model="draft.from_account_id" class="form-input" required>
            <option value="">{{ t('common.selectAccount') }}</option>
            <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
              {{ acc.name }} ({{ acc.currency }})
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>{{ t('common.category') }}</label>
          <select v-model="draft.category_id" class="form-input">
            <option value="">{{ t('common.selectCategory') }}</option>
            <option v-for="cat in categories" :key="cat.id" :value="cat.id">
              {{ cat.name }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>{{ t('receipt.payeeMerchant') }}</label>
          <input v-model="draft.payee_payer" type="text" class="form-input" :placeholder="t('receipt.merchantPlaceholder')" />
        </div>

        <div class="form-group">
          <label>{{ t('common.paymentType') }}</label>
          <BaseSelect
            :model-value="draft.payment_type ?? ''"
            @update:model-value="(v) => (draft.payment_type = v)"
            :options="paymentTypeOptions"
            :placeholder="t('transactions.placeholderPaymentType')"
          />
        </div>

        <div class="form-group full-width">
          <label>{{ t('common.note') }}</label>
          <input v-model="draft.note" type="text" class="form-input" :placeholder="t('common.optionalNote')" />
        </div>
      </div>

      <div class="modal-actions">
        <BaseButton type="button" variant="secondary" @click="$emit('reset')">{{ t('receipt.discardScan') }}</BaseButton>
        <BaseButton type="submit" :disabled="submitting">{{ t('receipt.confirmSave') }}</BaseButton>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'
import { BaseButton, BaseSelect } from '@/components/ui'
import { PAYMENT_TYPES } from '@/definitions/data/payment-types'
import type { AINormalizationResult, Category, Account } from '@/types'

defineProps<{
  draft: AINormalizationResult
  accounts: Account[]
  categories: Category[]
  submitting: boolean
}>()

defineEmits(['confirm', 'reset'])

const { t } = useI18n()

const paymentTypeOptions = PAYMENT_TYPES.map((p) => ({ value: p.value, label: p.label }))
</script>

<style scoped>
@reference "tailwindcss";
.review-card {
  @apply bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius)] p-8 shadow-[var(--shadow)];
}

.transaction-form {
  @apply mt-6 flex flex-col gap-6;
}

.form-grid {
  @apply grid grid-cols-2 gap-4;
}

.form-group {
  @apply flex flex-col gap-1.5;
}

.form-group.full-width {
  @apply col-span-2;
}

.form-group label {
  @apply text-[0.8125rem] font-medium;
}

.form-input {
  @apply w-full px-3 py-2 border border-[var(--color-border)] rounded-[var(--radius-sm)] text-sm bg-[var(--color-surface)] text-[var(--color-text)];
}

.modal-actions {
  @apply flex justify-end gap-3 mt-4;
}
</style>