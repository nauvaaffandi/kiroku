<template>
  <div class="progress-ring" :style="ringStyle">
    <svg class="progress-ring-svg" viewBox="0 0 100 100">
      <circle
        class="progress-ring-track"
        cx="50" cy="50" r="45"
        fill="none" :stroke="trackColor" :stroke-width="strokeWidth"
      />
      <circle
        class="progress-ring-fill"
        cx="50" cy="50" r="45"
        fill="none" :stroke="color" :stroke-width="strokeWidth"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="strokeOffset"
        stroke-linecap="round"
        transform="rotate(-90 50 50)"
      />
    </svg>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  value?: number
  size?: number
  strokeWidth?: number
  color?: string
  trackColor?: string
}

const props = defineProps<Props>()

const value = computed(() => Math.min(Math.max(Number(props.value ?? 0), 0), 100))
const size = computed(() => props.size ?? 100)
const strokeWidth = computed(() => props.strokeWidth ?? 8)
const color = computed(() => props.color ?? 'var(--accent)')
const trackColor = computed(() => props.trackColor ?? 'var(--bg-tertiary)')

const radius = 45

const ringStyle = computed(() => ({
  width: size.value + 'px',
  height: size.value + 'px'
}))

const circumference = computed(() => 2 * Math.PI * radius)

const strokeOffset = computed(() => circumference.value * (1 - value.value / 100))
</script>

<style scoped>
@reference "tailwindcss";

.progress-ring {
  @apply relative w-full h-full;
}

.progress-ring-svg {
  @apply w-full h-full block;
}

.progress-ring-track {
  @apply transition-all duration-500 ease-out dark:transition-all dark:duration-500 dark:ease-out;
}

.progress-ring-fill {
  @apply transition-all duration-500 ease-out dark:transition-all dark:duration-500 dark:ease-out;
}
</style>
