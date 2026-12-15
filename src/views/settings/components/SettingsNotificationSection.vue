<template>
  <SettingSection :title="t('settings.notificationTitle')">
    <SettingItem :label="t('settings.walletReminder')" :description="t('settings.walletReminderDesc')">
      <input
        type="checkbox"
        v-model="walletReminderEnabled"
        id="wallet-reminder-toggle"
        :aria-label="t('settings.walletReminder')"
        class="wallet-reminder-toggle"
      />
    </SettingItem>
  </SettingSection>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'
import { useLogger } from '@/composables'
import { Preferences } from '@capacitor/preferences'

const logger = useLogger()

const KV_SETTING_ENABLED = 'wallet_reminder_enabled'

const store = useSettingsStore()
const { t } = useI18n()

const walletReminderEnabled = computed({
  get: () => store.isWalletReminderEnabled,
  set: async (value: boolean) => {
    logger.info('[WalletReminder] toggle changed', { value })
    store.setSetting('notify', { wallet_reminder: value })
    // Tulis ke CapacitorKV agar background runner bisa baca
    await Preferences.set({ key: KV_SETTING_ENABLED, value: String(value) })
    logger.info('[WalletReminder] KV updated', { key: KV_SETTING_ENABLED, value: String(value) })
  }
})
</script>

<style scoped>
@reference "tailwindcss";

.wallet-reminder-toggle {
  @apply w-[44px] h-[44px] rounded-full accent-[var(--accent)];
}
</style>
