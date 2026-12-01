<template>
  <div class="account-new-page">
    <header class="page-header">
      <button type="button" class="back-btn" @click="goBack" :aria-label="t('common.back')">
        <ChevronLeft class="back-icon" aria-hidden="true" />
      </button>
      <h1 class="page-title">{{ t('accounts.formTitleCreate') }}</h1>
    </header>

    <form @submit.prevent="handleSubmit" class="account-form">
      <div class="form-card">
        <div class="form-group">
          <label class="form-label">{{ t('accounts.labelName') }} *</label>
          <BaseInput
            v-model="formData.name"
            type="text"
            required
            :placeholder="t('accounts.placeholderName')"
            id="name"
          />
          <div v-if="nameError" class="form-error">{{ nameError }}</div>
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('accounts.labelType') }} *</label>
          <BaseSelect
            v-model="formData.type"
            :options="typeOptions"
            required
            id="type"
          />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">{{ t('accounts.labelCurrency') }} *</label>
            <BaseInput
              v-model="formData.currency"
              type="text"
              required
              maxlength="3"
              :placeholder="t('accounts.placeholderCurrency')"
              id="currency"
            />
          </div>
        </div>

        <!-- Account number: shown for all types except cash in UI, still in system -->
        <div v-if="formData.type !== 'cash'" class="form-group">
          <label class="form-label">{{ t('accounts.labelAccountNumber') }}</label>
          <BaseInput
            v-model="formData.accountNumber"
            type="text"
            :placeholder="t('accounts.placeholderAccountNumber')"
            id="accountNumber"
          />
        </div>

        <!-- Credit-type-only fields -->
        <div v-if="isCreditType" class="form-group">
          <label class="form-label">{{ t('accounts.labelPaymentDueDate') }} *</label>
          <BaseInput
            v-model="formData.paymentDueDate"
            type="number"
            maxlength="2"
            required
            :placeholder="t('accounts.placeholderPaymentDueDate')"
            id="paymentDueDate"
          />
        </div>

        <div v-if="isCreditType" class="form-group">
          <label class="form-label">{{ t('accounts.labelBalanceDisplayOption') }} *</label>
          <BaseSelect
            v-model="formData.balanceDisplayOption"
            :options="balanceDisplayOptions"
            required
            id="balanceDisplayOption"
          />
        </div>

        <div v-if="isCreditType" class="form-group">
          <label class="form-label">{{ t('accounts.labelCreditLimit') }} *</label>
          <div class="input-wrapper">
            <BaseInput
              v-model="formData.creditLimit"
              type="number"
              required
              :placeholder="t('accounts.placeholderCreditLimit')"
              id="creditLimit"
            />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">{{ t('accounts.labelColor') }}</label>
            <ColorPalette v-model="formData.color" />
          </div>
          <div class="form-group flex flex-col justify-between">
            <label class="form-label">{{ t('accounts.labelIconPreview') }}</label>
            <div class="icon-preview">
              <component :is="pickedIconComponent" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">{{ t('accounts.labelInitialBalance') }}</label>
            <div class="input-wrapper">
              <BaseInput
                v-model="formData.balance"
                type="number"
                :placeholder="t('accounts.placeholderBalance')"
                id="balance"
              />
            </div>
          </div>
        </div>

        <!-- Balance alert section: min/max balance with notification toggle -->
        <div class="balance-alert-section">
          <div class="section-label">{{ t('accounts.labelBalanceAlert') }}</div>

          <div class="form-toggle-row">
            <input
              v-model="notifyMinimumBalance"
              type="checkbox"
              id="notifyMinimumBalance"
              class="toggle-checkbox"
            />
            <label class="toggle-label" for="notifyMinimumBalance">
              {{ t('accounts.labelNotifyMinimumBalance') }}
            </label>
          </div>

          <div v-if="notifyMinimumBalance" class="form-group">
            <label class="form-label">{{ t('accounts.labelMinimumBalance') }}</label>
            <div class="input-wrapper">
              <BaseInput
                v-model="formData.minimumBalance"
                type="number"
                :placeholder="t('accounts.placeholderMinimumBalance')"
                id="minimumBalance"
              />
            </div>
          </div>

          <div class="form-toggle-row">
            <input
              v-model="notifyMaximumBalance"
              type="checkbox"
              id="notifyMaximumBalance"
              class="toggle-checkbox"
            />
            <label class="toggle-label" for="notifyMaximumBalance">
              {{ t('accounts.labelNotifyMaximumBalance') }}
            </label>
          </div>

          <div v-if="notifyMaximumBalance" class="form-group">
            <label class="form-label">{{ t('accounts.labelMaximumBalance') }}</label>
            <div class="input-wrapper">
              <BaseInput
                v-model="formData.maximumBalance"
                type="number"
                :placeholder="t('accounts.placeholderMaximumBalance')"
                id="maximumBalance"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="form-actions">
        <BaseButton
          type="submit"
          class="submit-btn"
          :disabled="isSubmitting"
        >
          <span v-if="isSubmitting" class="btn-loading" aria-hidden="true"></span>
          {{ t('accounts.btnCreateAccount') }}
        </BaseButton>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import { useLocalNotification } from '@/composables/useLocalNotification'
