import type { PushNotificationPayload } from '@/types'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

let cachedLocalNotifications:
  | typeof import('@capacitor/local-notifications')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getLocalNotifications() {
  if (!cachedLocalNotifications) {
    cachedLocalNotifications = await import('@capacitor/local-notifications')
  }
  return cachedLocalNotifications
}

export function useLocalNotification() {
  const schedule = async (payload: PushNotificationPayload & { id?: number; data?: Record<string, unknown> }) => {
    logger.info('[LocalNotification] schedule', { payload })
    try {
      const { LocalNotifications } = await getLocalNotifications()
      await LocalNotifications.schedule({
        notifications: [
          {
            id: payload.id ?? Date.now(),
            title: payload.title,
            body: payload.body ?? '',
            extra: payload.data ?? {}
          }
        ]
      })
      logger.info('[LocalNotification] scheduled')
    } catch (err) {
      console.error('[LocalNotification] schedule failed', err)
      throw err
    }
  }

  return { schedule }
}
