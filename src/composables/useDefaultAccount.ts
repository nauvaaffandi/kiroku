import { ref } from 'vue'
import { transactionRepository } from '@/repository/entities/transaction.repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useLogger } from '@/composables/useLogger'
import type { TransactionType } from '@/types'

const logger = useLogger()

type DefaultAccount = {
  expense: string
  income: string
  transferFrom: string
  transferTo: string
}

export function useDefaultAccount() {
  const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
  const cache = ref<DefaultAccount | null>(null)

  const topAccount = (txs: any[], type: TransactionType, field: 'from_account_id' | 'to_account_id') => {
    const counts: Record<string, number> = {}
    for (const tx of txs) {
      if (tx.type !== type) continue
      const id = tx[field]
      if (!id) continue
      counts[id] = (counts[id] ?? 0) + 1
    }
    const entry = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
    return entry ? entry[0] : ''
  }

  const load = async (): Promise<DefaultAccount> => {
    if (cache.value) return cache.value
    logger.info('[DefaultAccount] loading transaction history')
    try {
      const txs = await txRepo.findAll()
      const defaults: DefaultAccount = {
        expense: topAccount(txs, 'expense', 'from_account_id'),
        income: topAccount(txs, 'income', 'from_account_id'),
        transferFrom: topAccount(txs, 'transfer', 'from_account_id'),
        transferTo: topAccount(txs, 'transfer', 'to_account_id')
      }
      cache.value = defaults
      logger.info('[DefaultAccount] defaults computed', defaults)
      return defaults
    } catch (e) {
      logger.error('[DefaultAccount] load failed', e)
      return { expense: '', income: '', transferFrom: '', transferTo: '' }
    }
  }

  return { load }
}