import { useAccountIcon } from '@/composables/useAccountIcon'
import type { Account, AccountType, BalanceDisplayOption } from '@/types'
import { BaseButton, BaseInput, BaseSelect } from '@/components/ui'
import ColorPalette from '@/components/shared/ColorPalette.vue'
import { ChevronLeft } from '@lucide/vue'

const acctRepo = useRepositoryProxy(accountRepository, 'account')
const { t } = useI18n()
const router = useRouter()
const { schedule: scheduleNotification } = useLocalNotification()
const { getIconName, getIconComponent } = useAccountIcon()

const isSubmitting = ref(false)
const notifyMinimumBalance = ref(false)
const notifyMaximumBalance = ref(false)
const existingAccounts = ref<Account[]>([])
const nameError = ref('')

const formData = ref({
  name: '',
  type: 'general' as AccountType,
  currency: 'JPY',
  accountNumber: '',
  paymentDueDate: '',
  balanceDisplayOption: 'available balance' as BalanceDisplayOption,
  creditLimit: '',
  color: '#2563eb',
  balance: '0',
  minimumBalance: '',
  maximumBalance: '',
  archived: false
})

watch(notifyMinimumBalance, (val) => {
  formData.value.minimumBalance = val ? '0' : ''
})

watch(notifyMaximumBalance, (val) => {
  formData.value.maximumBalance = val ? '0' : ''
})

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

const pickedIcon = computed(() => getIconName(formData.value.type))
const pickedIconComponent = computed(() => getIconComponent(formData.value.type))

const isCreditType = computed(() => {
  return formData.value.type === 'credit-card' || formData.value.type === 'account-with-overdraft'
})

const balanceDisplayOptions = computed(() => {
  if (formData.value.type === 'credit-card') {
    return [
      { value: 'available balance', label: t('accounts.balanceDisplayAvailable') },
      { value: 'credit balance', label: t('accounts.balanceDisplayCredit') }
    ]
  }
  return [
    { value: 'available balance', label: t('accounts.balanceDisplayAvailable') },
    { value: 'actual balance', label: t('accounts.balanceDisplayActual') }
  ]
})

const goBack = () => {
  router.back()
}

const fetchExistingAccounts = async () => {
  console.log('[AccountNewView] fetching existing accounts for name validation')
  try {
    const accounts = await acctRepo.findAll()
    existingAccounts.value = accounts.filter((a) => !a.archived)
    console.log('[AccountNewView] existing accounts fetched', { count: existingAccounts.value.length })
  } catch (err) {
    console.error('[AccountNewView] fetch existing accounts failed', err)
  }
}

const checkNameExists = (name: string): boolean => {
  const trimmed = name.trim().toLowerCase()
  const existingNames = existingAccounts.value.map((a) => (a.name ?? '').trim().toLowerCase())
  console.log('[AccountNewView] name check', { name: trimmed, existingNames })
  const exists = existingAccounts.value.some((a) => (a.name ?? '').trim().toLowerCase() === trimmed)
  console.log('[AccountNewView] name check result', { name: trimmed, exists })
  return exists
}

onMounted(() => {
  fetchExistingAccounts()
})

watch(
  () => formData.value.name,
  () => {
    if (nameError.value) nameError.value = ''
  }
)

