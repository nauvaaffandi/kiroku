import type { Settings } from '@/types'
import { useLogger } from '@/composables/useLogger'

export const SECURE_KEYS: readonly (keyof Settings)[] = ['ocr_api_key', 'ai_api_key']

let cachedSecureStorage:
  | typeof import('capacitor-secure-storage-plugin')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getSecureStorage() {
  if (!cachedSecureStorage) {
    cachedSecureStorage = await import('capacitor-secure-storage-plugin')
  }
  return cachedSecureStorage
}

export function useSecureStorage() {
  const logger = useLogger()
  const setSecure = async (key: string, value: string): Promise<boolean> => {
    logger.info('[SecureStorage] set')
    try {
      const { SecureStoragePlugin } = await getSecureStorage()
      await SecureStoragePlugin.set({ key, value })
      return true
    } catch {
      logger.error('[SecureStorage] set failed')
      return false
    }
  }

  const getSecure = async (key: string): Promise<string | null> => {
    logger.info('[SecureStorage] get')
    try {
      const { SecureStoragePlugin } = await getSecureStorage()
      const result = await SecureStoragePlugin.get({ key })
      return result?.value ?? null
    } catch {
      return null
    }
  }

  const removeSecure = async (key: string): Promise<boolean> => {
    logger.info('[SecureStorage] remove')
    try {
      const { SecureStoragePlugin } = await getSecureStorage()
      await SecureStoragePlugin.remove({ key })
      return true
    } catch {
      logger.error('[SecureStorage] remove failed')
      return false
    }
  }

  const hasSecure = async (key: string): Promise<boolean> => {
    logger.info('[SecureStorage] hasSecure')
    try {
      const { SecureStoragePlugin } = await getSecureStorage()
      const { value: keys } = await SecureStoragePlugin.keys()
      return keys.includes(key)
    } catch {
      return false
    }
  }

  const migratePlaintextKeys = async (
    settingsRow: Settings
  ): Promise<{ migrated: boolean; redactedKeys: string[]; failedKeys: string[] }> => {
    const redactedKeys: string[] = []
    const failedKeys: string[] = []
    let migrated = false
    for (const key of SECURE_KEYS) {
      const value = settingsRow[key]
      if (value) {
        const ok = await setSecure(key as string, value as string)
        if (ok) {
          redactedKeys.push(key as string)
          migrated = true
        } else {
          failedKeys.push(key as string)
        }
      }
    }
    return { migrated, redactedKeys, failedKeys }
  }

  return { setSecure, getSecure, removeSecure, hasSecure, migratePlaintextKeys }
}
