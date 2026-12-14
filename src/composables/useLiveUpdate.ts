// Composable untuk Capawesome Self-Hosted Live Update (GitHub Pages, full dinamis).
//
// Mekanisme layering:
//   1. Fetch statis ke https://nauvaaffandi.github.io/kiroku/remote-config.json
//      (entry point tetap ke GitHub Pages).
//   2. Baca useLiveUpdate dari remote-config.json. Jika != true -> skip semua
//      (offline-first utuh, development tidak disentuh).
//   3. Baca baseUrl dari remote-config.json. Semua URL selanjutnya (manifest, bundle)
//      di-resolve terhadap baseUrl ini, sehingga APK full dinamis tanpa rebuild.
//   4. Fetch manifest dari ${baseUrl}/latest.json (atau manifestPath dari config).
//   5. downloadBundle() -> verifikasi signature (SHA256withRSA via publicKey) +
//      checksum -> setNextBundle() -> reload().
//
// Hanya native (Capacitor.isNativePlatform). Browser/dev tidak melakukan apa-apa,
// jadi startup dan penggunaan offline tidak terganggu. Error ditangkap dan disedot.

import { ref, computed } from 'vue'
import { Capacitor } from '@capacitor/core'
import { useI18n } from '@/locales'
import { useLogger } from '@/composables/useLogger'
import { useUIStore } from '@/stores/ui'
import { useSettingsStore } from '@/stores/settings'

const logger = useLogger()
const { t } = useI18n()
const uiStore = useUIStore()

const CHECK_COOLDOWN_MS = 30 * 60 * 1000

// Entry point tetap ke GitHub Pages remote-config.json. baseUrl di dalamnya yang dinamis.
const CONFIG_URL = 'https://nauvaaffandi.github.io/kiroku/remote-config.json'

interface LiveUpdateConfig {
  liveUpdate: {
    enabled: boolean
    baseUrl: string
    manifestPath: string
    checkIntervalMs?: number
  }
}

interface LiveUpdateManifest {
  bundleId: string
  version: string
  artifactType: 'zip' | 'manifest'
  downloadUrl: string // relatif terhadap baseUrl
  checksum: string // SHA-256 hex
  signature: string // base64 SHA256withRSA
  size?: number
  publishedAt?: string
  customProperties?: Record<string, string>
}

interface LiveUpdatePlugin {
  ready(): Promise<{ currentBundleId: string | null; previousBundleId: string | null; rollback: boolean }>
  downloadBundle(options: {
    url: string
    bundleId: string
    checksum?: string
    signature?: string
    artifactType?: 'zip' | 'manifest'
  }): Promise<void>
  setNextBundle(options: { bundleId: string | null }): Promise<void>
  reload(): Promise<void>
  reset(): Promise<void>
  getCurrentBundle(): Promise<{ bundleId: string | null }>
}

let cachedPlugin: LiveUpdatePlugin | null = null

async function getPlugin(): Promise<LiveUpdatePlugin | null> {
  if (!Capacitor.isNativePlatform()) return null
  if (!cachedPlugin) {
    const mod = await import('@capawesome/capacitor-live-update')
    cachedPlugin = (mod as { LiveUpdate: LiveUpdatePlugin }).LiveUpdate
  }
  return cachedPlugin
}

const config = ref<LiveUpdateConfig | null>(null)
const configLoaded = ref(false)
const checking = ref(false)
const updating = ref(false)
const available = ref<{
  bundleId: string
  version: string
  downloadUrl: string
  checksum: string
  signature: string
} | null>(null)
const error = ref<string | null>(null)
const lastCheckAt = ref(0)

const isEnabled = computed(() =>
  Capacitor.isNativePlatform() && config.value?.liveUpdate?.enabled === true
)

const logError = (context: string, e: unknown) => {
  const msg = e instanceof Error ? e.message : String(e)
  logger.error(`[LiveUpdate] ${context}`, msg)
  error.value = msg
  uiStore.error(`${t('settings.liveUpdateErrorPrefix')} ${msg}`)
}

const clearError = () => { error.value = null }

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-cache' })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

async function loadConfig(): Promise<void> {
  if (configLoaded.value) return
  configLoaded.value = true
  try {
    const c = await fetchJson<LiveUpdateConfig>(CONFIG_URL)
    config.value = c ?? null
    logger.info('[LiveUpdate] config loaded', {
      enabled: config.value?.liveUpdate?.enabled,
      baseUrl: config.value?.liveUpdate?.baseUrl,
    })
  } catch (e) {
    config.value = null
    logger.warn('[LiveUpdate] config fetch failed', e)
  }
}

