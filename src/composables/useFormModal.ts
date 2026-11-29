import { ref, watch } from 'vue'

export function useFormModal<T>(modelValue: () => boolean, getValue: () => T, emit: (...args: any[]) => void) {
  const isOpen = ref(modelValue())
  const formData = ref<T>(getValue())

  watch(modelValue, (val) => {
    isOpen.value = val
    if (val) {
      formData.value = getValue()
    }
  })

  watch(isOpen, (val) => {
    emit('update:modelValue', val)
  })

  return { isOpen, formData }
}
