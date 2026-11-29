import { useSettingsStore } from '@/stores/settings'
import { useUIStore } from '@/stores/ui'
import { useI18n } from '@/locales'
import { filesystem, type EntityKind } from '@/repository'
import { cacheRegistry } from '@/repository'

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
      console.log('[SettingsData] Initiating backup download')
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

      console.log(`[SettingsData] Backup downloaded as ${filename}`)
      uiStore.success(t('settings.backupDownloaded'))
    } catch (e) {
      console.error('[SettingsData] Failed to create backup:', e)
      uiStore.error(t('settings.backupFailed'))
    }
  }

  const confirmClearData = async () => {
    if (!confirm('This will delete ALL your data. Are you sure?')) return
    const typed = window.prompt('This action CANNOT be undone. Type "DELETE" to confirm.')
    console.log('[SettingsData] clear confirm typed', { typed })
    if (typed?.trim() !== 'DELETE') return

    try {
      for (const kind of ENTITY_KINDS) {
        const dir = `data/${kind}`
        console.log('[SettingsData] clearing entity dir', { dir })
        try {
          const entries = await filesystem.readDir(dir)
          for (const entry of entries) {
            if (entry.type === 'file') {
              await filesystem.deleteFile(entry.path)
              console.log('[SettingsData] deleted file', { path: entry.path })
            }
          }
        } catch (err) {
          console.log('[SettingsData] dir not found or empty, skip', { dir, error: err })
        }
      }

      // Clear in-memory cache
      for (const kind of ENTITY_KINDS) {
        cacheRegistry.clear(kind)
        console.log('[SettingsData] cache cleared', { kind })
      }

      uiStore.success('All data cleared. Reloading...')
      window.location.reload()
    } catch (e) {
      console.error('[SettingsData] Failed to clear data:', e)
      uiStore.error('Failed to clear data')
    }
  }

  return { createBackup, confirmClearData }
}
