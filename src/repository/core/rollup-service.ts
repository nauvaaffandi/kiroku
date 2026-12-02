import { FileRollupStore } from './rollup-store'

export interface RollupServiceConfig<TEntity, TRollup, K> {
  namespace: string
  aggregate: (entities: TEntity[], key: K) => TRollup
}

export class RollupService<TEntity, TRollup, K> {
  private readonly store: FileRollupStore<TRollup>

  constructor(private readonly config: RollupServiceConfig<TEntity, TRollup, K>) {
    this.store = new FileRollupStore<TRollup>(config.namespace)
  }

  async get(key: K, fetchEntities: () => Promise<TEntity[]>): Promise<TRollup> {
    const k = String(key)
    const cached = await this.store.get(k)
    if (cached !== null) {
      return cached
    }
    const entities = await fetchEntities()
    const rollup = this.config.aggregate(entities, key)
    await this.store.set(k, rollup)
    return rollup
  }

  async recompute(key: K, entities: TEntity[]): Promise<TRollup> {
    const k = String(key)
    const rollup = this.config.aggregate(entities, key)
    await this.store.set(k, rollup)
    return rollup
  }

  async invalidate(key: K): Promise<void> {
    await this.store.remove(String(key))
  }
}
