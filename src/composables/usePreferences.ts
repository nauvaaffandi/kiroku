import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

let cachedPreferences:
  | typeof import('@capacitor/preferences')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getPreferences() {
  if (!cachedPreferences) {
    cachedPreferences = await import('@capacitor/preferences')
  }
  return cachedPreferences
}

export function usePreferences() {
  const configure = async (
    options: import('@capacitor/preferences').ConfigureOptions
  ) => {
    logger.info('[Preferences] configure', { options })
    try {
      const { Preferences } = await getPreferences()
      await Preferences.configure(options)
      logger.info('[Preferences] configure success')
    } catch (err) {
      console.error('[Preferences] configure failed', err)
      throw err
    }
  }

  const get = async (
    options: import('@capacitor/preferences').GetOptions
  ) => {
    logger.info('[Preferences] get', { key: options.key })
    try {
      const { Preferences } = await getPreferences()
      const result = await Preferences.get(options)
      logger.info('[Preferences] get success', { key: options.key, hasValue: result.value !== null })
      return result
    } catch (err) {
      console.error('[Preferences] get failed', err)
      throw err
    }
  }

  const set = async (
    options: import('@capacitor/preferences').SetOptions
  ) => {
    logger.info('[Preferences] set', { key: options.key })
    try {
      const { Preferences } = await getPreferences()
      await Preferences.set(options)
      logger.info('[Preferences] set success', { key: options.key })
    } catch (err) {
      console.error('[Preferences] set failed', err)
      throw err
    }
  }

  const remove = async (
    options: import('@capacitor/preferences').RemoveOptions
  ) => {
    logger.info('[Preferences] remove', { key: options.key })
    try {
      const { Preferences } = await getPreferences()
      await Preferences.remove(options)
      logger.info('[Preferences] remove success', { key: options.key })
    } catch (err) {
      console.error('[Preferences] remove failed', err)
      throw err
    }
  }

  const clear = async () => {
    logger.info('[Preferences] clear')
    try {
      const { Preferences } = await getPreferences()
      await Preferences.clear()
      logger.info('[Preferences] clear success')
    } catch (err) {
      console.error('[Preferences] clear failed', err)
      throw err
    }
  }

  const keys = async () => {
    logger.info('[Preferences] keys')
    try {
      const { Preferences } = await getPreferences()
      const result = await Preferences.keys()
      logger.info('[Preferences] keys success', { count: result.keys.length })
      return result
    } catch (err) {
      console.error('[Preferences] keys failed', err)
      throw err
    }
  }

  const migrate = async () => {
    logger.info('[Preferences] migrate')
    try {
      const { Preferences } = await getPreferences()
      const result = await Preferences.migrate()
      logger.info('[Preferences] migrate success', result)
      return result
    } catch (err) {
      console.error('[Preferences] migrate failed', err)
      throw err
    }
  }

  const removeOld = async () => {
    logger.info('[Preferences] removeOld')
    try {
      const { Preferences } = await getPreferences()
      await Preferences.removeOld()
      logger.info('[Preferences] removeOld success')
    } catch (err) {
      console.error('[Preferences] removeOld failed', err)
      throw err
    }
  }

  return { configure, get, set, remove, clear, keys, migrate, removeOld }
}
