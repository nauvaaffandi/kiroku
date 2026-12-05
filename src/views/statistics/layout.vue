<template>
  <div class="statistics-layout">
    <RouterView />
    <FilterWidget
      :label="t('statistics.filter.toggle')"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useFilterStore } from '@/stores/filter'
import { useI18n } from '@/locales'
import { FilterWidget } from '@/widgets/filter'

const filterStore = useFilterStore()
const { t } = useI18n()

onMounted(() => {
  filterStore.fetchAccounts()
})
</script>

<style scoped>
@reference "tailwindcss";

.statistics-layout {
  @apply mx-auto p-4 flex flex-col w-full max-w-[480px] pb-[100px];
}
</style>
