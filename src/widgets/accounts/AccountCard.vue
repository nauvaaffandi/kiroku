<template>
  <div class="account-card">
    <div class="account-header">
      <div class="account-icon" :style="{ backgroundColor: account.color }">
        <component :is="iconComponent" />
      </div>
      <div class="account-badges">
        <span v-if="account.archived" class="account-type-badge archived">{{ t('accounts.archived') }}</span>
        <div class="account-type-badge" :class="account.type">{{ accountTypeLabel }}</div>
      </div>
    </div>
    <h3 class="account-name">{{ account.name }}</h3>
    <p class="account-balance">{{ formatNumber(account.balance) }}</p>
    <p class="account-currency">{{ account.currency }}</p>
    <div class="account-actions">
      <BaseButton variant="secondary" size="sm" @click="$emit('edit', account)">
        {{ t('common.edit') }}
      </BaseButton>
      <BaseButton variant="danger" size="sm" @click="$emit('delete', account.id)">
        {{ t('common.delete') }}
      </BaseButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BaseButton } from '@/components/ui'
import { useI18n } from '@/locales'
import { useAmount } from '@/composables'
import { useAccountIcon } from '@/composables/useAccountIcon'
import type { Account } from '@/types'

const props = defineProps<{
  account: Account
}>()

defineEmits<{
  edit: [account: Account]
  delete: [id: string]
}>()

const { t } = useI18n()
const { format } = useAmount()
const { getIconComponent } = useAccountIcon()

const iconComponent = computed(() => getIconComponent(props.account.type))

const accountTypeLabel = computed(() => {
  const map: Record<string, string> = {
    general: t('accounts.typeGeneral'),
    cash: t('accounts.typeCash'),
    'checking-account': t('accounts.typeCheckingAccount'),
    'credit-card': t('accounts.typeCreditCard'),
    'saving-account': t('accounts.typeSavingAccount'),
    bonus: t('accounts.typeBonus'),
    insurance: t('accounts.typeInsurance'),
    investment: t('accounts.typeInvestment'),
    loan: t('accounts.typeLoan'),
    mortgage: t('accounts.typeMortgage'),
    'account-with-overdraft': t('accounts.typeAccountWithOverdraft')
  }
  return map[props.account.type] || props.account.type
})

const formatNumber = (num: number): string => {
  return format(num, { currency: props.account.currency })
}
</script>

<style scoped>
@reference "tailwindcss";
.account-card {
  @apply bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl p-5 flex flex-col gap-3;
}

.account-header {
  @apply flex justify-between items-center;
}

.account-icon {
  @apply w-10 h-10 rounded flex items-center justify-center text-white text-xl;
}

.account-badges {
  @apply flex gap-2 items-center;
}

.account-type-badge {
  @apply bg-[var(--bg-primary)] text-[var(--text-muted)] text-xs px-2 py-0.5 rounded-full capitalize;
}

.account-type-badge.archived {
  @apply text-[var(--error)];
}

.account-name {
  @apply text-[var(--text-primary)] text-base font-semibold m-0;
}

.account-balance {
  @apply text-[var(--text-primary)] text-[1.5rem] font-bold m-0;
}

.account-currency {
  @apply text-[var(--text-muted)] text-[0.8125rem] m-0;
}

.account-actions {
  @apply flex gap-2 mt-2;
}
</style>