// Background runner for Kiroku balance alerts.
// Runs in a separate JS isolate when the app is backgrounded.
// Globals available: CapacitorNotifications, CapacitorKV

const QUEUE_KEY = 'balance-alert:queue'

function drainQueue() {
  try {
    const result = CapacitorKV.get({ key: QUEUE_KEY })
    if (!result || !result.value) {
      console.log('[BackgroundRunner] no queued alerts')
      return
    }

    const queue = JSON.parse(result.value)
    if (!Array.isArray(queue) || queue.length === 0) {
      console.log('[BackgroundRunner] queue empty')
      return
    }

    const notifications = queue.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body
    }))

    CapacitorNotifications.schedule({
      notifications: notifications
    })

    // Clear the queue after sending
    CapacitorKV.remove({ key: QUEUE_KEY })

    console.log('[BackgroundRunner] drained', { count: notifications.length })
  } catch (err) {
    console.error('[BackgroundRunner] drain failed', err)
  }
}

// Entry point: runs when the background task is triggered
drainQueue()

// Also expose for manual dispatch
self.handleBalanceAlert = drainQueue
