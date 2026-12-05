import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

let cachedBatteryOptimization:
  | typeof import('@capawesome-team/capacitor-android-battery-optimization')
  | null = null

// Lazy dynamic import is intentional: the Capacitor native plugin is unavailable
// in web/dev/test and the package is not resolvable outside a native Android
// build. import() defers resolution until first use, avoids module-load failure,
// and keeps the module interceptable by vitest `vi.mock`.
async function getBatteryOptimization() {
  if (!cachedBatteryOptimization) {
    cachedBatteryOptimization = await import('@capawesome-team/capacitor-android-battery-optimization')
  }
  return cachedBatteryOptimization
}

export function useBatteryOptimization() {
  const isBatteryOptimizationEnabled = async () => {
    logger.info('[BatteryOptimization] isBatteryOptimizationEnabled')
    try {
      const { BatteryOptimization } = await getBatteryOptimization()
      const result = await BatteryOptimization.isBatteryOptimizationEnabled()
      logger.info('[BatteryOptimization] isBatteryOptimizationEnabled success', result)
      return result
    } catch (err) {
      console.error('[BatteryOptimization] isBatteryOptimizationEnabled failed', err)
      throw err
    }
  }

  const openBatteryOptimizationSettings = async () => {
    logger.info('[BatteryOptimization] openBatteryOptimizationSettings')
    try {
      const { BatteryOptimization } = await getBatteryOptimization()
      await BatteryOptimization.openBatteryOptimizationSettings()
      logger.info('[BatteryOptimization] openBatteryOptimizationSettings success')
    } catch (err) {
      console.error('[BatteryOptimization] openBatteryOptimizationSettings failed', err)
      throw err
    }
  }

  const requestIgnoreBatteryOptimization = async () => {
    logger.info('[BatteryOptimization] requestIgnoreBatteryOptimization')
    try {
      const { BatteryOptimization } = await getBatteryOptimization()
      await BatteryOptimization.requestIgnoreBatteryOptimization()
      logger.info('[BatteryOptimization] requestIgnoreBatteryOptimization success')
    } catch (err) {
      console.error('[BatteryOptimization] requestIgnoreBatteryOptimization failed', err)
      throw err
    }
  }

  return {
    isBatteryOptimizationEnabled,
    openBatteryOptimizationSettings,
    requestIgnoreBatteryOptimization
  }
}
