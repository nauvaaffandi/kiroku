<template>
  <div class="empty-state">
    <template v-if="$slots.icon">
      <slot name="icon" class="empty-icon" />
    </template>
    <p class="empty-state-message">{{ message }}</p>
    <template v-if="$slots.action">
      <slot name="action" class="empty-state-action-slot" />
    </template>
    <button
      v-else
      type="button"
      class="empty-state-action"
      @click="$emit('action')"
    >
      {{ action }}
    </button>
  </div>
</template>

<script setup lang="ts">
interface Props {
  message: string
  action?: string
}

const props = defineProps<Props>()

defineEmits<{
  action: []
}>()
</script>

<style scoped>
@reference "tailwindcss";

.empty-state {
  @apply flex flex-col items-center gap-3 py-12 px-6 text-center;
}

.empty-state-message {
  @apply text-base text-[var(--text-secondary)];
}

.empty-state-action {
  @apply inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[10px] font-medium text-sm transition-colors duration-120 ease-out
    hover:bg-[var(--accent-hover)]
    focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[10px]
    focus-visible:ring-offset-[var(--bg-card)] focus-visible:ring-[var(--accent)]
    bg-[var(--accent)] text-[var(--text-inverse)];
  border: none;
  cursor: pointer;
  min-height: 44px;
  min-width: 44px;
}

.empty-icon {
  @apply mb-4 opacity-50 mx-auto;
}


</style>
