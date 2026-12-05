import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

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
    logger.info('[GeoLocation] getCurrentPosition', { options })
    try {
      const { Geolocation } = await getGeolocation()
      const result = await Geolocation.getCurrentPosition(options)
      logger.info('[GeoLocation] getCurrentPosition success', result.coords)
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
    logger.info('[GeoLocation] watchPosition', { options })
    try {
      const { Geolocation } = await getGeolocation()
      const id = await Geolocation.watchPosition(options, callback)
      logger.info('[GeoLocation] watchPosition success', { id })
      return id
    } catch (err) {
      console.error('[GeoLocation] watchPosition failed', err)
      throw err
    }
  }

  const clearWatch = async (
    options: import('@capacitor/geolocation').ClearWatchOptions
  ) => {
    logger.info('[GeoLocation] clearWatch', { options })
    try {
      const { Geolocation } = await getGeolocation()
      await Geolocation.clearWatch(options)
      logger.info('[GeoLocation] clearWatch success')
    } catch (err) {
      console.error('[GeoLocation] clearWatch failed', err)
      throw err
    }
  }

  const checkPermissions = async () => {
    logger.info('[GeoLocation] checkPermissions')
    try {
      const { Geolocation } = await getGeolocation()
      const result = await Geolocation.checkPermissions()
      logger.info('[GeoLocation] checkPermissions success', result)
      return result
    } catch (err) {
      console.error('[GeoLocation] checkPermissions failed', err)
      throw err
    }
  }

  const requestPermissions = async (
    permissions?: import('@capacitor/geolocation').GeolocationPluginPermissions
  ) => {
    logger.info('[GeoLocation] requestPermissions', { permissions })
    try {
      const { Geolocation } = await getGeolocation()
      const result = await Geolocation.requestPermissions(permissions)
      logger.info('[GeoLocation] requestPermissions success', result)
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
