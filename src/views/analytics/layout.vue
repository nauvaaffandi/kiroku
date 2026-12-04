<template>
  <div class="analytics-layout">
    <RouterView />
  </div>

  <FloatingPanel
    v-model="panelExpanded"
    label="Toggle analytics filters"
    :left="sidebarLeft"
    :width="sidebarPanelWidth"
  >
    <template #collapsed>
      <AnalyticsFilter compact />
    </template>
    <AnalyticsFilter />
  </FloatingPanel>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useUIStore } from '@/stores/ui'
import { useAnalyticsStore } from '@/stores/analytics'
import FloatingPanel from '@/components/shared/FloatingPanel.vue'
import AnalyticsFilter from '@/views/analytics/components/AnalyticsFilter.vue'

const uiStore = useUIStore()
const store = useAnalyticsStore()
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

.analytics-layout {
  @apply mx-auto p-4 flex flex-col w-full max-w-[480px] pb-[100px];
}
</style>
