import { useLogger } from '@/composables/useLogger'

import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './assets/css/main.css'
import { useI18nStore } from '@/locales'
import { useBackgroundRunner } from '@/composables/useBackgroundRunner'
import { useLiveUpdate } from '@/composables/useLiveUpdate'
import {
  cleanup,
  manifestManager,
  seed,
  checkAndProcessNewMonth,
} from '@/repository'
import { useScheduledPayment } from '@/composables/useScheduledPayment'
import { syncDefaultCategories } from '@/bootstrap'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'

const logger = useLogger()

async function bootstrap(): Promise<void> {
  let piniaInstance: ReturnType<typeof createPinia>

  try {
    piniaInstance = createPinia()
    setActivePinia(piniaInstance)
  } catch (e) {
    logger.fatal('[Pinia] init failed:', e)
    return
  }

  try {
    await seed()
  } catch (e) {
    logger.fatal('[Repository] seed failed:', e)
  }

  try {
    await syncDefaultCategories()
  } catch (e) {
    logger.fatal('[CategorySync] sync failed:', e)
  }

  try {
    await cleanup.runStartup()
  } catch (e) {
    logger.fatal('[Repository] cleanup.runStartup failed:', e)
  }

  try {
    await manifestManager.load()
  } catch (e) {
    logger.fatal('[Repository] manifestManager.load failed:', e)
  }

  try {
    await checkAndProcessNewMonth()
  } catch (e) {
    logger.fatal('[Repository] checkAndProcessNewMonth failed:', e)
  }

  try {
    const { processDueScheduledPayments } = useScheduledPayment()
    await processDueScheduledPayments()
  } catch (e) {
    logger.fatal('[ScheduledPayment] processDueScheduledPayments failed:', e)
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await SystemBars.setStyle({
        style: SystemBarsStyle.Dark
      })
    } catch (e) {
      logger.fatal('[Capacitor] SystemBars.setStyle failed:', e)
    }

    try {
      await SystemBars.show()
    } catch (e) {
      logger.fatal('[Capacitor] SystemBars.show failed:', e)
    }
  }

  try {
    const app = createApp(App)
    app.use(piniaInstance)
    app.use(router)

    try {
      useI18nStore()
    } catch (e) {
      logger.fatal('[I18n] useI18nStore failed:', e)
    }

    try {
      await useBackgroundRunner().start()
    } catch (e) {
      logger.fatal('[BackgroundRunner] start failed:', e)
    }

    if (Capacitor.isNativePlatform()) {
      try {
        await useLiveUpdate().init()
      } catch (e) {
        logger.fatal('[LiveUpdate] init failed:', e)
      }
    }

    try {
      app.mount('#app')
    } catch (e) {
      logger.fatal('[Vue] app.mount failed:', e)
    }
  } catch (e) {
    logger.fatal('[App] app setup failed:', e)
  }
}

bootstrap().catch((e) => {
  logger.fatal('[Bootstrap] top-level error:', e)
})
