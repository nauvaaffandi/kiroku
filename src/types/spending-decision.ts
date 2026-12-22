// Spending Decision Types — entitas niat pembelian belum terwujud (impulse-buying prevention).
import type { PurchaseCategory } from '@/definitions/data/purchase-thresholds'
import type { ReflectionAnswer } from '@/definitions/data/spending-decision-questions';

export type SpendingDecisionStatus =
	| 'waiting'
	| 'ready_for_validation'
	| 'approved'
	| 'rejected'
	| 'extended';

export interface SpendingDecision {
	id: string;
	itemName: string;
	amount: number; // jumlah dalam mata uang asli input
	currency: string; // kode mata uang input (contoh: 'IDR', 'USD', 'JPY')
	amountUsd: number; // jumlah terkonversi ke USD (digunakan untuk kategorisasi)
	category: PurchaseCategory; // small | medium | large
	coolingOffHours: number; // durasi pendingin dalam jam
	createdAt: string; // ISO timestamp saat niat dicatat
	expiresAt: string; // ISO timestamp saat pendingin habis
	status: SpendingDecisionStatus;
	note?: string;
	reflectionAnswers?: Record<string, ReflectionAnswer>; // jawaban pertanyaan refleksi (id -> jawaban)
	decisionAt?: string; // ISO timestamp saat keputusan dibuat
	decision?: 'approved' | 'rejected' | 'extended'; // keputusan akhir
	extendedCount?: number; // berapa kali diperpanjang
}

export interface CreateSpendingDecisionRequest {
	itemName: string;
	amount: number;
	currency: string;
	category?: PurchaseCategory; // jika tidak ditentukan, sistem menentukan otomatis
	coolingOffHours?: number; // untuk kategori 'large', durasi kustom dalam jam
	note?: string;
}

export interface UpdateSpendingDecisionRequest {
	itemName?: string;
	amount?: number;
	currency?: string;
	category?: PurchaseCategory;
	coolingOffHours?: number;
	note?: string;
	status?: SpendingDecisionStatus;
	reflectionAnswers?: Record<string, ReflectionAnswer>;
	decisionAt?: string;
	decision?: 'approved' | 'rejected' | 'extended';
	extendedCount?: number;
	expiresAt?: string;
}

export interface SpendingDecisionFilters {
	status?: SpendingDecisionStatus;
	category?: PurchaseCategory;
	currency?: string;
}
