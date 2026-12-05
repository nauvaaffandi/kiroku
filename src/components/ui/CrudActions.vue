<template>
  <div class="crud-actions">
    <button
      v-if="showEdit"
      type="button"
      class="crud-action"
      :aria-label="editLabel"
      @click="$emit('edit', record)"
    >
      <slot name="edit-icon">
        <Edit :size="16" stroke-width="1.75" />
      </slot>
    </button>
    <button
      v-if="showDelete"
      type="button"
      class="crud-action crud-action--delete"
      :aria-label="deleteLabel"
      @click="$emit('delete', (recordId ?? record.id) as string)"
    >
      <slot name="delete-icon">
        <Trash2 :size="16" stroke-width="1.75" />
      </slot>
    </button>
    <button
      v-if="showToggle"
      type="button"
      class="crud-action"
      :aria-label="isToggleActive ? toggleOffLabel : toggleOnLabel"
      @click="$emit('toggle', record)"
    >
      <slot name="toggle-icon" />
      {{ isToggleActive ? toggleOffLabel : toggleOnLabel }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { Edit, Trash2 } from '@lucide/vue'
import { withDefaults } from 'vue'

interface Props {
  record: any
  recordId?: string | number | null
  editLabel?: string
  deleteLabel?: string
  toggleOnLabel?: string
  toggleOffLabel?: string
  showEdit?: boolean
  showDelete?: boolean
  showToggle?: boolean
  isToggleActive?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showEdit: true,
  showDelete: true,
  showToggle: false,
  isToggleActive: false,
  editLabel: 'Edit',
  deleteLabel: 'Delete',
  toggleOnLabel: 'Pause',
  toggleOffLabel: 'Resume',
})

defineEmits<{
  edit: [record: any]
  delete: [id: string]
  toggle: [record: any]
}>()
</script>

<style scoped>
@reference "tailwindcss";

.crud-actions {
  @apply flex items-center gap-1;
}

.crud-action {
  @apply flex items-center justify-center p-2.5 rounded-md bg-transparent border-none cursor-pointer transition-colors duration-150 ease-in-out hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)] focus-visible:ring-[var(--accent)] text-[var(--text-muted)] min-w-[44px] min-h-[44px];
}

.crud-action--delete {
  @apply hover:bg-[var(--error-light)] hover:text-[var(--error)];
}

.crud-action--delete {
  @apply hover:bg-[var(--error-light)] hover:text-[var(--error)];
}
</style>
