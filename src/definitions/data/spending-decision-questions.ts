// Pertanyaan refleksi untuk layar validasi keputusan pembelian (spending decision).
// Pertanyaan disimpan di sini agar mudah disunting dan diterjemahkan.
// Tidak ada jawaban "benar" atau "salah" — sistem tidak secara otomatis menyetujui atau menolak.
// Keputusan akhir sepenuhnya berada di tangan pengguna.
export type ReflectionAnswer = 'yes' | 'no' | 'unsure';

export interface ReflectionQuestion {
	id: string; // kunci unik, juga digunakan sebagai kunci i18n untuk teks pertanyaan
	labelKey: string;
}

export const SPENDING_DECISION_REFLECTION_QUESTIONS: ReflectionQuestion[] = [
	{
		id: 'q1_still_want',
		labelKey: 'spendingDecisions.validation.question.stillWant',
	},
	{
		id: 'q2_genuine_need',
		labelKey: 'spendingDecisions.validation.question.genuineNeed',
	},
	{
		id: 'q3_usage_frequency',
		labelKey: 'spendingDecisions.validation.question.usageFrequency',
	},
	{
		id: 'q4_financial_goals',
		labelKey: 'spendingDecisions.validation.question.financialGoals',
	},
	{
		id: 'q5_without_advertisement',
		labelKey: 'spendingDecisions.validation.question.withoutAdvertisement',
	},
];

export const REFLECTION_ANSWER_OPTIONS: Record<ReflectionAnswer, string> = {
	yes: 'spendingDecisions.validation.answer.yes',
	no: 'spendingDecisions.validation.answer.no',
	unsure: 'spendingDecisions.validation.answer.unsure',
};
