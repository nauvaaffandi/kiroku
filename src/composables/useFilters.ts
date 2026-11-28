import { ref } from 'vue'

export interface FilterField {
  key: string
  type: 'search' | 'select' | 'text' | 'date'
  label?: string
  placeholder?: string
  options?: { value: string; label: string }[]
}

export function useFilters<T extends Record<string, any>>(initialModel: T) {
  const localFilters = ref<T>({ ...initialModel })

  const syncFromModel = (newVal: T) => {
    localFilters.value = { ...newVal }
  }

  return {
    localFilters,
    syncFromModel
  }
}
