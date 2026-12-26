import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

async function bootstrap(): Promise<void> {
  // --- Dynamic imports (module-level import gagal akan membunuh seluruh
  //     main.ts tanpa ada yang bisa catch. Semua diwakilkan ke import()
  //     dinamis di dalam try/catch supaya error tetap teralert lewat fatal.) ---
  let createApp: any
  let createPinia: any
  let setActivePinia: any
  let piniaInstance: any
  let routerDefault: any
  let AppDefault: any
  let useI18nStoreFn: any
  let useBackgroundRunnerFn: any
  let useLiveUpdateFn: any
  let Capacitor: any
  let SystemBars: any
  let SystemBarsStyle: any
  let seedFn: any
  let syncCategoriesFn: any
  let cleanupObj: any
  let manifestManagerObj: any
  let checkAndProcessNewMonthFn: any
  let processDueScheduledPaymentsFn: any

  try {
    ;({ createApp } = await import('vue'))
  } catch (e) {
    logger.fatal('[Import] vue failed:', e)
    return
  }

  try {
    ;({ createPinia, setActivePinia } = await import('pinia'))
    piniaInstance = createPinia()
    setActivePinia(piniaInstance) // aktifkan Pinia sebelum import router/composer yang memakai store di module level
  } catch (e) {
    logger.fatal('[Import] pinia failed:', e)
    return
  }

  try {
    routerDefault = (await import('./router')).default
  } catch (e) {
    logger.fatal('[Import] ./router failed:', e)
    return
  }

  try {
    AppDefault = (await import('./App.vue')).default
  } catch (e) {
    logger.fatal('[Import] ./App.vue failed:', e)
    return
  }

  try {
    await import('./assets/css/main.css')
  } catch (e) {
    logger.fatal('[Import] ./assets/css/main.css failed:', e)
    return
  }

  try {
    ;({ useI18nStore: useI18nStoreFn } = await import('@/locales'))
  } catch (e) {
    logger.fatal('[Import] @/locales failed:', e)
    return
  }

  try {
    ;({ useBackgroundRunner: useBackgroundRunnerFn } = await import('@/composables/useBackgroundRunner'))
  } catch (e) {
    logger.fatal('[Import] @/composables/useBackgroundRunner failed:', e)
    return
  }

  try {
    ;({ useLiveUpdate: useLiveUpdateFn } = await import('@/composables/useLiveUpdate'))
  } catch (e) {
    logger.fatal('[Import] @/composables/useLiveUpdate failed:', e)
    return
  }

  try {
    ;({
      cleanup: cleanupObj,
      manifestManager: manifestManagerObj,
      seed: seedFn,
      checkAndProcessNewMonth: checkAndProcessNewMonthFn,
    } = await import('@/repository'))
  } catch (e) {
    logger.fatal('[Import] @/repository failed:', e)
    return
  }

  try {
    ;({
      useScheduledPayment: processDueScheduledPaymentsFn
    } = await import('@/composables/useScheduledPayment'))
  } catch (e) {
    logger.fatal('[Import] @/composables/useScheduledPayment failed:', e)
    return
  }

  try {
    ;({ syncDefaultCategories: syncCategoriesFn } = await import('@/bootstrap'))
  } catch (e) {
    logger.fatal('[Import] @/bootstrap failed:', e)
    return
  }

  try {
    ;({
      Capacitor,
      SystemBars,
      SystemBarsStyle,
    } = await import('@capacitor/core'))
  } catch (e) {
    logger.fatal('[Import] @capacitor/core failed:', e)
    return
  }

  try {
    await seedFn()
  } catch (e) {
    logger.fatal('[Repository] seed failed:', e)
  }

  try {
    await syncCategoriesFn()
  } catch (e) {
    logger.fatal('[CategorySync] sync failed:', e)
  }

  try {
    await cleanupObj.runStartup()
  } catch (e) {
    logger.fatal('[Repository] cleanup.runStartup failed:', e)
  }

  try {
    await manifestManagerObj.load()
  } catch (e) {
    logger.fatal('[Repository] manifestManager.load failed:', e)
  }

  try {
    await checkAndProcessNewMonthFn()
  } catch (e) {
    logger.fatal('[Repository] checkAndProcessNewMonth failed:', e)
  }

  try {
    const { processDueScheduledPayments } = processDueScheduledPaymentsFn()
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
    const app = createApp(AppDefault)
    app.use(piniaInstance)
    app.use(routerDefault)

    try {
      useI18nStoreFn()
    } catch (e) {
      logger.fatal('[I18n] useI18nStore failed:', e)
    }

    try {
      await useBackgroundRunnerFn().start()
    } catch (e) {
      logger.fatal('[BackgroundRunner] start failed:', e)
    }

    if (Capacitor.isNativePlatform()) {
      try {
        await useLiveUpdateFn().init()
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
