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
    console.log('[Preferences] configure', { options })
    try {
      const { Preferences } = await getPreferences()
      await Preferences.configure(options)
      console.log('[Preferences] configure success')
    } catch (err) {
      console.error('[Preferences] configure failed', err)
      throw err
    }
  }

  const get = async (
    options: import('@capacitor/preferences').GetOptions
  ) => {
    console.log('[Preferences] get', { key: options.key })
    try {
      const { Preferences } = await getPreferences()
      const result = await Preferences.get(options)
      console.log('[Preferences] get success', { key: options.key, hasValue: result.value !== null })
      return result
    } catch (err) {
      console.error('[Preferences] get failed', err)
      throw err
    }
  }

  const set = async (
    options: import('@capacitor/preferences').SetOptions
  ) => {
    console.log('[Preferences] set', { key: options.key })
    try {
      const { Preferences } = await getPreferences()
      await Preferences.set(options)
      console.log('[Preferences] set success', { key: options.key })
    } catch (err) {
      console.error('[Preferences] set failed', err)
      throw err
    }
  }

  const remove = async (
    options: import('@capacitor/preferences').RemoveOptions
  ) => {
    console.log('[Preferences] remove', { key: options.key })
    try {
      const { Preferences } = await getPreferences()
      await Preferences.remove(options)
      console.log('[Preferences] remove success', { key: options.key })
    } catch (err) {
      console.error('[Preferences] remove failed', err)
      throw err
    }
  }

  const clear = async () => {
    console.log('[Preferences] clear')
    try {
      const { Preferences } = await getPreferences()
      await Preferences.clear()
      console.log('[Preferences] clear success')
    } catch (err) {
      console.error('[Preferences] clear failed', err)
      throw err
    }
  }

  const keys = async () => {
    console.log('[Preferences] keys')
    try {
      const { Preferences } = await getPreferences()
      const result = await Preferences.keys()
      console.log('[Preferences] keys success', { count: result.keys.length })
      return result
    } catch (err) {
      console.error('[Preferences] keys failed', err)
      throw err
    }
  }

  const migrate = async () => {
    console.log('[Preferences] migrate')
    try {
      const { Preferences } = await getPreferences()
      const result = await Preferences.migrate()
      console.log('[Preferences] migrate success', result)
      return result
    } catch (err) {
      console.error('[Preferences] migrate failed', err)
      throw err
    }
  }

  const removeOld = async () => {
    console.log('[Preferences] removeOld')
    try {
      const { Preferences } = await getPreferences()
      await Preferences.removeOld()
      console.log('[Preferences] removeOld success')
    } catch (err) {
      console.error('[Preferences] removeOld failed', err)
      throw err
    }
  }

  return { configure, get, set, remove, clear, keys, migrate, removeOld }
}
