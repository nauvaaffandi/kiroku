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

const DEFAULT_ACCOUNT_ICON_MAP: Record<AccountType, Component> = {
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
  'account-with-overdraft': AccountAlertTriangleIcon,
}

export function getIconName(type: AccountType): string {
  return type
}

export function useAccountIcon(iconMap?: Partial<Record<AccountType, Component>>) {
  const map = { ...DEFAULT_ACCOUNT_ICON_MAP, ...(iconMap ?? {}) }

  const getIconComponent = (type: AccountType): Component => map[type] ?? AccountWalletIcon

  return { getIconComponent, getIconName }
}

export { DEFAULT_ACCOUNT_ICON_MAP }
