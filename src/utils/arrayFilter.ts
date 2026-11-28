export function filterByPredicate<T>(array: T[], predicate: (item: T) => boolean): T[] {
  return array.filter(predicate)
}

export function matchFilters<T extends Record<string, unknown>>(item: T, filters: Record<string, string>): boolean {
  for (const [key, value] of Object.entries(filters)) {
    if (!value) continue
    const itemValue = String(item[key] ?? '')
    if (!itemValue.toLowerCase().includes(value.toLowerCase())) return false
  }
  return true
}
