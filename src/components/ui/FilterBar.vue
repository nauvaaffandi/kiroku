<template>
  <div class="filters-bar">
    <div v-for="field in fields" :key="field.key" class="filter-group">
      <BaseInput
        v-if="field.type === 'search'"
        v-model="localFilters[field.key]"
        type="search"
        :placeholder="field.placeholder"
        @input="onSearch"
      />
      <BaseSelect
        v-else-if="field.type === 'select'"
        v-model="localFilters[field.key]"
        :options="field.options ?? []"
        :placeholder="field.placeholder"
        @change="onChange"
      />
      <BaseInput
        v-else
        v-model="localFilters[field.key]"
        :type="field.type"
        :placeholder="field.placeholder"
        @change="onChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseInput from './BaseInput.vue'
import BaseSelect from './BaseSelect.vue'
import type { FilterField } from '@/types'

interface Props {
  modelValue: any
  fields: FilterField[]
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:modelValue': [value: any]
  change: []
  search: [value: string]
}>()

const localFilters = ref({ ...props.modelValue })

const syncFromModel = (newVal: any) => {
  localFilters.value = { ...newVal }
}

watch(() => props.modelValue, (newVal) => {
  syncFromModel(newVal)
}, { deep: true })

const onChange = () => {
  emit('update:modelValue', { ...localFilters.value })
  emit('change')
}

const onSearch = (event: Event) => {
  const target = event.target as HTMLInputElement
  emit('search', target.value)
}
</script>

<style scoped>
@reference "tailwindcss";

.filters-bar {
  @apply grid gap-4 mb-6 p-4 border border-[var(--border-primary)] bg-[var(--bg-card)];
  border-radius: var(--radius-lg);
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}

.filter-group {
  @apply flex flex-col;
}
</style>
