<template>
  <button
    type="button"
    class="color-swatch"
    :style="{ backgroundColor: color }"
    :class="{ active: colorActive }"
    @click="$emit('update:color', color)"
    :aria-pressed="colorActive"
    :aria-label="t('colorPicker.select', { color })"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'

interface Props {
  color: string
  colorActive: boolean
  disabled?: boolean
}

defineProps<Props>()
defineEmits<{
  'update:color': [value: string]
}>()

const { t } = useI18n()
</script>

<style scoped>
@reference "tailwindcss";

.color-swatch {
  @apply flex shrink-0 cursor-pointer
    focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]
    focus-visible:outline-offset-[-2px]
    disabled:cursor-not-allowed disabled:opacity-50;
  width: 100%;
  height: 3rem;
  border-radius: var(--radius-sm);
  border: 2px solid transparent;
}

.color-swatch.active {
  @apply border-[var(--accent)];
}
</style>