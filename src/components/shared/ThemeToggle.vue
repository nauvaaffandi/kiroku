<template>
  <div
    @click="toggleTheme"
    class="theme-toggle"
    role="button"
    tabindex="0"
    aria-label="Toggle theme"
  >
    <div
      class="theme-switch"
      :class="isDark ? 'bg-[var(--border-primary)]' : 'bg-[#22d3ee]'"
    >
      <div
        class="theme-switch-thumb"
        :class="{ active: isDark }"
      >
        <SunIcon v-if="!isDark" class="thumb-icon icon-sun" :size="14" stroke="2" />
        <MoonIcon v-else class="thumb-icon icon-moon" :size="14" stroke="2" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useLogger } from '@/composables'
import SunIcon from '@/components/icons/SunIcon.vue'
import MoonIcon from '@/components/icons/MoonIcon.vue'

const logger = useLogger()

const settingsStore = useSettingsStore()

const isDark = computed(() => {
  const theme = settingsStore.theme
  if (theme === 'dark') return true
  if (theme === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
})

const toggleTheme = () => {
  const newTheme = isDark.value ? 'light' : 'dark'
  logger.info('[ThemeToggle] toggling theme', { from: settingsStore.theme, to: newTheme })
  settingsStore.updateSettings({ theme: newTheme })
}
</script>

<style scoped>
@reference "tailwindcss";

.theme-toggle {
  @apply flex items-center justify-between gap-3 py-2 cursor-pointer w-fit select-none rounded-lg hover:bg-[var(--bg-hover)] bg-[var(--bg-card)] text-[var(--text-primary)];
}

.theme-switch {
  @apply relative inline-flex items-center h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ease-in-out p-[1.5px];
}

.theme-switch-thumb {
  @apply absolute left-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200 z-[2];
  @apply flex items-center justify-center;
}

.theme-switch-thumb.active {
  @apply translate-x-5;
}

.thumb-icon {
  @apply shrink-0 relative z-[3];
}

.icon-sun {
  @apply text-[#f59e0b];
}

.icon-moon {
  @apply text-[#2563eb];
}
</style>
