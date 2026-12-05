<template>
  <div class="sidebar-footer" />
</template>

<script setup lang="ts">
</script>

<style scoped>
@reference "tailwindcss";

.sidebar-footer {
  @apply px-6 py-4 border-t border-[var(--border-primary)];
}

.footer-link {
  @apply flex items-center gap-3 px-4 py-3 rounded-sm no-underline transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] text-[var(--text-secondary)];
}

.footer-link svg {
  @apply shrink-0;
}
</style>
