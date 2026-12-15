<template>
  <div class="settings-page">
    <header class="page-header"><h1>{{ t('settings.title') }}</h1></header>

    <SettingsThemeSection
      :theme="theme" :theme-options="themeOptions" @theme-change="onThemeChange" />

    <SettingsCurrencyLanguageSection
      :settings="settings" :base-currency="settings.base_currency" :currency-options="currencyOptions" :date-format-options="dateFormatOptions"
      :number-format-options="numberFormatOptions" :week-start-options="weekStartOptions" :week-start-str="weekStartStr"
      :new-currency-code="newCurrencyCode" @update:new-currency-code="newCurrencyCode = $event" @add-currency="handleAddCurrency"
      @date-format-change="(v: any) => (settingsStore.settings.date_format = v)"
      @number-format-change="(v: any) => (settingsStore.settings.number_format = v)"
      @week-start-change="(v: any) => settingsStore.setSetting('week_start', parseInt(v, 10) as WeekStart)"
      @base-currency-change="(v: any) => (settingsStore.settings.base_currency = v)" />

    <SettingsDataSection @download-backup="createBackup" @clear-data="confirmClearData" />

    <SettingsOCRAISection />

    <SettingsNotificationSection />

    <SettingsRemoteConfigSection />

    <SettingsUpdateSection />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'
import { useUIStore } from '@/stores/ui'
import { useSettingsData } from '@/composables/useSettingsData'
import { currencyRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import type { Theme, WeekStart } from '@/types'
import SettingsThemeSection from '@/views/settings/components/SettingsThemeSection.vue'
import SettingsCurrencyLanguageSection from '@/views/settings/components/SettingsCurrencyLanguageSection.vue'
import SettingsDataSection from '@/views/settings/components/SettingsDataSection.vue'
import SettingsOCRAISection from '@/views/settings/components/SettingsOCRAISection.vue'
import SettingsNotificationSection from '@/views/settings/components/SettingsNotificationSection.vue'
import SettingsRemoteConfigSection from '@/views/settings/components/SettingsRemoteConfigSection.vue'
import SettingsUpdateSection from '@/views/settings/components/SettingsUpdateSection.vue'

const settingsStore = useSettingsStore()
const uiStore = useUIStore()
const { t } = useI18n()

const theme = computed<Theme>({
  get: () => settingsStore.theme,
  set: (val: Theme) => settingsStore.setSetting('theme', val)
})

const settings = settingsStore.settings

const weekStartStr = computed<string>({
  get: () => String(settings.week_start ?? 1),
  set: (val: string) => settingsStore.setSetting('week_start', parseInt(val, 10) as WeekStart)
})

const newCurrencyCode = ref('')

const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
const currencies = ref<string[]>([])

const fetchCurrencies = async () => {
  currencies.value = (await currencyRepo.findPicked()).map((c) => c.code)
}

const addCurrency = async (code: string): Promise<boolean> => {
  try {
    await currencyRepo.pick(code)
    await fetchCurrencies()
    return true
  } catch (e) {
    console.error('[SettingsView] addCurrency error', { code, error: e })
    return false
  }
}

const currencyOptions = computed(() => currencies.value.map(c => ({ value: c, label: c })))

const themeOptions = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
]

const dateFormatOptions = [
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
  { value: 'YYYY年M月D日', label: 'YYYY年M月D日 (Japanese)' }
]

const numberFormatOptions = [
  { value: 'ja-JP', label: 'Japanese (1,234,567)' },
  { value: 'en-US', label: 'US English (1,234,567)' },
  { value: 'en-GB', label: 'UK English (1,234,567)' },
  { value: 'de-DE', label: 'German (1.234.567)' }
]

const weekStartOptions = [
  { value: '0', label: 'Sunday' },
  { value: '1', label: 'Monday' },
  { value: '6', label: 'Saturday' }
]

const handleAddCurrency = async () => {
  const code = newCurrencyCode.value.trim().toUpperCase()
  if (!code) return
  const success = await addCurrency(code)
  if (success) {
    uiStore.success(t('settings.currencyAdded', { code }))
    newCurrencyCode.value = ''
  } else {
    uiStore.error(t('settings.addCurrencyFailed'))
  }
}

const onThemeChange = async (value: string) => settingsStore.setSetting('theme', value as Theme)

const { createBackup, confirmClearData } = useSettingsData()

onMounted(async () => {
  settingsStore.fetchSettings()
  await fetchCurrencies()
})
</script>

<style scoped>
@reference "tailwindcss";
.page-header { @apply mb-8; }
.page-header h1 { @apply text-2xl font-semibold m-0 text-[var(--text-primary)]; }
</style>