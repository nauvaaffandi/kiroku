import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

let cachedClipboard:
  | typeof import('@capacitor/clipboard')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getClipboard() {
  if (!cachedClipboard) {
    cachedClipboard = await import('@capacitor/clipboard')
  }
  return cachedClipboard
}

export function useClipboard() {
  const read = async () => {
    logger.info('[Clipboard] read')
    try {
      const { Clipboard } = await getClipboard()
      const result = await Clipboard.read()
      logger.info('[Clipboard] read success', { value: result.value ? '<redacted>' : undefined })
      return result
    } catch (err) {
      console.error('[Clipboard] read failed', err)
      throw err
    }
  }

  const write = async (text: string) => {
    logger.info('[Clipboard] write', { text: text ? '<redacted>' : undefined })
    try {
      const { Clipboard } = await getClipboard()
      await Clipboard.write({ string: text })
      logger.info('[Clipboard] write success')
    } catch (err) {
      console.error('[Clipboard] write failed', err)
      throw err
    }
  }

  return { read, write }
}
