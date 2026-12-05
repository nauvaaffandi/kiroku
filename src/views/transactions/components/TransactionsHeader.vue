<template>
  <header class="page-header">
    <div>
      <h1>{{ t('transactions.title') }}</h1>
      <p class="page-subtitle">{{ t('transactions.addTransaction') }}</p>
    </div>
    <div class="header-actions">
      <BaseButton variant="secondary" @click="$emit('export-csv')" :disabled="loading">
        <DownloadIcon />
        {{ t('transactions.exportCsv') }}
      </BaseButton>
      <BaseButton variant="secondary" @click="$emit('export-excel')" :disabled="loading">
        <FileIcon />
        {{ t('transactions.exportExcel') }}
      </BaseButton>
      <BaseButton variant="secondary" @click="$emit('scan-receipt')">
        <CameraIcon />
        {{ t('transactions.scanReceipt') }}
      </BaseButton>
      <BaseButton @click="$emit('create')">
        <PlusIcon />
        {{ t('transactions.addTransaction') }}
      </BaseButton>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'
import { BaseButton } from '@/components/ui'
import DownloadIcon from '@/components/icons/DownloadIcon.vue'
import FileIcon from '@/components/icons/FileIcon.vue'
import CameraIcon from '@/components/icons/CameraIcon.vue'
import PlusIcon from '@/components/icons/PlusIcon.vue'

const props = defineProps<{
  loading: boolean
}>()

const { t } = useI18n()
</script>

<style scoped>
@reference "tailwindcss";

.page-header {
  @apply flex items-start justify-between p-4 flex-wrap gap-3 border-b border-b-[var(--border-primary)] bg-[var(--bg-card)];
}

.page-header h1 {
  @apply text-xl font-semibold text-[var(--text-primary)];
}

.page-subtitle {
  @apply text-sm mt-1 text-[var(--text-muted)];
}

.header-actions {
  @apply flex gap-2 flex-wrap;
}

@media (max-width: 768px) {
  .page-header {
    @apply flex-col items-stretch p-3;
  }
  .header-actions {
    @apply justify-stretch flex-col;
  }
  .header-actions button {
    @apply w-full justify-center;
  }
}
</style>
