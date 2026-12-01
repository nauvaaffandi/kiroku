import { useI18n } from '@/locales'
import { useUIStore } from '@/stores/ui'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { transactionRepository } from '@/repository'
import { buildCsvContent, buildExcelRows, makeExportFilename, downloadBlob } from '@/utils/export'
import { exportToExcel } from '@/utils/exportExcel'

export function useTransactionExport() {
  const { t } = useI18n()
  const uiStore = useUIStore()
  const txRepo = useRepositoryProxy(transactionRepository, 'transaction')

  const exportCsv = async () => {
    console.log('[TransactionExport] exportCsv')
    try {
      const transactions = await txRepo.findAll()
      const csv = buildCsvContent(transactions)
      downloadBlob(csv, `${makeExportFilename('transactions')}.csv`, 'text/csv')
      uiStore.success(t('transactions.csvExported'))
    } catch (e) {
      console.log('[TransactionExport] exportCsv failed', e)
      uiStore.error(t('transactions.csvExportFailed'))
    }
  }

  const exportExcel = async () => {
    console.log('[TransactionExport] exportExcel')
    try {
      const transactions = await txRepo.findAll()
      const headers = ['Date', 'Type', 'Amount', 'Category', 'Account', 'Note', 'Status']
      const rows = buildExcelRows(transactions)
      exportToExcel(headers, rows, makeExportFilename('transactions'))
      uiStore.success(t('transactions.excelExported'))
    } catch (e) {
      console.log('[TransactionExport] exportExcel failed', e)
      uiStore.error(t('transactions.excelExportFailed'))
    }
  }

  return { exportCsv, exportExcel }
}
