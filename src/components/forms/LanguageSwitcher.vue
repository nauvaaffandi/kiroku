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
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.language-label {
  font-size: 0.875rem;
  font-weight: 500;
  @apply text-[var(--text-secondary)];
}

.language-select {
  @apply focus-visible:outline-none focus-visible:border-[var(--accent)] focus-visible:ring-[var(--accent-light)] border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)];
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.875rem;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
</style>