function resolveUrl(base: string, url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  const b = base.replace(/\/$/, '')
  return `${b}${url.startsWith('/') ? url : `/${url}`}`
}

export function useLiveUpdate() {
  const init = async () => {
    await loadConfig()
    if (!isEnabled.value) return
    try {
      const plugin = await getPlugin()
      if (!plugin) return
      const result = await plugin.ready()
      logger.info('[LiveUpdate] ready', {
        currentBundleId: result.currentBundleId,
        previousBundleId: result.previousBundleId,
        rollback: result.rollback,
      })
    } catch (e) {
      logger.warn('[LiveUpdate] init failed', e)
    }
  }

  const canCheck = () =>
    Date.now() - lastCheckAt.value >= (config.value?.liveUpdate?.checkIntervalMs ?? CHECK_COOLDOWN_MS)

  const checkForUpdates = async (loud = false) => {
    await loadConfig()
    if (!isEnabled.value) {
      if (loud) uiStore.info(t('settings.liveUpdateDisabled'))
      return
    }
    if (!canCheck() && !loud) return
    checking.value = true
    clearError()
    lastCheckAt.value = Date.now()
    try {
      const baseUrl = config.value?.liveUpdate?.baseUrl ?? ''
      const manifestPath = config.value?.liveUpdate?.manifestPath ?? '/latest.json'
      const manifestUrl = resolveUrl(baseUrl, manifestPath)
      const manifest = await fetchJson<LiveUpdateManifest>(manifestUrl)
      if (!manifest?.bundleId || !manifest.downloadUrl || !manifest.signature) {
        available.value = null
        if (loud) uiStore.info(t('settings.liveUpdateUpToDate'))
        return
      }
      available.value = {
        bundleId: manifest.bundleId,
        version: manifest.version,
        downloadUrl: manifest.downloadUrl,
        checksum: manifest.checksum,
        signature: manifest.signature,
      }
      logger.info('[LiveUpdate] update available', { bundleId: manifest.bundleId })
      if (loud) uiStore.info(t('settings.liveUpdateAvailable'))
    } catch (e) {
      available.value = null
      logger.warn('[LiveUpdate] check failed', e)
      if (loud) logError('check', e)
    } finally {
      checking.value = false
    }
  }

  const applyUpdate = async (reloadNow = true) => {
    if (!isEnabled.value) return
    if (!available.value) return
    updating.value = true
    clearError()
    try {
      const plugin = await getPlugin()
      if (!plugin) return
      const baseUrl = config.value?.liveUpdate?.baseUrl ?? ''
      const { bundleId, downloadUrl, checksum, signature } = available.value
      await plugin.downloadBundle({
        url: resolveUrl(baseUrl, downloadUrl),
        bundleId,
        checksum,
        signature,
        artifactType: 'zip',
      })
      logger.info('[LiveUpdate] bundle downloaded', { bundleId })
      await plugin.setNextBundle({ bundleId })
      logger.info('[LiveUpdate] next bundle set', { bundleId })
      const settingsStore = useSettingsStore()
      await settingsStore.setAssetsVersion(available.value?.version ?? '')
      logger.info('[LiveUpdate] assets version saved', { version: available.value?.version })
      if (reloadNow) {
        await plugin.reload()
      }
    } catch (e) {
      logError('apply', e)
    } finally {
      updating.value = false
    }
  }

  const rollback = async () => {
    if (!isEnabled.value) return
    updating.value = true
    clearError()
    try {
      const plugin = await getPlugin()
      if (!plugin) return
      await plugin.reset()
      await plugin.reload()
    } catch (e) {
      logError('rollback', e)
    } finally {
      updating.value = false
    }
  }

  const currentBundle = async () => {
    if (!isEnabled.value) return null
    try {
      const plugin = await getPlugin()
      if (!plugin) return null
      const r = await plugin.getCurrentBundle()
      return r.bundleId
    } catch (e) {
      logger.warn('[LiveUpdate] currentBundle failed', e)
      return null
    }
  }

  return {
    isEnabled,
    config,
    checking,
    updating,
    available,
    error,
    init,
    checkForUpdates,
    applyUpdate,
    rollback,
    currentBundle,
  }
}
