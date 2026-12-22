import { computed, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { useExchangeRate } from '@/composables/useExchangeRate';
import { useLogger } from '@/composables/useLogger'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { spendingDecisionRepository, notificationRepository } from '@/repository'
import { useUIStore } from '@/stores/ui'
import { useI18n } from '@/locales'
import type {
	SpendingDecision,
	CreateSpendingDecisionRequest,
	UpdateSpendingDecisionRequest,
} from '@/types/spending-decision'
import {
	getThresholdForUsd,
	type PurchaseThreshold,
} from '@/definitions/data/purchase-thresholds'

const logger = useLogger()
const { t } = useI18n()
const uiStore = useUIStore()
const { toUsd, fetchRate } = useExchangeRate()

const repo = useRepositoryProxy(spendingDecisionRepository, 'spending_decision')
const notifRepo = useRepositoryProxy(notificationRepository, 'notification')

const decisions = ref<SpendingDecision[]>([])
const loading = ref(false)
const syncReady = ref(false)

/**
 * Hitung waktu habis (expiresAt) dari createdAt + coolingOffHours.
 */
function computeExpiresAt(createdAt: string, coolingOffHours: number): string {
	return dayjs(createdAt).add(coolingOffHours, 'hour').toISOString()
}

/**
 * Tentukan kategori berdasarkan jumlah dalam USD.
 */
function categorize(amountUsd: number): PurchaseThreshold {
	return getThresholdForUsd(amountUsd)
}

/**
 * Periksa apakah niat yang statusnya waiting sudah melewati waktu habis.
 * Mengembalikan daftar ID yang perlu transisi ke ready_for_validation.
 */
function checkExpired(decisionsList: SpendingDecision[]): string[] {
	const now = new Date()
	const expiredIds: string[] = []
	for (const d of decisionsList) {
		if (d.status !== 'waiting') continue
		if (new Date(d.expiresAt) <= now) {
			expiredIds.push(d.id)
		}
	}
	return expiredIds
}

/**
 * Muat semua niat pembelian dari repository, lalu periksa expiry dan buat notifikasi
 * untuk yang sudah berubah ke ready_for_validation.
 */
async function loadDecisions(): Promise<void> {
	loading.value = true
	logger.debug('[useSpendingDecision] loadDecisions start')
	try {
		const raw = await repo.findAll()
		decisions.value = raw as SpendingDecision[]

		// Periksa expired waiting → transisi ke ready_for_validation + notifikasi
		const expiredIds = checkExpired(decisions.value)
		for (const id of expiredIds) {
			await markReadyForValidation(id)
		}

		// Muat ulang setelah transisi expiry
		const raw2 = await repo.findAll()
		decisions.value = raw2 as SpendingDecision[]

		syncReady.value = true
		logger.debug('[useSpendingDecision] loadDecisions success', { count: decisions.value.length })
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] loadDecisions error', err)
		throw err
	} finally {
		loading.value = false
	}
}

/**
 * Tandai niat sebagai ready_for_validation dan buat notifikasi di repository notification.
 */
async function markReadyForValidation(id: string): Promise<void> {
	logger.debug('[useSpendingDecision] markReadyForValidation start target=%s', id)
	try {
		await repo.update(id, { status: 'ready_for_validation' } as UpdateSpendingDecisionRequest)
		await createExpiryNotification(id)
		logger.debug('[useSpendingDecision] markReadyForValidation success target=%s', id)
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] markReadyForValidation error target=%s', id, err)
		throw err
	}
}

/**
 * Buat entri notifikasi saat periode pendingin habis.
 */
async function createExpiryNotification(decisionId: string): Promise<void> {
	const decision = decisions.value.find((d) => d.id === decisionId)
	if (!decision) return

	const title = t('spendingDecisions.notification.readyTitle', { item: decision.itemName })
	const body = t('spendingDecisions.notification.readyBody', {
		item: decision.itemName,
		category: decision.category,
	})

	logger.debug('[useSpendingDecision] createExpiryNotification start target=%s', decisionId)
	try {
		await notifRepo.create({
			id: `spending-decision:${decisionId}`,
			title,
			body,
			type: 'spending_decision_ready',
			relatedId: decisionId,
			read: false,
			createdAt: new Date().toISOString(),
		} as any)
		logger.debug('[useSpendingDecision] createExpiryNotification success target=%s', decisionId)
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] createExpiryNotification error target=%s', decisionId, err)
		// Gagal membuat notifikasi tidak boleh menghentikan alur utama
		uiStore.error(t('repository.error.fetch', { entity: 'notification' }))
	}
}

