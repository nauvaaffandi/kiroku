<template>
  <div class="label-picker" role="listbox" aria-multiselectable="true" :aria-label="t('transactions.labelLabels')">
    <div v-if="options.length === 0" class="empty">
      <p>{{ t('labels.empty') }}</p>
      <button class="add-label-btn" @click="$emit('add-label')" type="button">
        {{ t('labels.addLabel') }}
      </button>
    </div>
    <div v-else class="chip-grid">
      <button
        v-for="option in options"
        :key="option.id"
        class="label-chip"
        :class="{ 'label-chip-selected': isSelected(option.name) }"
        role="option"
        :aria-selected="isSelected(option.name)"
        @click.prevent="toggle(option.name)"
        type="button"
        :title="option.name"
      >
        <span class="color-dot" :style="{ backgroundColor: option.color }" aria-hidden="true"></span>
        <span class="chip-name">{{ option.name }}</span>
        <Check v-if="isSelected(option.name)" class="check" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Check } from '@lucide/vue'
import { useI18n } from '@/locales'
import type { Label } from '@/types'

const props = defineProps<{
  modelValue: string[]
  options: Label[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
  'add-label': []
}>()

const { t } = useI18n()

const selected = computed(() => props.modelValue)

const isSelected = (name: string): boolean => selected.value.includes(name)

const toggle = (name: string) => {
  if (isSelected(name)) {
    emit('update:modelValue', selected.value.filter((n) => n !== name))
  } else {
    emit('update:modelValue', [...selected.value, name])
  }
}
</script>

<style scoped>
@reference "tailwindcss";

.label-picker {
  @apply flex flex-col gap-2 bg-[var(--bg-card)] dark:bg-[var(--bg-card)];
}

.empty {
  @apply text-center py-4 text-sm text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.add-label-btn {
  @apply inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-[var(--border-primary)] text-[var(--text-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] transition-colors duration-150 min-h-[44px] dark:border-[var(--border-primary)] dark:text-[var(--text-primary)] dark:bg-[var(--bg-card)] dark:hover:bg-[var(--bg-hover)];
}

.chip-grid {
  @apply flex flex-wrap gap-2;
}

.label-chip {
  @apply flex items-center gap-2 px-3 py-2 min-h-[2.75rem] rounded-[var(--radius-sm)] border border-[var(--border-primary)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] whitespace-normal leading-tight dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)];
}

.label-chip-selected {
  @apply bg-[var(--accent-light)] border-[var(--accent)] font-semibold hover:bg-[var(--accent-light)] dark:bg-[var(--accent-light)] dark:border-[var(--accent)] dark:hover:bg-[var(--accent-light)];
}

.color-dot {
  @apply w-3 h-3 rounded-full shrink-0;
}

.check {
  @apply w-4 h-4 shrink-0 text-[var(--text-primary)] dark:text-[var(--text-primary)];
}
</style>
