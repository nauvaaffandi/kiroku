import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './assets/css/main.css'
import { useI18nStore } from '@/locales'
import { useBackgroundRunner } from '@/composables/useBackgroundRunner'
import { useLiveUpdate } from '@/composables/useLiveUpdate'
import { cleanup, manifestManager, seed, checkAndProcessNewMonth } from '@/repository'
import {
  Capacitor,
  SystemBars,
  SystemBarsStyle
} from '@capacitor/core'

async function init() {
  // Initialize filesystem repository layer on app startup.
  // Wrapped in try/catch so a missing native plugin (e.g. browser/dev) does not
  // prevent the app from mounting.
  try {
    await seed()
    await cleanup.runStartup()
    await manifestManager.load()
    // Auto-create transaction day files for a new month (year taken from current date).
    await checkAndProcessNewMonth()
  } catch (e) {
    console.error('[Repository] startup init failed:', e)
  }

  // Configure system bars for edge-to-edge layout (native only).
  if (Capacitor.isNativePlatform()) {
    await SystemBars.setStyle({
      style: SystemBarsStyle.Dark
    })

    await SystemBars.show()
  }

  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  app.use(router)

  // Initialize i18n store (sets document lang from localStorage)
  useI18nStore()

  // Register background runner for balance alerts (native only; no-op on web)
  useBackgroundRunner().start()

  // Initialize Live Update: stop the plugin rollback timer once the app is ready.
  // Native only; safe to call in dev / browser (no-op).
  if (Capacitor.isNativePlatform()) {
    useLiveUpdate().init().catch((e) => console.error('[LiveUpdate] init error:', e))
  }

  app.mount('#app')
}

init().catch((e) => {
  console.error('[Repository] init error:', e)
})
