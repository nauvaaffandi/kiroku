import { filesystem } from '../core/filesystem';
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

const CACHE_DIR = 'data/cache'

interface CacheEntry<T> {
  value: T
  fetchedAt: string // YYYY-MM-DD (local date)
  ttlMs?: number
}

export class CacheRepository {
  async path(key: string): Promise<string> {
    return `${CACHE_DIR}/${key}.json`
  }

  async get<T>(key: string): Promise<T | null> {
    const p = await this.path(key)
    logger.debug('[CacheRepository] get', { key, path: p })
    let exists = false
    try { exists = await filesystem.fileExists(p) } catch { exists = false }
    if (!exists) return null
    let raw: string
    try { raw = await filesystem.readFile(p) } catch (e) {
      logger.error('[CacheRepository] get readFile error', { key, path: p }, e)
      return null
    }
    let entry: CacheEntry<T>
    try { entry = JSON.parse(raw) as CacheEntry<T> } catch {
      logger.error('[CacheRepository] get invalid JSON', { key, path: p })
      return null
    }
    return entry.value
  }

  async set<T>(key: string, value: T, ttlMs?: number): Promise<void> {
    const p = await this.path(key)
    const entry: CacheEntry<T> = { value, fetchedAt: todayLocal(), ttlMs }
    logger.debug('[CacheRepository] set', { key, path: p, ttlMs })
    try {
      await filesystem.ensureDir(CACHE_DIR)
    } catch { /* directory may already exist */ }
    await filesystem.writeFile(p, JSON.stringify(entry))
  }

  async has(key: string): Promise<boolean> {
    const p = await this.path(key)
    try { return await filesystem.fileExists(p) } catch { return false }
  }

  async isFresh(key: string): Promise<boolean> {
    const p = await this.path(key)
    let exists = false
    try { exists = await filesystem.fileExists(p) } catch { return false }
    if (!exists) return false
    let raw: string
    try { raw = await filesystem.readFile(p) } catch { return false }
    let entry: CacheEntry<unknown>
    try { entry = JSON.parse(raw) as CacheEntry<unknown> } catch { return false }
    if (entry.fetchedAt !== todayLocal()) return false
    if (entry.ttlMs !== undefined) {
      const now = Date.now()
      const fetched = new Date(entry.fetchedAt).getTime()
      if (now - fetched > entry.ttlMs) return false
    }
    return true
  }

  async remove(key: string): Promise<void> {
    const p = await this.path(key)
    try { await filesystem.deleteFile(p) } catch { /* ignore */ }
  }

  async clear(): Promise<void> {
    let entries
    try { entries = await filesystem.readDir(CACHE_DIR) } catch { return }
    for (const e of entries) {
      if (e.type === 'file') {
        try { await filesystem.deleteFile(e.path) } catch { /* ignore */ }
      }
    }
  }
}

function todayLocal(): string {
  return new Date().toLocaleDateString('en-CA')
}

export const cacheRepository = new CacheRepository()
