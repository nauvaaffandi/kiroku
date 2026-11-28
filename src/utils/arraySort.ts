export type SortOrder = 'ASC' | 'DESC'

export function sortArray<T>(array: T[], key: keyof T, order: SortOrder = 'ASC'): T[] {
  const direction = order === 'DESC' ? -1 : 1
  return [...array].sort((a, b) => {
    const av = String(a[key] ?? '')
    const bv = String(b[key] ?? '')
    if (av < bv) return -1 * direction
    if (av > bv) return 1 * direction
    return 0
  })
}
