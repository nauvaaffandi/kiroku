<template>
  <Tag class="lucide-icon" />
</template>

<script setup lang="ts">
import { Tag } from '@lucide/vue'
</script>

<style scoped>
@reference "tailwindcss";
.lucide-icon {
  @apply w-[20px] h-[20px] stroke-[1.75] stroke-current fill-none;
}
</style>
