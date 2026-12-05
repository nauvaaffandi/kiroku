<template>
  <div class="label-card">
    <div class="label-info">
      <span class="color-dot" :style="{ backgroundColor: label.color }"></span>
      <span class="label-icon" v-if="label.icon">{{ label.icon }}</span>
      <div class="label-details">
        <span class="label-name">{{ label.name }}</span>
        <span class="label-desc" v-if="label.description">{{ label.description }}</span>
      </div>
    </div>
    <CrudActions
      :record="label"
      :record-id="label.id"
      @edit="$emit('edit', $event)"
      @delete="$emit('delete', $event)"
    >
      <template #edit-icon>
        <Edit2Icon />
      </template>
      <template #delete-icon>
        <Trash2Icon />
      </template>
    </CrudActions>
  </div>
</template>

<script setup lang="ts">
import { CrudActions } from '@/components/ui'
import Edit2Icon from '@/components/icons/Edit2Icon.vue'
import Trash2Icon from '@/components/icons/Trash2Icon.vue'
import type { Label } from '@/types'

defineProps<{
  label: Label
}>()

defineEmits<{
  edit: [label: Label]
  delete: [id: string]
}>()
</script>

<style scoped>
@reference "tailwindcss";

.label-card {
  @apply flex items-center justify-between p-4 rounded-lg border mb-3 transition-colors hover:bg-[var(--bg-hover)] bg-[var(--bg-card)] border-[var(--border-primary)];
}

.label-info {
  @apply flex items-center gap-3;
}

.color-dot {
  @apply w-4 h-4 rounded-full shrink-0;
}

.label-icon {
  @apply text-lg;
}

.label-details {
  @apply flex flex-col;
}

.label-name {
  @apply font-medium text-[var(--text-primary)];
}

.label-desc {
  @apply text-xs text-[var(--text-muted)];
}
</style>
