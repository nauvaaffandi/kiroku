<template>
  <FloatingBubble
    v-if="isDev"
    :x="bubbleX"
    :y="bubbleY"
    class="refresh-bubble"
    @click="refreshPage"
  >
    <RefreshCcw :size="16" stroke="2" class="refresh-icon" />
  </FloatingBubble>
</template>

<script setup lang="ts">
import { RefreshCcw } from '@lucide/vue'
import FloatingBubble from '@/components/shared/FloatingBubble.vue'
import { onMounted, ref } from 'vue'

const isDev = import.meta.env.VITE_DEV === 'true'

const BUBBLE_SIZE = 40
const MARGIN = 50

const bubbleX = ref(0)
const bubbleY = ref(0)

onMounted(() => {
  bubbleX.value = window.innerWidth - BUBBLE_SIZE - MARGIN
  bubbleY.value = window.innerHeight - BUBBLE_SIZE - MARGIN
})

function refreshPage() {
  window.location.reload()
}
</script>

<style scoped>
@reference "tailwindcss";

.refresh-bubble {
  @apply w-10 h-10;
}

.refresh-icon {
  @apply text-[var(--accent)];
}
</style>
