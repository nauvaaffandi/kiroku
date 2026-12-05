<template>
  <div class="language-switcher">
    <label class="language-label">{{ t('settings.language') }}</label>
    <select
      v-model="localeStore.currentLocale"
      @change="changeLocale"
      class="language-select"
      :aria-label="t('settings.language')"
    >
      <option v-for="l in localeStore.availableLocales" :key="l.code" :value="l.code">
        {{ l.name }}
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
import { useI18nStore } from '@/locales'

const localeStore = useI18nStore()
const { t } = localeStore

function changeLocale() {
  localeStore.setLocale(localeStore.currentLocale)
}
</script>

<style scoped>
@reference "tailwindcss";
.language-switcher {
  @apply flex flex-col gap-1.5;
}

.language-label {
  @apply text-sm font-medium text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}

.language-select {
  @apply focus-visible:outline-none focus-visible:border-[var(--accent)] focus-visible:ring-[var(--accent-light)] border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)] px-3 py-2 rounded-sm text-sm transition-colors transition-shadow duration-200 dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:text-[var(--text-primary)];
}
</style>