/**
 * Buat niat pembelian baru. Konversi jumlah ke USD, tentukan kategori, hitung durasi pendingin.
 */
async function createDecision(data: CreateSpendingDecisionRequest): Promise<string> {
	logger.debug('[useSpendingDecision] createDecision start', { itemName: data.itemName, amount: data.amount, currency: data.currency })

	// Pastikan exchange rate tersedia
	await fetchRate()

	const amountUsd = toUsd(data.amount)
	const threshold = categorize(amountUsd)

	let coolingOffHours = data.coolingOffHours
	if (!coolingOffHours) {
		coolingOffHours = threshold.coolingOffHours
	}

	const now = new Date().toISOString()
	const expiresAt = computeExpiresAt(now, coolingOffHours)

	const entity: Omit<SpendingDecision, 'id'> = {
		itemName: data.itemName,
		amount: data.amount,
		currency: data.currency,
		amountUsd,
		category: threshold.category,
		coolingOffHours,
		createdAt: now,
		expiresAt,
		status: 'waiting',
		note: data.note,
		extendedCount: 0,
	}

	logger.debug('[useSpendingDecision] createDecision computed', {
		amountUsd,
		category: threshold.category,
		coolingOffHours,
		expiresAt,
	})

	try {
		const id = await repo.create(entity)
		logger.debug('[useSpendingDecision] createDecision success id=%s', id)
		await loadDecisions()
		return id
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] createDecision error', err)
		throw err
	}
}

/**
 * Perbarui niat pembelian. Jika jumlah/mata uang berubah, hitung ulang kategori dan waktu habis.
 */
async function updateDecision(id: string, data: UpdateSpendingDecisionRequest): Promise<void> {
	logger.debug('[useSpendingDecision] updateDecision start target=%s', id)

	const current = await repo.findById(id)
	if (!current) {
		throw new Error(`Spending decision not found: ${id}`)
	}

	let amountUsd = current.amountUsd
	let category = current.category
	let coolingOffHours = current.coolingOffHours

	if (data.amount !== undefined || data.currency !== undefined) {
		await fetchRate()
		const amount = data.amount !== undefined ? data.amount : current.amount
		amountUsd = toUsd(amount)
		const threshold = categorize(amountUsd)
		category = threshold.category
		if (!data.coolingOffHours) {
			coolingOffHours = threshold.coolingOffHours
		}
	}

	if (data.coolingOffHours !== undefined) {
		coolingOffHours = data.coolingOffHours
	}

	const expiresAt = computeExpiresAt(current.createdAt, coolingOffHours)

	const updateData: UpdateSpendingDecisionRequest & { amountUsd?: number } = {
		...data,
		amountUsd,
		category,
		coolingOffHours,
		expiresAt,
	}

	try {
		await repo.update(id, updateData)
		logger.debug('[useSpendingDecision] updateDecision success target=%s', id)
		await loadDecisions()
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] updateDecision error target=%s', id, err)
		throw err
	}
}

/**
 * Hapus (soft-delete) niat pembelian.
 */
async function deleteDecision(id: string): Promise<void> {
	logger.debug('[useSpendingDecision] deleteDecision start target=%s', id)
	try {
		await repo.delete(id)
		logger.debug('[useSpendingDecision] deleteDecision success target=%s', id)
		await loadDecisions()
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] deleteDecision error target=%s', id, err)
		throw err
	}
}

/**
 * Setujui pembelian (terminal state).
 */
