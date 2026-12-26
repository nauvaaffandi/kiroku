import type { Label } from '@/types'

export function autoAssignLabelNames(labels: Label[]): string[] {
  return labels.filter((l) => l.autoAssign).map((l) => l.name)
}

export function mergeAutoAssignLabels(existing: string, labels: Label[]): string {
  const names = existing.split(',').map((s) => s.trim()).filter(Boolean)
  for (const name of autoAssignLabelNames(labels)) {
    if (!names.includes(name)) names.push(name)
  }
  return names.join(', ')
}
