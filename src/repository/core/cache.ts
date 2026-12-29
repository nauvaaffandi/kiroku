import type { CacheEntry } from '../types';
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

function log(action: string, nature: string, key: string, detail?: unknown) {
  logger.debug(`[MemoryCache] ${action} nature=${nature} key=${key}`, detail ?? '');
}

export class MemoryCache<T> {
  private readonly map = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;
  private readonly nature: string;

  constructor(nature: string, maxEntries = 500) {
    this.nature = nature;
    this.maxEntries = maxEntries;
  }

  get(key: string): T | null {
    const entry = this.map.get(key);
    if (!entry) {
      log('miss', this.nature, key);
      return null;
    }
    this.map.delete(key);
    this.map.set(key, { ...entry, accessCount: entry.accessCount + 1 });
    log('hit', this.nature, key, { accessCount: entry.accessCount + 1 });
    return entry.data;
  }

  set(key: string, data: T): void {
    if (this.map.size >= this.maxEntries && !this.map.has(key)) {
      const firstKey = this.map.keys().next().value;
      if (firstKey !== undefined) {
        log('evict', this.nature, firstKey);
        this.map.delete(firstKey);
      }
    }
    this.map.set(key, { data, timestamp: Date.now(), accessCount: 1 });
    log('set', this.nature, key);
  }

  has(key: string): boolean {
    return this.map.has(key);
  }

  delete(key: string): void {
    const existed = this.map.has(key);
    this.map.delete(key);
    log('delete', this.nature, key, { existed });
  }

  clear(): void {
    log('clear', this.nature, 'all', { count: this.map.size });
    this.map.clear();
  }

  size(): number {
    return this.map.size;
  }

  keys(): string[] {
    return Array.from(this.map.keys());
  }
}

export interface CacheRegistry {
  get<T>(nature: string, key: string): T | null;
  set<T>(nature: string, key: string, data: T): void;
  has(nature: string, key: string): boolean;
  delete(nature: string, key: string): void;
  clear(nature?: string): void;
  size(nature: string): number;
}

export class CacheRegistryImpl implements CacheRegistry {
  private readonly caches = new Map<string, MemoryCache<unknown>>();
  private readonly defaultMaxEntries: number;

  constructor(defaultMaxEntries = 500) {
    this.defaultMaxEntries = defaultMaxEntries;
  }

  private getCache(nature: string): MemoryCache<unknown> {
    let cache = this.caches.get(nature);
    if (!cache) {
      cache = new MemoryCache<unknown>(nature, this.defaultMaxEntries);
      this.caches.set(nature, cache);
    }
    return cache;
  }

  get<T>(nature: string, key: string): T | null {
    return this.getCache(nature).get(key) as T | null;
  }

  set<T>(nature: string, key: string, data: T): void {
    this.getCache(nature).set(key, data);
  }

  has(nature: string, key: string): boolean {
    return this.getCache(nature).has(key);
  }

  delete(nature: string, key: string): void {
    this.getCache(nature).delete(key);
  }

  clear(nature?: string): void {
    if (nature) {
      this.getCache(nature).clear();
    } else {
      for (const cache of this.caches.values()) {
        cache.clear();
      }
    }
  }

  size(nature: string): number {
    return this.getCache(nature).size();
  }
}

export const cacheRegistry = new CacheRegistryImpl();
