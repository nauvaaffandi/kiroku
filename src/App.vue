<template>
  <VueLenis root :options="lenisOptions" />
  <AppShell />
   <ErudaWidget />
</template>

<script setup lang="ts">
import { VueLenis } from 'lenis/vue'

import AppShell from '@/components/layout/AppShell.vue'
import { ErudaWidget } from '@/widgets/devtools'

const lenisOptions = {
  autoRaf: true,
  anchors: true,
  lerp: 0.1,
  smoothWheel: true
}
</script>
