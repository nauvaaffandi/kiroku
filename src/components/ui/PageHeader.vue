<template>
  <header class="page-header">
    <button
      v-if="showBack"
      type="button"
      class="back-btn"
      @click="emit('back')"
      :aria-label="backLabel"
      :disabled="disabled"
    >
      <component :is="backIcon || ChevronLeft" class="back-icon" aria-hidden="true" />
    </button>
    <h1 class="page-title">{{ title }}</h1>
    <slot name="actions" />
  </header>
</template>

<script setup lang="ts">
import { ChevronLeft } from '@lucide/vue'
import { withDefaults } from 'vue'

interface Props {
  title: string
  backLabel?: string
  backIcon?: any
  showBack?: boolean
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  backLabel: 'Back',
  showBack: true,
  disabled: false,
})

const emit = defineEmits<{
  back: []
}>()
</script>

<style scoped>
@reference "tailwindcss";

.page-header {
  @apply flex items-center gap-3 px-4 py-4 bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.back-btn {
  @apply flex items-center justify-center rounded-lg bg-[var(--bg-hover)] text-[var(--text-primary)] shrink-0 disabled:opacity-50 disabled:cursor-not-allowed;
}

.back-icon {
  @apply w-5 h-5;
}

.page-title {
  @apply text-base font-semibold m-0 text-[var(--text-primary)] flex-1;
}
</style>
