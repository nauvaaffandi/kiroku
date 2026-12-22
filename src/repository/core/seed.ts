import type { EntityKind } from '../types'
import { filesystem } from './filesystem'
import { currencyRepository } from '../entities/currency.repository'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

const BASE_PATH = 'data'

const ENTITY_DIRS = {
	account: true,
	category: true,
	currency: true,
	label: true,
	notification: true,
	transaction: true,
	template: true,
	scheduled: true,
	budget: true,
	goal: true,
	setting: true,
	spending_decision: true,
} satisfies Record<EntityKind, true>

export async function seed(): Promise<void> {
	const dirs = Object.keys(ENTITY_DIRS).map((kind) => `${BASE_PATH}/${kind}`)
	logger.debug('[Seed] start', { dirs })

	let created = 0
	for (const dir of dirs) {
		try {
			if (await filesystem.fileExists(dir)) {
				logger.debug('[Seed] exists, skip', { dir })
				continue
			}
			await filesystem.ensureDir(dir)
			created++
			logger.debug('[Seed] created', { dir })
		} catch (error) {
			logger.error('[Seed] ensure failed', { dir, error })
		}
	}

	await currencyRepository.pick('USD')
	logger.debug('[Seed] USD picked as default')

	logger.debug('[Seed] done', { count: dirs.length, created })
}
