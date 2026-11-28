import { exportToExcel } from '@/utils/exportExcel'
import { transactionRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useUIStore } from '@/stores/ui'
import { formatAmountForDisplay } from '@/utils/amountDisplay'

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')

export function useExport() {
  const uiStore = useUIStore()

  const exportCSV = async () => {
    try {
      const transactions = await txRepo.findAll()
      const headers = ['Date', 'Type', 'Amount', 'Category', 'Account', 'Note', 'Status']
      const rows = transactions.map((txn: any) => [
        txn.date_time,
        txn.type,
        formatAmountForDisplay(txn.amount, 'transfer'),
        txn.category_name || '',
        txn.from_account_name || '',
        txn.note || '',
        txn.status
      ])
      const csv = [headers.join(','), ...rows.map(r => r.map(String).join(','))].join('\n')
      const url = window.URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `transactions-${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      uiStore.success('CSV exported successfully')
    } catch (e) {
      uiStore.error('Failed to export CSV')
    }
  }

  const exportExcel = async () => {
    try {
      const transactions = await txRepo.findAll()
      const headers = ['Date', 'Type', 'Amount', 'Category', 'Account', 'Note', 'Status']
      const rows = transactions.map((txn: any) => [
        txn.date_time,
        txn.type,
        txn.amount,
        txn.category_name || '',
        txn.from_account_name || '',
        txn.note || '',
        txn.status
      ])
      exportToExcel(headers, rows, `transactions-${new Date().toISOString().split('T')[0]}`)
      uiStore.success('Excel exported successfully')
    } catch (e) {
      uiStore.error('Failed to export Excel')
    }
  }

  return { exportCSV, exportExcel }
}
