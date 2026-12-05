<template>
  <button
    type="button"
    class="color-swatch"
    :style="{ backgroundColor: color }"
    :class="{ active: colorActive }"
    @click="$emit('update:color', color)"
    :aria-pressed="colorActive"
    :aria-label="ariaLabel"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
interface Props {
  color: string
  colorActive: boolean
  disabled?: boolean
  ariaLabel?: string
}

defineProps<Props>()
defineEmits<{
  'update:color': [value: string]
}>()
</script>

<style scoped>
@reference "tailwindcss";

.color-swatch {
  @apply flex shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--border-focus)] focus-visible:outline-offset-[-2px] disabled:cursor-not-allowed disabled:opacity-50 w-full h-[3rem] rounded-sm border-[2px] border-transparent;
}

.color-swatch.active {
  @apply border-[var(--accent)];
}
</style>