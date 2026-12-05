<template>
  <div class="currency-row" :class="{ 'currency-row--picked': picked }">
    <div class="symbol-wrap">
      <div class="symbol-avatar">{{ symbol }}</div>
    </div>

    <div class="currency-info">
      <div class="currency-code">{{ code }}</div>
      <div class="currency-name">{{ name }}</div>
    </div>

    <button
      class="toggle"
      :class="{ 'toggle--on': picked }"
      @click="onToggle"
      :aria-checked="picked"
      :aria-label="picked ? t('currencies.unpick', { code }) : t('currencies.pick', { code })"
    >
      <span class="toggle-thumb"></span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'

interface Props {
  code: string
  name: string
  symbol: string
  picked: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  toggle: [code: string]
}>()

const { t } = useI18n()

const onToggle = () => {
  emit('toggle', props.code)
}
</script>

<style scoped>
@reference "tailwindcss";

.currency-row {
  @apply flex items-center justify-between gap-3 px-4 py-3.5 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-card)] transition-colors hover:bg-[var(--bg-hover)] dark:hover:bg-[var(--bg-hover)];
}

.currency-row--picked {
  @apply bg-[var(--accent-light)] dark:bg-[var(--accent-light)] border-[var(--accent)];
}

.symbol-wrap {
  @apply flex-shrink-0;
}

.symbol-avatar {
  @apply flex items-center justify-center w-9 h-9 rounded-full text-[var(--text-inverse)] bg-[var(--accent)] font-semibold text-sm;
}

.currency-info {
  @apply flex-1 min-w-0;
}

.currency-code {
  @apply text-sm font-semibold text-[var(--text-primary)] leading-tight;
}

.currency-name {
  @apply text-xs text-[var(--text-muted)] leading-tight;
}

.toggle {
  @apply relative flex-shrink-0 w-11 h-6 rounded-full border-0 bg-[var(--bg-hover)] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-60 disabled:cursor-not-allowed;
}

.toggle--on {
  @apply bg-emerald-500 dark:bg-emerald-500;
}

.toggle-thumb {
  @apply block w-4 h-4 rounded-full bg-[var(--bg-card)] shadow-sm transition-transform duration-200 ease-out;
}

.toggle--on .toggle-thumb {
  @apply translate-x-5;
}
</style>
