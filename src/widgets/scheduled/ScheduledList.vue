<template>
  <div class="scheduled-list">
    <EmptyState
      v-if="!scheduled || scheduled.length === 0"
      :message="t('scheduled.noScheduledTransactions')"
      :action="t('scheduled.addScheduledTransaction')"
      @action="$emit('create')"
    >
      <template #icon>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
      </template>
    </EmptyState>

    <div v-else class="scheduled-grid">
      <ScheduledCard
        v-for="s in scheduled"
        :key="s.id"
        :scheduled="s"
        @edit="$emit('edit', $event)"
        @toggle="$emit('toggle', $event)"
        @delete="$emit('delete', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'
import { EmptyState } from '@/components/ui'
import ScheduledCard from './ScheduledCard.vue'
import type { ScheduledTransaction } from '@/types'

withDefaults(
  defineProps<{
    scheduled?: ScheduledTransaction[] | null
  }>(),
  {
    scheduled: () => []
  }
)

const { t } = useI18n()

defineEmits<{
  edit: [scheduled: ScheduledTransaction]
  toggle: [scheduled: ScheduledTransaction]
  delete: [id: string]
  create: []
}>()
</script>

<style scoped>
@reference "tailwindcss";

.scheduled-grid {
  @apply grid gap-4;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
}
</style>