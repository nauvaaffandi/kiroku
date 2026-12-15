import { useI18n } from '@/locales'
import { useUIStore } from '@/stores/ui'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { transactionRepository } from '@/repository/entities/transaction.repository'
import { buildCsvContent, buildExcelRows, makeExportFilename, downloadBlob } from '@/utils/export'
import { exportToExcel } from '@/utils/exportExcel'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

export function useTransactionExport() {
  const { t } = useI18n()
  const uiStore = useUIStore()
  const txRepo = useRepositoryProxy(transactionRepository, 'transaction')

  const exportCsv = async () => {
    logger.info('[TransactionExport] exportCsv')
    try {
      const transactions = await txRepo.findAll()
      const csv = buildCsvContent(transactions)
      downloadBlob(csv, `${makeExportFilename('transactions')}.csv`, 'text/csv')
      uiStore.success(t('transactions.csvExported'))
    } catch (e) {
      logger.error('[TransactionExport] exportCsv failed', e)
      uiStore.error(t('transactions.csvExportFailed'))
    }
  }

  const exportExcel = async () => {
    logger.info('[TransactionExport] exportExcel')
    try {
      const transactions = await txRepo.findAll()
      const headers = ['Date', 'Type', 'Amount', 'Category', 'Account', 'Note', 'Status']
      const rows = buildExcelRows(transactions)
      exportToExcel(headers, rows, makeExportFilename('transactions'))
      uiStore.success(t('transactions.excelExported'))
    } catch (e) {
      logger.error('[TransactionExport] exportExcel failed', e)
      uiStore.error(t('transactions.excelExportFailed'))
    }
  }

  return { exportCsv, exportExcel }
}
