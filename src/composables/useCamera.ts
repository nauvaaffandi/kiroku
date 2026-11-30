let cachedCamera:
  | typeof import('@capacitor/camera')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getCamera() {
  if (!cachedCamera) {
    cachedCamera = await import('@capacitor/camera')
  }
  return cachedCamera
}

export function useCamera() {
  const checkPermissions = async () => {
    console.log('[Camera] checkPermissions')
    try {
      const { Camera } = await getCamera()
      const result = await Camera.checkPermissions()
      console.log('[Camera] checkPermissions success', result)
      return result
    } catch (err) {
      console.error('[Camera] checkPermissions failed', err)
      throw err
    }
  }

  const requestPermissions = async () => {
    console.log('[Camera] requestPermissions')
    try {
      const { Camera } = await getCamera()
      const result = await Camera.requestPermissions()
      console.log('[Camera] requestPermissions success', result)
      return result
    } catch (err) {
      console.error('[Camera] requestPermissions failed', err)
      throw err
    }
  }

  const getPhoto = async (options?: import('@capacitor/camera').ImageOptions) => {
    console.log('[Camera] getPhoto', { options })
    try {
      const { Camera, CameraResultType } = await getCamera()
      const result = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        ...options
      })
      console.log('[Camera] getPhoto success', { ...result, base64String: result.base64String ? '<redacted>' : undefined })
      return result
    } catch (err) {
      console.error('[Camera] getPhoto failed', err)
      throw err
    }
  }

  const takePhoto = async (options?: import('@capacitor/camera').ImageOptions) => {
    console.log('[Camera] takePhoto', { options })
    try {
      const { Camera, CameraResultType, CameraSource } = await getCamera()
      const result = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        ...options
      })
      console.log('[Camera] takePhoto success', { ...result, base64String: result.base64String ? '<redacted>' : undefined })
      return result
    } catch (err) {
      console.error('[Camera] takePhoto failed', err)
      throw err
    }
  }

  return { checkPermissions, requestPermissions, getPhoto, takePhoto }
}
