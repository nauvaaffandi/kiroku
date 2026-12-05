import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

let cachedDialog:
  | typeof import('@capacitor/dialog')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getDialog() {
  if (!cachedDialog) {
    cachedDialog = await import('@capacitor/dialog')
  }
  return cachedDialog
}

export function useDialog() {
  const alert = async (
    options: import('@capacitor/dialog').AlertOptions
  ) => {
    logger.info('[Dialog] alert', { options })
    try {
      const { Dialog } = await getDialog()
      await Dialog.alert(options)
      logger.info('[Dialog] alert success')
    } catch (err) {
      console.error('[Dialog] alert failed', err)
      throw err
    }
  }

  const prompt = async (
    options: import('@capacitor/dialog').PromptOptions
  ) => {
    logger.info('[Dialog] prompt', { options })
    try {
      const { Dialog } = await getDialog()
      const result = await Dialog.prompt(options)
      logger.info('[Dialog] prompt success', result)
      return result
    } catch (err) {
      console.error('[Dialog] prompt failed', err)
      throw err
    }
  }

  const confirm = async (
    options: import('@capacitor/dialog').ConfirmOptions
  ) => {
    logger.info('[Dialog] confirm', { options })
    try {
      const { Dialog } = await getDialog()
      const result = await Dialog.confirm(options)
      logger.info('[Dialog] confirm success', result)
      return result
    } catch (err) {
      console.error('[Dialog] confirm failed', err)
      throw err
    }
  }

  return { alert, prompt, confirm }
}
