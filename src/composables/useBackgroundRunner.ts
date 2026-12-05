import { BackgroundRunner } from '@capacitor/background-runner'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

const RUNNER_LABEL = 'kiroku.balance-alert'
const RUNNER_EVENT = 'balance-alert'

export function useBackgroundRunner() {
  let started = false

  const start = async (): Promise<void> => {
    if (started) return
    try {
      // Background task is auto-registered via capacitor.config.ts (autoStart: true).
      // Here we just verify the plugin is available and request permissions.
      const status = await BackgroundRunner.checkPermissions()
      logger.debug('[BackgroundRunner] permissions', status)
      started = true
    } catch (err) {
      console.warn('[BackgroundRunner] not available on this platform', err)
    }
  }

  const dispatch = async (details?: Record<string, unknown>): Promise<void> => {
    try {
      await BackgroundRunner.dispatchEvent({
        label: RUNNER_LABEL,
        event: RUNNER_EVENT,
        details: details ?? {}
      })
      logger.info('[BackgroundRunner] event dispatched', { label: RUNNER_LABEL, event: RUNNER_EVENT })
    } catch (err) {
      console.error('[BackgroundRunner] dispatch failed', err)
    }
  }

  const checkPermissions = async (): Promise<{ notifications: string }> => {
    try {
      const status = await BackgroundRunner.checkPermissions()
      return { notifications: status.notifications }
    } catch (err) {
      console.warn('[BackgroundRunner] checkPermissions failed', err)
      return { notifications: 'unknown' }
    }
  }

  const requestPermissions = async (): Promise<void> => {
    try {
      await BackgroundRunner.requestPermissions({ apis: ['notifications'] })
      logger.info('[BackgroundRunner] permissions granted')
    } catch (err) {
      console.error('[BackgroundRunner] requestPermissions failed', err)
    }
  }

  return { start, dispatch, checkPermissions, requestPermissions }
}
