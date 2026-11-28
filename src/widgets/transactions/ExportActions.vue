<template></template>

<script setup lang="ts">
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { transactionRepository } from '@/repository'
import { useUIStore } from '@/stores/ui'
import { buildCsvContent, buildExcelRows, makeExportFilename, downloadBlob } from '@/utils/export'
import { exportToExcel } from '@/utils/exportExcel'

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const uiStore = useUIStore()

const exportCsv = async () => {
  try {
    const transactions = await txRepo.findAll()
    const csv = buildCsvContent(transactions)
    downloadBlob(csv, `${makeExportFilename('transactions')}.csv`, 'text/csv')
    uiStore.success('CSV exported successfully')
  } catch (e) {
    uiStore.error('Failed to export CSV')
  }
}

const exportExcel = async () => {
  try {
    const transactions = await txRepo.findAll()
    const headers = ['Date', 'Type', 'Amount', 'Category', 'Account', 'Note', 'Status']
    const rows = buildExcelRows(transactions)
    exportToExcel(headers, rows, makeExportFilename('transactions'))
    uiStore.success('Excel exported successfully')
  } catch (e) {
    uiStore.error('Failed to export Excel')
  }
}

defineExpose({ exportCsv, exportExcel })
</script>
