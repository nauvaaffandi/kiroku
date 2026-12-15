// Background runner for Kiroku - periodic notification handler.
// Runs in a separate JS isolate when the app is backgrounded.
// Globals available: CapacitorKV, CapacitorNotifications

const KV_SETTING_ENABLED = 'wallet_reminder_enabled'
const KV_LAST_TXN_DATE = 'wallet_reminder:last_txn_date'
const NOTIFICATION_ID = 1001
const REMINDER_START_HOUR = 18 // 18:00
const REMINDER_END_HOUR = 24   // 24:00 (midnight)

async function sendWalletReminder() {
  try {
    await CapacitorNotifications.schedule({
      notifications: [
        {
          id: NOTIFICATION_ID,
          title: 'Wallet Reminder',
          body: 'Write expenses for the day'
        }
      ]
    })
    console.log('[BackgroundRunner] wallet reminder scheduled')
  } catch (err) {
    console.error('[BackgroundRunner] wallet reminder failed', String(err))
  }
}

// Entry point: Capacitor BackgroundRunner dispatches event 'periodic' to this isolate
self.addEventListener('periodic', async (event) => {
  console.log('[BackgroundRunner] periodic event received', { event: String(event) })
  try {
    // 1. Baca setting wallet reminder dari KV
    const enabled = await CapacitorKV.get({ key: KV_SETTING_ENABLED })
    if (enabled.value !== 'true') {
      console.log('[BackgroundRunner] wallet reminder disabled')
      return
    }

    // 2. Cek jam OS 18:00 - 24:00
    const hour = new Date().getHours()
    if (hour < REMINDER_START_HOUR || hour >= REMINDER_END_HOUR) {
      console.log('[BackgroundRunner] outside reminder window', { hour })
      return
    }

    // 3. Cek apakah sudah ada transaksi hari ini (ditandai via KV oleh main app)
    const today = new Date().toISOString().slice(0, 10)
    const lastTxnDate = await CapacitorKV.get({ key: KV_LAST_TXN_DATE })
    if (lastTxnDate.value === today) {
      console.log('[BackgroundRunner] transactions exist today, skip')
      return
    }

    // 4. Kirim reminder
    await sendWalletReminder()
  } catch (err) {
    console.error('[BackgroundRunner] run failed', String(err))
  }
})
