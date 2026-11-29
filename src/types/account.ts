// Account Types
export type AccountType = 'general' | 'cash' | 'checking-account' | 'credit-card' | 'saving-account' | 'bonus' | 'insurance' | 'investment' | 'loan' | 'mortgage' | 'account-with-overdraft'

export type BalanceDisplayOption = 'available balance' | 'actual balance' | 'credit balance'

export interface AccountFilters {
  q: string
  type: string
  currency: string
  archived: string
  sort: string
  order: string
}

export interface Account {
  id: string
  name: string
  type: AccountType
  currency: string
  balance: number
  icon: string
  color: string
  sort_order: number
  archived: boolean
  accountNumber?: string
  paymentDueDate?: number
  balanceDisplayOption?: BalanceDisplayOption
  creditLimit?: number
  minimumBalance?: number | null
  maximumBalance?: number | null
}

export interface CreateAccountRequest {
  name: string
  type: AccountType
  currency: string
  balance?: number
  icon?: string
  color?: string
  sort_order?: number
  accountNumber?: string
  paymentDueDate?: number
  balanceDisplayOption?: BalanceDisplayOption
  creditLimit?: number
  minimumBalance?: number | null
  maximumBalance?: number | null
}

export interface UpdateAccountRequest {
  name?: string
  type?: AccountType
  currency?: string
  balance?: number
  icon?: string
  color?: string
  sort_order?: number
  archived?: boolean
  accountNumber?: string
  paymentDueDate?: number
  balanceDisplayOption?: BalanceDisplayOption
  creditLimit?: number
  minimumBalance?: number | null
  maximumBalance?: number | null
}