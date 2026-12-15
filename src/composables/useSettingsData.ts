import { useSettingsStore } from '@/stores/settings'
import { useUIStore } from '@/stores/ui'
import { useI18n } from '@/locales'
import { filesystem } from '@/repository/core/filesystem'
import type { EntityKind } from '@/repository/types'
import { cacheRegistry } from '@/repository/core/cache'
import { useDialog } from '@/composables/useDialog'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

const ENTITY_KINDS: EntityKind[] = [
  'account',
  'category',
  'currency',
  'label',
  'notification',
  'transaction',
  'template',
  'scheduled',
  'budget',
  'goal',
  'setting'
]

export function useSettingsData() {
  const settingsStore = useSettingsStore()
  const uiStore = useUIStore()
  const { t } = useI18n()

  const createBackup = async () => {
    try {
      logger.info('[SettingsData] Initiating backup download')
      const blob = await settingsStore.createBackup()
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
      const filename = `kiroku-backup-${timestamp}.zip`

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      try {
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
      } finally {
        URL.revokeObjectURL(url)
      }

      logger.info(`[SettingsData] Backup downloaded as ${filename}`)
      uiStore.success(t('settings.backupDownloaded'))
    } catch (e) {
      logger.error('[SettingsData] Failed to create backup:', e)
      uiStore.error(t('settings.backupFailed'))
    }
  }

  const confirmClearData = async () => {
    const { confirm, prompt } = useDialog()

    const confirmed = await confirm({
      title: t('settings.clearDataConfirmTitle'),
      message: t('settings.clearDataConfirmMessage'),
      okButtonTitle: t('settings.clearAllData'),
      cancelButtonTitle: t('common.cancel')
    })
    logger.debug('[SettingsData] clear confirm', { confirmed: confirmed?.value })
    if (!confirmed?.value) return

    const result = await prompt({
      title: t('settings.clearDataConfirmTitle'),
      message: t('settings.clearDataPromptMessage'),
      inputPlaceholder: t('settings.clearDataPromptPlaceholder'),
      okButtonTitle: t('settings.clearAllData'),
      cancelButtonTitle: t('common.cancel')
    })
    logger.debug('[SettingsData] clear prompt typed', {
      typed: result?.value,
      cancelled: result?.cancelled
    })
    if (result?.cancelled || result?.value?.trim() !== 'DELETE') return

    try {
      for (const kind of ENTITY_KINDS) {
        const dir = `data/${kind}`
        logger.info('[SettingsData] clearing entity dir', { dir })
        try {
          const entries = await filesystem.readDir(dir)
          for (const entry of entries) {
            if (entry.type === 'file') {
              await filesystem.deleteFile(entry.path)
              logger.debug('[SettingsData] deleted file', { path: entry.path })
            }
          }
        } catch (err) {
          logger.warn('[SettingsData] dir not found or empty, skip', { dir, error: err })
        }
      }

      // Clear in-memory cache
      for (const kind of ENTITY_KINDS) {
        cacheRegistry.clear(kind)
        logger.info('[SettingsData] cache cleared', { kind })
      }

      uiStore.success(t('settings.dataCleared'))
      window.location.reload()
    } catch (e) {
      logger.error('[SettingsData] Failed to clear data:', e)
      uiStore.error(t('settings.clearDataFailed'))
    }
  }

  return { createBackup, confirmClearData }
}
