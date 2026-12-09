import { ref, type Ref } from 'vue'
import { useI18n } from '@/locales'
import { useLogger } from '@/composables/useLogger'
import { useUIStore } from '@/stores/ui'
import { useCacheRepo } from '@/composables/useCacheRepo'

// Entry point config remote di root GitHub Pages.
const CONFIG_URL = 'https://nauvaaffandi.github.io/kiroku/remote-config.json'
const CACHE_KEY = 'remote-config'

interface RemoteConfigState {
  config: Ref<Record<string, unknown> | null>
  loading: Ref<boolean>
  error: Ref<string | null>
  lastFetched: Ref<string | null>
  load: () => Promise<Record<string, unknown> | null>
  refresh: () => Promise<Record<string, unknown> | null>
}

export function useRemoteConfig(): RemoteConfigState {
  const logger = useLogger()
  const { t } = useI18n()
  const uiStore = useUIStore()
  const cache = useCacheRepo()

  const config = ref<Record<string, unknown> | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const lastFetched = ref<string | null>(null)

  async function fetchJson<T>(url: string): Promise<T | null> {
    try {
      const res = await fetch(url, { cache: 'no-cache' })
      if (!res.ok) return null
      return (await res.json()) as T
    } catch { return null }
  }

  async function load(): Promise<Record<string, unknown> | null> {
    // Baca cache dulu. Kalau data hari ini (fresh) jangan fetch lagi.
    const fresh = await cache.isFresh(CACHE_KEY)
    if (fresh) {
      const cached = await cache.get<Record<string, unknown>>(CACHE_KEY)
      if (cached) {
        config.value = cached
        logger.info('[RemoteConfig] loaded from cache', { key: CACHE_KEY })
        return cached
      }
    }
    return refresh()
  }

  async function refresh(): Promise<Record<string, unknown> | null> {
    loading.value = true
    error.value = null
    logger.info('[RemoteConfig] fetch from network', { url: CONFIG_URL })
    try {
      const data = await fetchJson<Record<string, unknown>>(CONFIG_URL)
      if (!data) throw new Error('config not found or invalid')
      await cache.set(CACHE_KEY, data)
      config.value = data
      lastFetched.value = new Date().toISOString()
      logger.info('[RemoteConfig] config saved to cache')
      return data
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : String(e)
      logger.warn('[RemoteConfig] fetch failed', msg)
      error.value = msg
      uiStore.error(`${t('settings.remoteConfig.errorPrefix')} ${msg}`)
      return null
    } finally {
      loading.value = false
    }
  }

  return { config, loading, error, lastFetched, load, refresh }
}
