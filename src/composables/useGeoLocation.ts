let cachedGeolocation:
  | typeof import('@capacitor/geolocation')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getGeolocation() {
  if (!cachedGeolocation) {
    cachedGeolocation = await import('@capacitor/geolocation')
  }
  return cachedGeolocation
}

export function useGeoLocation() {
  const getCurrentPosition = async (
    options?: import('@capacitor/geolocation').PositionOptions
  ) => {
    console.log('[GeoLocation] getCurrentPosition', { options })
    try {
      const { Geolocation } = await getGeolocation()
      const result = await Geolocation.getCurrentPosition(options)
      console.log('[GeoLocation] getCurrentPosition success', result.coords)
      return result
    } catch (err) {
      console.error('[GeoLocation] getCurrentPosition failed', err)
      throw err
    }
  }

  const watchPosition = async (
    options: import('@capacitor/geolocation').PositionOptions,
    callback: import('@capacitor/geolocation').WatchPositionCallback
  ) => {
    console.log('[GeoLocation] watchPosition', { options })
    try {
      const { Geolocation } = await getGeolocation()
      const id = await Geolocation.watchPosition(options, callback)
      console.log('[GeoLocation] watchPosition success', { id })
      return id
    } catch (err) {
      console.error('[GeoLocation] watchPosition failed', err)
      throw err
    }
  }

  const clearWatch = async (
    options: import('@capacitor/geolocation').ClearWatchOptions
  ) => {
    console.log('[GeoLocation] clearWatch', { options })
    try {
      const { Geolocation } = await getGeolocation()
      await Geolocation.clearWatch(options)
      console.log('[GeoLocation] clearWatch success')
    } catch (err) {
      console.error('[GeoLocation] clearWatch failed', err)
      throw err
    }
  }

  const checkPermissions = async () => {
    console.log('[GeoLocation] checkPermissions')
    try {
      const { Geolocation } = await getGeolocation()
      const result = await Geolocation.checkPermissions()
      console.log('[GeoLocation] checkPermissions success', result)
      return result
    } catch (err) {
      console.error('[GeoLocation] checkPermissions failed', err)
      throw err
    }
  }

  const requestPermissions = async (
    permissions?: import('@capacitor/geolocation').GeolocationPluginPermissions
  ) => {
    console.log('[GeoLocation] requestPermissions', { permissions })
    try {
      const { Geolocation } = await getGeolocation()
      const result = await Geolocation.requestPermissions(permissions)
      console.log('[GeoLocation] requestPermissions success', result)
      return result
    } catch (err) {
      console.error('[GeoLocation] requestPermissions failed', err)
      throw err
    }
  }

  return {
    getCurrentPosition,
    watchPosition,
    clearWatch,
    checkPermissions,
    requestPermissions
  }
}
