<template>
  <div class="statistics-layout">
    <RouterView />
  </div>

  <FloatingPanel
    v-model="panelExpanded"
    label="Toggle statistics filters"
    :left="sidebarLeft"
    :width="sidebarPanelWidth"
  >
    <template #collapsed>
      <StatisticsFilter compact />
    </template>
    <StatisticsFilter />
  </FloatingPanel>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUIStore } from '@/stores/ui'
import { useStatisticsStore } from '@/stores/statistics'
import FloatingPanel from '@/components/shared/FloatingPanel.vue'
import StatisticsFilter from '@/views/statistics/components/StatisticsFilter.vue'

const uiStore = useUIStore()
const store = useStatisticsStore()
const panelExpanded = ref(false)

const sidebarPx = computed(() => (uiStore.sidebarOpen ? 280 : 64))
const sidebarLeft = computed(() => `${sidebarPx.value}px`)
const sidebarPanelWidth = computed(() => `calc(100% - ${sidebarPx.value}px)`)

onMounted(() => {
  store.fetchAccounts()
})
</script>

<style scoped>
@reference "tailwindcss";

.statistics-layout {
  @apply mx-auto p-4 flex flex-col w-full max-w-[480px] pb-[100px];
}
</style>
