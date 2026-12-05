<template>
  <img
    class="app-icon"
    src="/icon.png"
    alt="Kiroku logo"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
// AppIcon - Kiroku (記録) brand logo
// Uses raster logo from public/legacy_512.png
</script>

<style scoped>
@reference "tailwindcss";

.app-icon {
  @apply inline-block h-full w-full shrink-0 w-[1em] h-[1em];
}

/* Size variants via class */
.app-icon--sm {
  @apply w-[1rem] h-[1rem];
}

.app-icon--md {
  @apply w-6 h-6;
}

.app-icon--lg {
  @apply w-8 h-8;
}

.app-icon--xl {
  @apply w-12 h-12;
}
</style>