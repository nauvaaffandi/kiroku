export function composeDateTime(date: string, time: string): string {
  const t = time || '00:00'
  return `${date}T${t}:00`
}

export function splitDateTime(dateTime: string): { date: string; time: string } {
  if (!dateTime) return { date: '', time: '' }
  return { date: dateTime.slice(0, 10), time: dateTime.slice(11, 16) }
}
