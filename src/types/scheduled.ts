import type { TransactionType, TransactionStatus } from './transaction'

export type ScheduledFrequency = 'one_time' | 'recurrent'
export type RepeatFreq = 'daily' | 'weekly' | 'monthly' | 'yearly'
export type NotificationTiming = 'none' | 'on_due_date' | 'one_day_before' | 'three_days_before' | 'week_before'
export type EndType = 'forever' | 'until_date' | 'count'
export type MonthlyMode = 'same_day' | 'fourth_saturday'

export interface RecurrencyConfig {
  repeat: RepeatFreq
  interval: number
  weekdays?: number[]
  monthly_mode?: MonthlyMode
  end_type: EndType
  end_date?: string | null
  occurrences?: number | null
}

export interface ScheduledPayment {
  id: string
  name: string
  type: TransactionType
  frequency: ScheduledFrequency
  start_date: string
  end_date?: string | null
  amount: number
  currency: string
  from_account_id: string | null
  to_account_id?: string | null
  category_id?: string | null
  labels?: string | string[]
  label_ids?: string[]
  note: string
  payee_payer: string
  payment_type: string
  warranty_until?: string | null
  status?: TransactionStatus
  place_name?: string
  place_lat?: number | null
  place_lng?: number | null
  attachments?: string
  template_id?: string | null
  recurrency?: RecurrencyConfig
  notification: NotificationTiming
  next_run?: string | null
  occurrences_done: number
  active: boolean
  created_at: string
  updated_at: string
}

export interface ScheduledFilters {
  q: string
  type: string
  frequency: string
  active: string
  sort: string
  order: string
}

export interface CreateScheduledPaymentRequest {
  name: string
  type: TransactionType
  frequency: ScheduledFrequency
  start_date: string
  end_date?: string | null
  amount: number
  currency: string
  from_account_id?: string | null
  to_account_id?: string | null
  category_id?: string | null
  labels?: string | string[]
  label_ids?: string[]
  note?: string
  payee_payer?: string
  payment_type?: string
  warranty_until?: string | null
  status?: TransactionStatus
  place_name?: string
  place_lat?: number | null
  place_lng?: number | null
  attachments?: string
  template_id?: string | null
  recurrency?: RecurrencyConfig
  notification?: NotificationTiming
  active?: boolean
}

export interface UpdateScheduledPaymentRequest {
  name?: string
  type?: TransactionType
  frequency?: ScheduledFrequency
  start_date?: string
  end_date?: string | null
  amount?: number
  currency?: string
  from_account_id?: string | null
  to_account_id?: string | null
  category_id?: string | null
  labels?: string | string[]
  label_ids?: string[]
  note?: string
  payee_payer?: string
  payment_type?: string
  warranty_until?: string | null
  status?: TransactionStatus
  place_name?: string
  place_lat?: number | null
  place_lng?: number | null
  attachments?: string
  template_id?: string | null
  recurrency?: RecurrencyConfig
  notification?: NotificationTiming
  active?: boolean
}
