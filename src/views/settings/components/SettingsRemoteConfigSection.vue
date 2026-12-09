<template>
  <SettingSection :title="t('settings.remoteConfig.title')">
    <SettingItem :label="t('settings.remoteConfig.refresh')">
      <BaseButton
        :disabled="loading"
        :loading="loading"
        @click="handleRefresh"
      >
        {{ loading ? t('settings.remoteConfig.fetching') : t('settings.remoteConfig.refreshNow') }}
      </BaseButton>
      <span class="config-status" v-if="statusText">{{ statusText }}</span>
      <span class="config-updated" v-if="lastFetched">
        {{ t('settings.remoteConfig.lastUpdated', { date: lastFetched.slice(0, 10) }) }}
      </span>
    </SettingItem>

    <SettingItem v-if="error" :label="t('settings.remoteConfig.error')">
      <span class="config-status error">{{ error }}</span>
      <BaseButton variant="ghost" :disabled="loading" @click="handleRefresh">
        {{ t('settings.remoteConfig.retry') }}
      </BaseButton>
    </SettingItem>

    <SettingItem v-if="!loading && !error && config" :label="t('settings.remoteConfig.status')">
      {{ t('settings.remoteConfig.upToDate') }}
    </SettingItem>
  </SettingSection>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from '@/locales'
import { BaseButton } from '@/components/ui'
import { SettingItem, SettingSection } from '@/views/settings/components'
import { useRemoteConfig } from '@/composables/useRemoteConfig'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()
const { t } = useI18n()

const { config, loading, error, lastFetched, load, refresh } = useRemoteConfig()

const statusText = computed(() => {
  if (loading.value) return t('settings.remoteConfig.fetching')
  if (error.value) return t('settings.remoteConfig.fetchFailed')
  return null
})

const handleRefresh = async () => {
  logger.info('[SettingsRemoteConfig] manual refresh')
  await refresh()
}

onMounted(async () => {
  // Baca cache saat dibuka; fetch hanya jika data bukan hari ini.
  await load()
})
</script>

<style scoped>
@reference "tailwindcss";

.config-status {
  @apply text-[12px] font-medium leading-5 text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.config-status.error {
  @apply text-[var(--text-danger)] dark:text-[var(--text-danger)];
}

.config-updated {
  @apply text-[12px] text-[var(--text-muted)] dark:text-[var(--text-muted)];
}
</style>
