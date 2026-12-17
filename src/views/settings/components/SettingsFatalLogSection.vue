<template>
  <SettingSection :title="title">
    <SettingItem :label="label" :description="desc">
      <input
        type="checkbox"
        v-model="fatalLogTelegramEnabled"
        id="fatal-log-telegram-toggle"
        :aria-label="label"
        class="fatal-log-telegram-toggle"
      />
    </SettingItem>
  </SettingSection>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useLogger } from '@/composables'

const logger = useLogger()

const store = useSettingsStore()

const title = 'Fatal Error Logging'
const label = 'Send fatal error logs to Telegram'
const desc = 'When a fatal error occurs, send the error details to your linked Telegram bot.'

const fatalLogTelegramEnabled = computed({
  get: () => store.isFatalLogTelegramEnabled,
  set: async (value: boolean) => {
    logger.info('[FatalLog] toggle changed', { value })
    await store.setSetting('fatal_log_telegram_enabled', value)
    logger.info('[FatalLog] setting saved', { key: 'fatal_log_telegram_enabled', value })
  }
})
</script>

<style scoped>
@reference "tailwindcss";

.fatal-log-telegram-toggle {
  @apply w-[44px] h-[44px] rounded-full accent-[var(--accent)];
}
</style>
