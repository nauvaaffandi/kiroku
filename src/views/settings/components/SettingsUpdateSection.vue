<template>
  <SettingSection :title="t('settings.updateTitle')">
    <SettingItem :label="t('settings.updateCheck')">
      <BaseButton
        :disabled="checking || !isEnabled"
        :loading="checking"
        @click="handleCheck"
      >
        {{ checking ? t('settings.updateChecking') : t('settings.updateCheckNow') }}
      </BaseButton>
      <span class="update-status" v-if="statusText">{{ statusText }}</span>
    </SettingItem>

    <SettingItem v-if="available && !dismissed" :label="t('settings.updateAvailable')">
      <BaseButton variant="primary" :disabled="updating" :loading="updating" @click="handleApply">
        {{ t('settings.updateApply') }}
      </BaseButton>
      <BaseButton variant="ghost" :disabled="updating" @click="handleDismiss">
        {{ t('settings.updateDismiss') }}
      </BaseButton>
    </SettingItem>

    <SettingItem v-if="error" :label="t('settings.updateError')">
      <span class="update-status error">{{ error }}</span>
      <BaseButton variant="ghost" :disabled="updating" @click="handleCheck">
        {{ t('settings.updateRetry') }}
      </BaseButton>
    </SettingItem>

    <SettingItem v-if="isEnabled && !checking && !error && !available && hasChecked" :label="t('settings.updateStatus')">
      {{ t('settings.updateUpToDate') }}
    </SettingItem>
  </SettingSection>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from '@/locales'
import { BaseButton } from '@/components/ui'
import { SettingItem, SettingSection } from '@/views/settings/components'
import { useLiveUpdate } from '@/composables/useLiveUpdate'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()
const { t } = useI18n()

const {
  isEnabled,
  checking,
  updating,
  available,
  error,
  checkForUpdates,
  applyUpdate,
} = useLiveUpdate()

const dismissed = ref(false)
const hasChecked = ref(false)

const statusText = computed(() => {
  if (checking.value) return t('settings.updateChecking')
  if (error.value) return t('settings.updateFailed')
  if (available.value) return t('settings.updateNewVersion')
  return null
})

const handleCheck = async () => {
  logger.info('[SettingsUpdate] check for updates')
  dismissed.value = false
  await checkForUpdates(true)
  hasChecked.value = true
}

const handleApply = async () => {
  if (!available.value) return
  logger.info('[SettingsUpdate] apply update', { bundleId: available.value.bundleId })
  await applyUpdate(true)
  dismissed.value = true
}

const handleDismiss = () => {
  dismissed.value = true
}
</script>

<style scoped>
@reference "tailwindcss";

.update-status {
  @apply text-[12px] font-medium leading-5;
}

.update-status.up-to-date {
  @apply text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.update-status.error {
  @apply text-[var(--text-danger)] dark:text-[var(--text-danger)];
}
</style>