async function approveDecision(id: string, reflectionAnswers: Record<string, 'yes' | 'no' | 'unsure'>): Promise<void> {
	logger.debug('[useSpendingDecision] approveDecision start target=%s', id)
	try {
		await repo.update(id, {
			status: 'approved',
			decision: 'approved',
			decisionAt: new Date().toISOString(),
			reflectionAnswers,
		} as UpdateSpendingDecisionRequest)
		logger.debug('[useSpendingDecision] approveDecision success target=%s', id)
		await loadDecisions()
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] approveDecision error target=%s', id, err)
		throw err
	}
}

/**
 * Tolak pembelian (terminal state).
 */
async function rejectDecision(id: string, reflectionAnswers: Record<string, 'yes' | 'no' | 'unsure'>): Promise<void> {
	logger.debug('[useSpendingDecision] rejectDecision start target=%s', id)
	try {
		await repo.update(id, {
			status: 'rejected',
			decision: 'rejected',
			decisionAt: new Date().toISOString(),
			reflectionAnswers,
		} as UpdateSpendingDecisionRequest)
		logger.debug('[useSpendingDecision] rejectDecision success target=%s', id)
		await loadDecisions()
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] rejectDecision error target=%s', id, err)
		throw err
	}
}

/**
 * Perpanjang waktu tunggu (edit durasi entitas yang sama, bukan buat entitas baru).
 * Menambah coolingOffHours baru dan me-reset expiresAt dari createdAt asli atau sekarang.
 */
async function extendDecision(id: string, additionalHours: number): Promise<void> {
	logger.debug('[useSpendingDecision] extendDecision start target=%s additionalHours=%s', id, additionalHours)
	try {
		const current = await repo.findById(id)
		if (!current) {
			throw new Error(`Spending decision not found: ${id}`)
		}

		const now = new Date().toISOString()
		const newCoolingOffHours = current.coolingOffHours + additionalHours
		const newExpiresAt = computeExpiresAt(now, newCoolingOffHours)

		await repo.update(id, {
			status: 'waiting',
			coolingOffHours: newCoolingOffHours,
			expiresAt: newExpiresAt,
			extendedCount: (current.extendedCount || 0) + 1,
		} as UpdateSpendingDecisionRequest)

		logger.debug('[useSpendingDecision] extendDecision success target=%s', id)
		await loadDecisions()
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] extendDecision error target=%s', id, err)
		throw err
	}
}

/**
 * Simpan jawaban refleksi untuk niat yang statusnya ready_for_validation.
 */
async function saveReflectionAnswers(
	id: string,
	answers: Record<string, 'yes' | 'no' | 'unsure'>
): Promise<void> {
	logger.debug('[useSpendingDecision] saveReflectionAnswers start target=%s', id)
	try {
		await repo.update(id, { reflectionAnswers: answers } as UpdateSpendingDecisionRequest)
		logger.debug('[useSpendingDecision] saveReflectionAnswers success target=%s', id)
		await loadDecisions()
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] saveReflectionAnswers error target=%s', id, err)
		throw err
	}
}

/**
 * Ambil niat tunggal berdasarkan ID.
 */
async function getDecision(id: string): Promise<SpendingDecision | null> {
	logger.debug('[useSpendingDecision] getDecision start target=%s', id)
	try {
		const result = await repo.findById(id)
		return (result as SpendingDecision) ?? null
	} catch (err: unknown) {
		logger.error('[useSpendingDecision] getDecision error target=%s', id, err)
		return null
	}
}

// Watch untuk auto-sync expiry tiap menit saat ada data
watch(
	() => decisions.value,
	() => {
		if (!syncReady.value) return
		const expiredIds = checkExpired(decisions.value)
		for (const id of expiredIds) {
			void markReadyForValidation(id)
		}
	},
	{ deep: true }
)

export function useSpendingDecision() {
	return {
		decisions: computed(() => decisions.value),
		loading: computed(() => loading.value),
		syncReady: computed(() => syncReady.value),
		loadDecisions,
		createDecision,
		updateDecision,
		deleteDecision,
		approveDecision,
		rejectDecision,
		extendDecision,
		saveReflectionAnswers,
		getDecision,
		checkExpired,
		categorize,
		toUsd,
		fetchRate,
	}
}
