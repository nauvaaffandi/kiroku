import { useSettingsStore } from '@/stores/settings'
import dayjs from 'dayjs'

export function useDateFormat() {
  const settingsStore = useSettingsStore()

  const formatDate = (dateStr: string) => {
    const fmt = settingsStore.dateFormat || 'YYYY-MM-DD'
    return dayjs(dateStr).format(fmt)
  }

  return { formatDate }
}
