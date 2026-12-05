import { accountRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useLocalNotification } from '@/composables/useLocalNotification'
import { useI18n } from '@/locales'
import { useAmount } from '@/composables/useAmount'
import { Preferences } from '@capacitor/preferences'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

const QUEUE_KEY = 'balance-alert:queue'

export function useBalanceAlert() {
  const { t } = useI18n()
  const { format } = useAmount()
  const { schedule } = useLocalNotification()
  const acctRepo = useRepositoryProxy(accountRepository, 'account')

  const enqueue = async (notification: {
    id: number
    title: string
    body: string
  }): Promise<void> => {
    const { value } = await Preferences.get({ key: QUEUE_KEY })
    const queue: any[] = value ? JSON.parse(value) : []
    queue.push(notification)
    await Preferences.set({ key: QUEUE_KEY, value: JSON.stringify(queue) })
  }

  const drainQueue = async (): Promise<void> => {
    const { value } = await Preferences.get({ key: QUEUE_KEY })
    if (!value) return
    const queue: any[] = JSON.parse(value)
    for (const n of queue) {
      try {
        await schedule({ id: n.id, title: n.title, body: n.body })
        logger.info('[BalanceAlert] drained notification', { id: n.id, title: n.title })
      } catch (err) {
        console.error('[BalanceAlert] drain failed', { id: n.id }, err)
      }
    }
    await Preferences.remove({ key: QUEUE_KEY })
  }

  const checkBalances = async (): Promise<void> => {
    let accounts: any[]
    try {
      accounts = await acctRepo.findAll()
    } catch (err) {
      console.error('[BalanceAlert] failed to read accounts', err)
      return
    }

    for (const account of accounts) {
      if (!account || account.balance == null) continue

      const currency = account.currency || 'IDR'
      const formatted = format(account.balance, { currency })
      const name = account.name || ''

      // Minimum balance breach
      if (
        account.notifyMinimumBalance &&
        account.minimumBalance != null &&
        account.balance < account.minimumBalance
      ) {
        try {
          await enqueue({
            id: Date.now(),
            title: t('accounts.balanceAlertTitle', { name }),
            body: t('accounts.balanceAlertBody', {
              type: t('accounts.balanceAlertMin') ?? 'minimum',
              value: formatted
            })
          })
          logger.info('[BalanceAlert] min alert queued', { accountId: account.id, balance: account.balance })
        } catch (err) {
          console.error('[BalanceAlert] min queue failed', err)
        }
      }

      // Maximum balance breach
      if (
        account.notifyMaximumBalance &&
        account.maximumBalance != null &&
        account.balance > account.maximumBalance
      ) {
        try {
          await enqueue({
            id: Date.now() + 1,
            title: t('accounts.balanceAlertTitle', { name }),
            body: t('accounts.balanceAlertBody', {
              type: t('accounts.balanceAlertMax') ?? 'maximum',
              value: formatted
            })
          })
          logger.info('[BalanceAlert] max alert queued', { accountId: account.id, balance: account.balance })
        } catch (err) {
          console.error('[BalanceAlert] max queue failed', err)
        }
      }
    }

    // Drain queue (send notifications) if we're in foreground
    await drainQueue()
  }

  return { checkBalances, drainQueue }
}
