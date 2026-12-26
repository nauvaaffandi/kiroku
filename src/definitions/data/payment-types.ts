// Metode pembayaran yang tersedia untuk transaksi.
// Referensi statis — nilai yang tersimpan ke repository adalah kode (value).
export type PaymentType =
	| 'cash'
	| 'debit_card'
	| 'credit_card'
	| 'bank_transfer'
	| 'voucher'
	| 'mobile_payment'
	| 'web_payment'

export interface PaymentTypeOption {
	value: PaymentType
	label: string
}

export const PAYMENT_TYPES: PaymentTypeOption[] = [
	{ value: 'cash', label: 'Cash' },
	{ value: 'debit_card', label: 'Debit Card' },
	{ value: 'credit_card', label: 'Credit Card' },
	{ value: 'bank_transfer', label: 'Bank Transfer' },
	{ value: 'voucher', label: 'Voucher' },
	{ value: 'mobile_payment', label: 'Mobile Payment' },
	{ value: 'web_payment', label: 'Web Payment' }
]
