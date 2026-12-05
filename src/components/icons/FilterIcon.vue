<template>
  <Filter :class="classes" />
</template>

<script setup lang="ts">
import { Filter } from '@lucide/vue'
import { computed } from 'vue'

const props = defineProps<{
  color?: string
  size?: number | string
  stroke?: number | string
}>()

const classes = computed(() => ({
  'lucide-icon': true,
  'text-[var(--text-primary)]': !props.color,
  'text-current': !!props.color,
}))
</script>

<style scoped>
@reference "tailwindcss";

.lucide-icon {
  @apply inline-block h-[1.25em] w-[1.25em] shrink-0 align-middle text-current;
}
</style>
