import { cacheRepository } from '@/repository/entities/cache.repository'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

export function useCacheRepo() {
  const get = async <T>(key: string): Promise<T | null> => {
    logger.debug('[useCacheRepo] get', { key })
    return cacheRepository.get<T>(key)
  }

  const set = async <T>(key: string, value: T, ttlMs?: number): Promise<void> => {
    logger.debug('[useCacheRepo] set', { key, ttlMs })
    return cacheRepository.set(key, value, ttlMs)
  }

  const has = async (key: string): Promise<boolean> => cacheRepository.has(key)

  const isFresh = async (key: string): Promise<boolean> => cacheRepository.isFresh(key)

  const remove = async (key: string): Promise<void> => cacheRepository.remove(key)

  const clear = async (): Promise<void> => cacheRepository.clear()

  return { get, set, has, isFresh, remove, clear }
}