const handleSubmit = async () => {
  if (!formData.value.name.trim()) return

  // Fetch existing accounts fresh before validation to avoid stale/empty cache
  try {
    const accounts = await acctRepo.findAll()
    existingAccounts.value = accounts.filter((a) => !a.archived)
  } catch (err) {
    console.error('[AccountNewView] fetch existing accounts failed', err)
  }

  // Validate duplicate name
  if (checkNameExists(formData.value.name)) {
    nameError.value = t('accounts.errorNameExists')
    console.log('[AccountNewView] duplicate name blocked', { name: formData.value.name })
    return
  }
  nameError.value = ''

  isSubmitting.value = true

  console.log('[AccountNewView] creating account', { data: formData.value })

  try {
    const id = crypto.randomUUID()
    const minimumBalance = notifyMinimumBalance.value && formData.value.minimumBalance.trim()
      ? Number(formData.value.minimumBalance)
      : null
    const maximumBalance = notifyMaximumBalance.value && formData.value.maximumBalance.trim()
      ? Number(formData.value.maximumBalance)
      : null
    const paymentDueDate = formData.value.paymentDueDate.trim() ? Number(formData.value.paymentDueDate) : null
    const creditLimit = formData.value.creditLimit.trim() ? Number(formData.value.creditLimit) : null

    await acctRepo.create({
      id,
      name: formData.value.name,
      type: formData.value.type,
      currency: formData.value.currency,
      accountNumber: formData.value.accountNumber.trim() || undefined,
      paymentDueDate,
      balanceDisplayOption: isCreditType.value ? formData.value.balanceDisplayOption : undefined,
      creditLimit: isCreditType.value ? creditLimit : undefined,
      icon: pickedIcon.value,
      color: formData.value.color,
      balance: Number(formData.value.balance),
      minimumBalance,
      maximumBalance,
      archived: formData.value.archived
    } as Account)

    console.log('[AccountNewView] account created', { id })

    // Step 5: trigger local notification if balance touches min/max threshold
    const balanceNum = Number(formData.value.balance)
    const notificationId = Date.now()
    if (minimumBalance !== null && balanceNum <= minimumBalance) {
      await scheduleNotification({
        id: notificationId,
        title: t('accounts.balanceAlertTitle', { name: formData.value.name }),
        body: t('accounts.balanceAlertBody', { type: t('accounts.labelMinimumBalance'), value: String(minimumBalance) }),
        data: { accountId: id, kind: 'minimum-balance', threshold: minimumBalance }
      })
    }
    if (maximumBalance !== null && balanceNum >= maximumBalance) {
      await scheduleNotification({
        id: notificationId + 1,
        title: t('accounts.balanceAlertTitle', { name: formData.value.name }),
        body: t('accounts.balanceAlertBody', { type: t('accounts.labelMaximumBalance'), value: String(maximumBalance) }),
        data: { accountId: id, kind: 'maximum-balance', threshold: maximumBalance }
      })
    }

    console.log('[AccountNewView] navigating back')
    router.back()
  } catch (err) {
    console.error('[AccountNewView] create failed', err)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
@reference "tailwindcss";

.account-new-page {
  @apply min-h-screen flex flex-col bg-[var(--bg-primary)];
}

.page-header {
  @apply flex items-center gap-3 px-4 py-4 bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.back-btn {
  @apply flex items-center justify-center rounded-lg bg-[var(--bg-hover)] text-[var(--text-primary)] shrink-0;
}

.back-icon {
  @apply w-5 h-5;
}

.page-title {
  @apply text-base font-semibold m-0 text-[var(--text-primary)] flex-1;
}

.account-form {
  @apply flex-1 flex flex-col px-4 py-6 overflow-y-auto;
}

.form-card {
  @apply flex flex-col gap-4;
}

.form-row {
  @apply grid grid-cols-2 gap-4;
}

.form-toggle-row {
  @apply flex items-center gap-3;
}

.balance-alert-section {
  @apply flex flex-col gap-3 pt-4 border-t border-[var(--border-primary)] mt-4;
}

.section-label {
  @apply text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider;
}

.form-error {
  @apply m-0 text-[0.75rem] text-[var(--error)];
}

.form-group {
  @apply flex flex-col gap-1.5;
}

.icon-preview {
  @apply flex items-center justify-center w-full h-[3rem] rounded-lg border border-[var(--border-primary)] bg-[var(--bg-hover)] text-[var(--text-secondary)];
}

.form-label {
  @apply text-xs font-medium text-[var(--text-secondary)];
}

.input-wrapper {
  @apply relative;
}

.form-actions {
  @apply px-4 pb-8 pt-8;
}

.submit-btn {
  @apply w-full h-[3.25rem] text-base font-semibold rounded-xl bg-[var(--accent)] text-white
    hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed
    transition-colors duration-150;
}

.btn-loading {
  @apply w-5 h-5 border-2 border-current border-r-transparent rounded-full;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
