<template>
  <div class="analytics-page">
    <h1 class="page-title">{{ t('nav.analyticsCashflow') }}</h1>
    <p class="page-sub">{{ t('common.pagePlaceholder', { page: t('nav.analyticsCashflow') }) }}</p>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'

const { t } = useI18n()
</script>

<style scoped>
@reference "tailwindcss";

.analytics-page {
  @apply mx-auto p-4 flex flex-col w-full max-w-[480px];
}

.page-title {
  @apply text-xl font-semibold text-[var(--text-primary)];
}

.page-sub {
  @apply text-sm text-[var(--text-secondary)] mt-1;
}
</style>
