// Ambang batas kategori pembelian untuk mekanisme cooling-off (impulse-buying prevention).
// Semua nilai dalam mata uang dasar (USD). Jumlah input dalam mata uang apa pun akan
// dikonversi ke USD melalui useExchangeRate sebelum dibandingkan ambang ini.
// Nilai dapat diubah pengguna melalui pengaturan atau dengan mengedit file ini.
export type PurchaseCategory = 'small' | 'medium' | 'large';

export interface PurchaseThreshold {
	category: PurchaseCategory;
	labelKey: string; // kunci i18n untuk label kategori
	maxUsd: number | null; // ambang atas (eksklusif), null = tanpa batas atas
	coolingOffHours: number; // durasi pendingin dalam jam
}

export const PURCHASE_THRESHOLDS: PurchaseThreshold[] = [
	{
		category: 'small',
		labelKey: 'spendingDecisions.category.small',
		maxUsd: 50,
		coolingOffHours: 24, // 1 hari
	},
	{
		category: 'medium',
		labelKey: 'spendingDecisions.category.medium',
		maxUsd: 500,
		coolingOffHours: 72, // 3 hari
	},
	{
		category: 'large',
		labelKey: 'spendingDecisions.category.large',
		maxUsd: null, // tanpa batas atas
		coolingOffHours: 168, // 7 hari (minimum rentang 7-30 hari)
	},
];

export const COOLING_OFF_MIN_HOURS = 24;
export const COOLING_OFF_MAX_HOURS_LARGE = 720; // 30 hari

export function getThresholdForUsd(amountUsd: number): PurchaseThreshold {
	for (const t of PURCHASE_THRESHOLDS) {
		if (t.maxUsd === null || amountUsd < t.maxUsd) {
			return t;
		}
	}
	// Fallback ke kategori terbesar jika tidak cocok
	return PURCHASE_THRESHOLDS[PURCHASE_THRESHOLDS.length - 1];
}

export function getThresholdByCategory(category: PurchaseCategory): PurchaseThreshold {
	const found = PURCHASE_THRESHOLDS.find((t) => t.category === category);
	if (!found) {
		throw new Error(`Unknown purchase category: ${category}`);
	}
	return found;
}
