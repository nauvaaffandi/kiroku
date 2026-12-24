<template>
  <div class="scheduled-list">
    <EmptyState
      v-if="!scheduled || scheduled.length === 0"
      :message="t('scheduled.noScheduledTransactions')"
      :action="t('scheduled.addScheduledTransaction')"
      @action="$emit('create')"
    >
      <template #icon>
        <CalendarIcon />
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
import CalendarIcon from '@/components/icons/CalendarIcon.vue'
import ScheduledCard from './ScheduledCard.vue'
import type { ScheduledPayment } from '@/types'

withDefaults(
  defineProps<{
    scheduled?: ScheduledPayment[] | null
  }>(),
  {
    scheduled: () => []
  }
)

const { t } = useI18n()

defineEmits<{
  edit: [scheduled: ScheduledPayment]
  toggle: [scheduled: ScheduledPayment]
  delete: [id: string]
  create: []
}>()
</script>

<style scoped>
@reference "tailwindcss";

.scheduled-grid {
  @apply grid gap-4 grid-cols-[repeat(auto-fill,minmax(350px,1fr))];
}
</style>