import { scheduledRepository } from '@/repository/entities/scheduled.repository'
import { transactionRepository } from '@/repository/entities/transaction.repository'
import { notificationRepository } from '@/repository/entities/notification.repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useLogger } from '@/composables/useLogger'
import { useI18n } from '@/locales'
import dayjs from 'dayjs'
import type { ScheduledPayment } from '@/types'
import type { NotificationItem } from '@/types'

const logger = useLogger()
const { t } = useI18n()

const schedRepo = useRepositoryProxy(scheduledRepository, 'scheduled')
const txnRepo = useRepositoryProxy(transactionRepository, 'transaction')
const notifRepo = useRepositoryProxy(notificationRepository, 'notification')

const DUE_WINDOW_DAYS = 7

export function useScheduledPayment() {
  const isDue = (payment: ScheduledPayment): boolean => {
    if (!payment.active) return false

    const target = payment.next_run ? dayjs(payment.next_run) : dayjs(payment.start_date)
    const now = dayjs().startOf('day')

    if (payment.frequency === 'one_time') {
      // one_time: due once on start_date, not yet processed
      return target.diff(now) <= 0 && payment.occurrences_done === 0
    }

    // recurrent: due when next_run <= now (within a small window)
    const windowEnd = now.add(DUE_WINDOW_DAYS, 'day')
    return target.diff(windowEnd) <= 0
  }

  const advanceNextRun = (payment: ScheduledPayment): string | null => {
    const r = payment.recurrency
    if (!r) return null

    const base = payment.next_run ? dayjs(payment.next_run) : dayjs(payment.start_date)
    let next: dayjs.Dayjs

    switch (r.repeat) {
      case 'daily':
        next = base.add(r.interval, 'day')
        break
      case 'weekly':
        next = base.add(r.interval * 7, 'day')
        break
      case 'monthly':
        next = base.add(r.interval, 'month')
        break
      case 'yearly':
        next = base.add(r.interval, 'year')
        break
      default:
        return null
    }

    return next.startOf('day').toISOString()
  }

  const hasReachedEnd = (payment: ScheduledPayment): boolean => {
    const r = payment.recurrency
    if (!r) return false

    if (r.end_type === 'count' && r.occurrences != null) {
      return payment.occurrences_done >= r.occurrences
    }

    if (r.end_type === 'until_date' && r.end_date) {
      const next = payment.next_run ? dayjs(payment.next_run) : null
      const endPlus = dayjs(r.end_date).add(1, 'day')
      if (next && next.diff(endPlus) >= 0) {
        return true
      }
    }

    return false
  }

  const processDueScheduledPayments = async (): Promise<{ processed: number; created: number }> => {
    logger.info('[useScheduledPayment] processDueScheduledPayments start')

    const payments = await schedRepo.findAll()
    const active = payments.filter((p) => p.active) as ScheduledPayment[]
    const due = active.filter(isDue)

    logger.info('[useScheduledPayment] due payments', { total: active.length, due: due.length })

    let created = 0

    for (const payment of due) {
      try {
        logger.info('[useScheduledPayment] processing', { id: payment.id, name: payment.name })

        // 1. Buat transaction di transaction repo
        const txnDate = payment.next_run ?? payment.start_date
        const txnId = await txnRepo.create({
          type: payment.type,
          date_time: txnDate,
          amount: payment.amount,
          currency: payment.currency,
          from_account_id: payment.from_account_id,
          to_account_id: payment.to_account_id ?? null,
          category_id: payment.category_id ?? null,
          labels: payment.labels ?? '',
          label_ids: payment.label_ids ?? [],
          note: payment.note,
          payee_payer: payment.payee_payer,
          payment_type: payment.payment_type,
          warranty_until: payment.warranty_until ?? null,
          status: payment.status ?? 'cleared',
          place_name: payment.place_name ?? '',
          place_lat: payment.place_lat ?? null,
          place_lng: payment.place_lng ?? null,
          attachments: payment.attachments ?? '',
          template_id: payment.template_id ?? null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })

        logger.info('[useScheduledPayment] transaction created', { scheduledId: payment.id, transactionId: txnId })
        created++

        // 2. Buat notifikasi di notification repo (jika notification aktif)
        if (payment.notification !== 'none') {
          const notifTitle = t('scheduled.notifTitle', { name: payment.name })
          const notifBody = t('scheduled.notifBody', { name: payment.name, date: txnDate })

          const notifItem: NotificationItem = {
            id: crypto.randomUUID(),
            user_id: '',
            type: 'scheduled_payment',
            title: notifTitle,
            body: notifBody,
            data: { scheduled_payment_id: payment.id, transaction_id: txnId },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }

          await notifRepo.create(notifItem)
          logger.info('[useScheduledPayment] notification created', { scheduledId: payment.id })
        }

        // 3. Update scheduled payment state
        const nextRun = advanceNextRun(payment)
        const reachedEnd = hasReachedEnd(payment)

        const updates: Partial<ScheduledPayment> = {
          occurrences_done: payment.occurrences_done + 1,
          updated_at: new Date().toISOString()
        }

        if (payment.frequency === 'one_time') {
          updates.active = false
          updates.next_run = null
        } else {
          updates.next_run = nextRun
          if (reachedEnd) {
            updates.active = false
            updates.next_run = null
          }
        }

        await schedRepo.update(payment.id, updates as ScheduledPayment)
        logger.info('[useScheduledPayment] scheduled payment updated', {
          id: payment.id,
          occurrences_done: updates.occurrences_done,
          active: updates.active,
          next_run: updates.next_run
        })
      } catch (err) {
        logger.error('[useScheduledPayment] failed processing', { id: payment.id, error: err })
      }
    }

    logger.info('[useScheduledPayment] processDueScheduledPayments done', { processed: due.length, created })
    return { processed: due.length, created }
  }

  return {
    processDueScheduledPayments,
    isDue
  }
}
