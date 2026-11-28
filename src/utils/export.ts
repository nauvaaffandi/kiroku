export function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '')
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function buildCsvHeaders(): string[] {
  return ['Date', 'Type', 'Amount', 'Category', 'Account', 'Note', 'Status']
}

export function buildCsvRow(tx: any): string[] {
  return [
    escapeCsvCell(tx.date_time),
    escapeCsvCell(tx.type),
    escapeCsvCell(tx.amount),
    escapeCsvCell(tx.category_name ?? ''),
    escapeCsvCell(tx.from_account_name ?? ''),
    escapeCsvCell(tx.note ?? ''),
    escapeCsvCell(tx.status),
  ]
}

export function buildCsvContent(transactions: any[]): string {
  const lines: string[] = []
  lines.push(buildCsvHeaders().join(','))
  for (const tx of transactions) {
    lines.push(buildCsvRow(tx).join(','))
  }
  return lines.join('\n')
}

export function buildExcelRows(transactions: any[]): any[][] {
  return transactions.map((tx) => [
    tx.date_time,
    tx.type,
    tx.amount,
    tx.category_name ?? '',
    tx.from_account_name ?? '',
    tx.note ?? '',
    tx.status,
  ])
}

export function makeExportFilename(prefix: string): string {
  const today = new Date().toISOString().split('T')[0]
  return `${prefix}-${today}`
}

export function downloadBlob(content: string | Blob, filename: string, mimeType: string): void {
  const blob = typeof content === 'string' ? new Blob([content], { type: mimeType }) : content
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}
