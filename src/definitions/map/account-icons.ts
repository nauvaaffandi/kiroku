import type { Component } from 'vue'
import type { AccountType } from '@/types/account'
import AccountWalletIcon from '@/components/icons/AccountWalletIcon.vue'
import AccountCreditCardIcon from '@/components/icons/AccountCreditCardIcon.vue'
import AccountPiggyBankIcon from '@/components/icons/AccountPiggyBankIcon.vue'
import AccountGiftIcon from '@/components/icons/AccountGiftIcon.vue'
import AccountShieldIcon from '@/components/icons/AccountShieldIcon.vue'
import AccountTrendingUpIcon from '@/components/icons/AccountTrendingUpIcon.vue'
import AccountMinusCircleIcon from '@/components/icons/AccountMinusCircleIcon.vue'
import AccountHomeIcon from '@/components/icons/AccountHomeIcon.vue'
import AccountAlertTriangleIcon from '@/components/icons/AccountAlertTriangleIcon.vue'

export const ACCOUNT_ICON_MAP: Record<AccountType, Component> = {
  general: AccountWalletIcon,
  cash: AccountWalletIcon,
  'checking-account': AccountCreditCardIcon,
  'credit-card': AccountCreditCardIcon,
  'saving-account': AccountPiggyBankIcon,
  bonus: AccountGiftIcon,
  insurance: AccountShieldIcon,
  investment: AccountTrendingUpIcon,
  loan: AccountMinusCircleIcon,
  mortgage: AccountHomeIcon,
  'account-with-overdraft': AccountAlertTriangleIcon
}

export function getAccountIcon(type: AccountType): Component {
  return ACCOUNT_ICON_MAP[type] ?? AccountWalletIcon
}
