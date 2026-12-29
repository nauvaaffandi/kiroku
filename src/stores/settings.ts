import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import JSZip from 'jszip'
import {
  accountRepository,
  categoryRepository,
  labelRepository,
  notificationRepository,
  transactionRepository,
  templateRepository,
  scheduledRepository,
  budgetRepository,
  goalRepository,
  settingRepository,
  spendingDecisionRepository,
} from '@/repository'
import { useSecureStorage, SECURE_KEYS } from '@/composables/useSecureStorage'
import type { Settings, Theme, Language, DateFormat, NumberFormat, WeekStart, NotifySettings } from '@/types'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

const BACKUP_REPOS: Record<string, { findAll: () => Promise<unknown[]> }> = {
  account: accountRepository,
  category: categoryRepository,
  label: labelRepository,
  notification: notificationRepository,
  transaction: transactionRepository,
  template: templateRepository,
  scheduled: scheduledRepository,
  budget: budgetRepository,
  goal: goalRepository,
  setting: settingRepository,
  spending_decision: spendingDecisionRepository,
}

const SETTINGS_ID = 'settings'

const defaultSettings: Settings = {
  theme: 'system',
  language: 'ja',
  base_currency: 'USD',
  date_format: 'YYYY-MM-DD',
  number_format: 'ja-JP',
  week_start: 1,
  totp_enabled: false,
  hide_amounts: false,
  fatal_log_telegram_enabled: false,
  ocr_enabled: false,
  ocr_api_key: '',
  ocr_provider_url: 'https://api.ocr.space',
  ai_provider_enabled: false,
  ai_provider_url: '',
  ai_model: '',
  ai_api_key: '',
  appVersion: '',
  assetsVersion: '',
  notify: {
    wallet_reminder: false,
  },
}

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<Settings>({ ...defaultSettings })
  const loading = ref(false)
  const secure = useSecureStorage()

  const theme = computed<Theme>(() => settings.value.theme || 'system')
  const language = computed<Language>(() => settings.value.language || 'ja')
  const baseCurrency = computed(() => settings.value.base_currency || 'USD')
  const dateFormat = computed<DateFormat>(() => settings.value.date_format || 'YYYY-MM-DD')
  const numberFormat = computed<NumberFormat>(() => settings.value.number_format || 'ja-JP')
  const weekStart = computed<WeekStart>(() => {
    const val = parseInt(String(settings.value.week_start || '1'), 10)
    return (val as WeekStart)
  })
  const isTotpEnabled = computed(() => settings.value.totp_enabled === true)
  const isHideAmounts = computed(() => settings.value.hide_amounts === true)
  const isFatalLogTelegramEnabled = computed(() => settings.value.fatal_log_telegram_enabled === true)
  const isOcrEnabled = computed(() => settings.value.ocr_enabled === true)
  const isAiProviderEnabled = computed(() => settings.value.ai_provider_enabled === true)
  const isWalletReminderEnabled = computed(() => {
    const notify = settings.value.notify as NotifySettings | undefined
    return notify?.wallet_reminder === true
  })
  const appVersion = computed(() => settings.value.appVersion || '')
  const assetsVersion = computed(() => settings.value.assetsVersion || '')

  const fetchSettings = async () => {
    logger.info('[Settings] fetchSettings')
    loading.value = true
    try {
      const stored = await settingRepository.findById(SETTINGS_ID)
      logger.info('[Settings] settings loaded', stored ? 'found' : 'empty')
      if (stored) {
        const { migrated, redactedKeys } = await secure.migratePlaintextKeys(stored as Settings)
        if (migrated) {
          const payload = { ...stored }
          for (const key of redactedKeys) {
            payload[key as keyof Settings] = ''
          }
          await settingRepository.update(SETTINGS_ID, payload as Settings)
          logger.info('[Settings] redacted plaintext API keys from local JSON payload')
        }
        settings.value = { ...defaultSettings, ...stored } as Settings
      } else {
        settings.value = { ...defaultSettings }
      }
      const secureOcr = await secure.getSecure('ocr_api_key')
      const secureAi = await secure.getSecure('ai_api_key')
      if (secureOcr) settings.value.ocr_api_key = secureOcr
      if (secureAi) settings.value.ai_api_key = secureAi
      applyTheme(settings.value.theme || 'system')
    } catch (e) {
      logger.error('Failed to load settings:', e)
    } finally {
      loading.value = false
    }
  }

  const updateSettings = async (newSettings: Partial<Settings>) => {
    logger.info('[Settings] updateSettings')
    try {
      const next = { ...settings.value, ...newSettings } as Settings
      const payload = { ...next }
      for (const key of SECURE_KEYS) {
        if (key in newSettings) {
          const value = next[key] as string
          if (!value) continue
          const ok = await secure.setSecure(key as string, value)
          if (ok) {
            payload[key] = ''
          } else {
            logger.warn('[Settings] setSecure failed')
            payload[key] = value
          }
        }
      }
      settings.value = next
      const existing = await settingRepository.findById(SETTINGS_ID)
      if (!existing) {
        await settingRepository.create({ id: SETTINGS_ID, ...payload } as Settings)
      } else {
        await settingRepository.update(SETTINGS_ID, payload as Settings)
      }
      logger.info('[Settings] settings updated')
      if (newSettings.theme) applyTheme(newSettings.theme)
      return true
    } catch (e) {
      logger.error('Failed to save settings:', e)
      return false
    }
  }

  const getSetting = <K extends keyof Settings>(key: K): Settings[K] => settings.value[key]
  const setSetting = async <K extends keyof Settings>(key: K, value: Settings[K]) => {
    await updateSettings({ [key]: value } as Partial<Settings>)
  }

  const setAppVersion = async (version: string) => {
    await updateSettings({ appVersion: version })
  }

  const setAssetsVersion = async (version: string) => {
    await updateSettings({ assetsVersion: version })
  }

  const createBackup = async (): Promise<Blob> => {
    logger.info('[Backup] Starting backup creation')
    const zip = new JSZip()
    const payload: Record<string, unknown[]> = {}

    for (const [nature, repo] of Object.entries(BACKUP_REPOS)) {
      logger.debug(`[Backup] Fetching data for nature: ${nature}`)
      const items = await repo.findAll()
      logger.debug(`[Backup] Retrieved ${items.length} records for nature: ${nature}`)
      payload[nature] = items
      zip.file(`${nature}.json`, JSON.stringify(items, null, 2))
    }

    const manifest = {
      version: '1.0',
      exported_at: new Date().toISOString(),
      counts: Object.fromEntries(Object.entries(payload).map(([k, v]) => [k, v.length]))
    }
    logger.debug('[Backup] Manifest generated:', manifest)
    zip.file('manifest.json', JSON.stringify(manifest, null, 2))

    const blob = await zip.generateAsync({ type: 'blob' })
    logger.info(`[Backup] ZIP created successfully, size: ${blob.size} bytes`)
    return blob
  }

  const clearAllData = async () => {
    throw new Error('Clear all data is not available offline yet')
  }

  const applyTheme = (themeValue: string) => {
    const root = document.documentElement
    if (themeValue === 'system') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', themeValue)
    }
  }

  return {
    settings,
    loading,
    theme,
    language,
    baseCurrency,
    dateFormat,
    numberFormat,
    weekStart,
    isTotpEnabled,
    isHideAmounts,
    isFatalLogTelegramEnabled,
    isOcrEnabled,
    isAiProviderEnabled,
    isWalletReminderEnabled,
    appVersion,
    assetsVersion,
    fetchSettings,
    updateSettings,
    getSetting,
    setSetting,
    setAppVersion,
    setAssetsVersion,
    createBackup,
    clearAllData
  }
})
