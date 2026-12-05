import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

let cachedFileCompressor:
  | typeof import('@capgo/capacitor-file-compressor')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getFileCompressor() {
  if (!cachedFileCompressor) {
    cachedFileCompressor = await import('@capgo/capacitor-file-compressor')
  }
  return cachedFileCompressor
}

export function useFileCompressor() {
  const compressImage = async (
    options: import('@capgo/capacitor-file-compressor').CompressImageOptions
  ) => {
    logger.info('[FileCompressor] compressImage', { options })
    try {
      const { FileCompressor } = await getFileCompressor()
      const result = await FileCompressor.compressImage(options)
      logger.info('[FileCompressor] compressImage success', result)
      return result
    } catch (err) {
      console.error('[FileCompressor] compressImage failed', err)
      throw err
    }
  }

  const getPluginVersion = async () => {
    logger.info('[FileCompressor] getPluginVersion')
    try {
      const { FileCompressor } = await getFileCompressor()
      const result = await FileCompressor.getPluginVersion()
      logger.info('[FileCompressor] getPluginVersion success', result)
      return result
    } catch (err) {
      console.error('[FileCompressor] getPluginVersion failed', err)
      throw err
    }
  }

  return { compressImage, getPluginVersion }
}
