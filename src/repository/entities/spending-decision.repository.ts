import { BaseRepository } from '../crud/base';

export class SpendingDecisionRepository extends BaseRepository<any> {
	constructor() {
		super('spending_decision');
	}

	async findByStatus(status: string): Promise<any[]> {
		return this.findAll({ status });
	}

	async findWaitingOrReady(): Promise<any[]> {
		const all = await this.findAll();
		return all.filter(
			(e) => e.status === 'waiting' || e.status === 'ready_for_validation'
		);
	}

	async findExpiredWaiting(): Promise<any[]> {
		const now = new Date().toISOString();
		const all = await this.findAll({ status: 'waiting' });
		return all.filter((e) => new Date(e.expiresAt) <= new Date(now));
	}
}

export const spendingDecisionRepository = new SpendingDecisionRepository();
