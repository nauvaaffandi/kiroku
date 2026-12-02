import { BaseRepository } from '../crud/base';
import type { EntityKind } from '../types';
import { filesystem } from '../core/filesystem';
import { cacheRegistry } from '../core/cache';
import { withFileLock } from '../core/file-lock';
import type { Transaction } from '@/types/transaction';

function log(action: string, idOrPath: string, detail?: unknown) {
  console.log(`[TransactionRepository] ${action} target=${idOrPath}`, detail ?? '');
}

type TransactionEntity = Transaction;

interface TransactionFindOptions {
  [key: string]: unknown
  dateFrom?: string
  dateTo?: string
  limit?: number
  offset?: number
}

interface MonthlyRollup {
  year: number
  month: number
  count: number
  totalIncome: number
  totalExpense: number
  totalNet: number
}

export class TransactionRepository extends BaseRepository<Transaction> {
  private readonly index = new Map<string, string>();
  private indexBuilt = false;
  private readonly findAllCacheKeys = new Set<string>();
  private readonly monthlyRollupCache = new Map<string, MonthlyRollup>();

  constructor() {
    super('transaction' as EntityKind);
    this.pathResolver = (id: string, entity?: TransactionEntity) => {
      if (entity?.date_time) {
        const d = new Date(entity.date_time);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${this.config.basePath}/${this.kind}/${year}/${month}/${day}.json`;
      }
      return `${this.config.basePath}/${this.kind}/${id}.json`;
    };
  }

  private async buildIndex(): Promise<void> {
    if (this.indexBuilt) return;
    const dir = `${this.config.basePath}/${this.kind}`;
    try {
      const years = await filesystem.readDir(dir);
      for (const y of years) {
        if (y.type !== 'directory') continue;
        const months = await filesystem.readDir(y.path);
        for (const m of months) {
          if (m.type !== 'directory') continue;
          const days = await filesystem.readDir(m.path);
          for (const dayFile of days) {
            if (dayFile.type !== 'file') continue;
            try {
              const raw = await filesystem.readFile(dayFile.path);
              const txns = JSON.parse(raw) as TransactionEntity[];
              for (const t of txns) {
                this.index.set(t.id, dayFile.path);
              }
            } catch {
              // skip corrupt files
            }
          }
        }
      }
    } catch {
      // directory may not exist yet
    }
    this.indexBuilt = true;
    log('buildIndex', '*', { indexedCount: this.index.size });
  }

  private invalidateIndex() {
    this.index.clear();
    this.indexBuilt = false;
  }

  private invalidateFindAllCache() {
    for (const key of this.findAllCacheKeys) {
      cacheRegistry.delete('transaction', key);
    }
    this.findAllCacheKeys.clear();
  }

  private invalidateMonthlyRollups() {
    this.monthlyRollupCache.clear();
  }

  private monthKey(year: number, month: number): string {
    return `${year}-${String(month).padStart(2, '0')}`
  }

  async findById(id: string): Promise<Transaction | null> {
    const cacheKey = `transaction:${id}`;
    const cached = cacheRegistry.get<Transaction>('transaction', cacheKey);
    if (cached !== null) {
      log('findById', id, { source: 'cache' });
      return cached;
    }

    await this.buildIndex();
    const filePath = this.index.get(id);
    if (!filePath) {
      log('findById', id, { source: 'index', found: false });
      return null;
    }

    let raw: string;
    try {
      raw = await filesystem.readFile(filePath);
    } catch {
      return null;
    }

    let txns: TransactionEntity[];
    try {
      txns = JSON.parse(raw) as TransactionEntity[];
    } catch {
      return null;
    }

    const txn = (txns.find((t) => t.id === id && !(t as unknown as { deleted?: boolean }).deleted) ?? null) as Transaction | null;
    if (txn) {
      cacheRegistry.set('transaction', cacheKey, txn);
    }
    log('findById', id, { source: 'filesystem', found: !!txn });
    return txn;
  }

  private async scanMatching(filters: TransactionFindOptions, cb: (t: Transaction) => void): Promise<number> {
    const {
      dateFrom,
      dateTo,
      ...restFilters
    } = filters ?? {}

    const dir = `${this.config.basePath}/${this.kind}`
    let years: { type: string; path: string; name: string }[]
    try {
      years = await filesystem.readDir(dir)
    } catch {
      return 0
    }

    const fromYear = dateFrom ? new Date(dateFrom).getFullYear() : null
    const fromMonth = dateFrom ? new Date(dateFrom).getMonth() + 1 : null
    const toYear = dateTo ? new Date(dateTo).getFullYear() : null
    const toMonth = dateTo ? new Date(dateTo).getMonth() + 1 : null

    let count = 0
    for (const y of years) {
      if (y.type !== 'directory') continue
      const year = parseInt(y.name, 10)
      if (Number.isNaN(year)) continue
      if (fromYear !== null && year < fromYear) continue
      if (toYear !== null && year > toYear) continue

      const months = await filesystem.readDir(y.path)
      for (const m of months) {
        if (m.type !== 'directory') continue
        const month = parseInt(m.name, 10)
        if (Number.isNaN(month)) continue
        if (fromYear !== null && year === fromYear && fromMonth !== null && month < fromMonth) continue
        if (toYear !== null && year === toYear && toMonth !== null && month > toMonth) continue

        const days = await filesystem.readDir(m.path)
        for (const dayFile of days) {
          if (dayFile.type !== 'file') continue
          try {
            const raw = await filesystem.readFile(dayFile.path)
            const txns = JSON.parse(raw) as TransactionEntity[]
            for (const t of txns) {
              if ((t as unknown as { deleted?: boolean }).deleted) continue
              const tDate = t.date_time.slice(0, 10)
              if (dateFrom && tDate < dateFrom) continue
              if (dateTo && tDate > dateTo) continue
              if (restFilters && !this.matchesFilters(t, restFilters)) continue
              cb(t as Transaction)
              count++
            }
          } catch {
            continue
          }
        }
      }
    }
    return count
  }

  async findAll(filters?: TransactionFindOptions): Promise<Transaction[]> {
    const {
      limit,
      offset,
      ...rest
    } = filters ?? {}

    const cacheKey = `findAll:${rest.dateFrom ?? ''}|${rest.dateTo ?? ''}|${limit ?? ''}|${offset ?? ''}|${JSON.stringify(Object.fromEntries(Object.entries(rest).filter(([k]) => k !== 'dateFrom' && k !== 'dateTo')))}`

    const cached = cacheRegistry.get<Transaction[]>('transaction', cacheKey)
    if (cached !== null) {
      this.findAllCacheKeys.add(cacheKey)
      log('findAll', '*', { source: 'cache', count: cached.length })
      return cached
    }

    const all: Transaction[] = []
    await this.scanMatching(rest, (t) => all.push(t))

    let result = all
    if (offset && offset > 0) {
      result = result.slice(offset)
    }
    if (limit !== undefined && limit >= 0) {
      result = result.slice(0, limit)
    }

    cacheRegistry.set('transaction', cacheKey, result)
    this.findAllCacheKeys.add(cacheKey)
    log('findAll', '*', { count: result.length, total: all.length })
    return result
  }

  override async count(filters?: TransactionFindOptions): Promise<number> {
    const { limit, offset, ...rest } = filters ?? {}
    const total = await this.scanMatching(rest, () => {})
    log('count', '*', { total, limit, offset })
    return total
  }

  async getMonthlyRollup(year: number, month: number): Promise<MonthlyRollup> {
    const key = this.monthKey(year, month)
    const cached = this.monthlyRollupCache.get(key)
    if (cached) {
      log('getMonthlyRollup', key, { source: 'cache' })
      return cached
    }

    const lastDay = new Date(year, month, 0).getDate()
    const dateFrom = `${year}-${String(month).padStart(2, '0')}-01`
    const dateTo = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`

    let count = 0
    let totalIncome = 0
    let totalExpense = 0
    let totalNet = 0

    await this.scanMatching({ dateFrom, dateTo }, (t) => {
      count++
      if (t.type === 'income') {
        totalIncome += t.amount
        totalNet += t.amount
      } else if (t.type === 'expense') {
        totalExpense += t.amount
        totalNet -= t.amount
      }
      // transfer tidak menghitung ke income/expense total
    })

    const rollup: MonthlyRollup = { year, month, count, totalIncome, totalExpense, totalNet }
    this.monthlyRollupCache.set(key, rollup)
    log('getMonthlyRollup', key, { source: 'compute', count })
    return rollup
  }

  override async create(data: Omit<Transaction, 'id'> & { id?: string }): Promise<string> {
    const id = data.id ?? crypto.randomUUID();
    const entity = { id, ...data } as Transaction;
    const path = this.pathResolver(id, entity);

    log('create', id, { path });

    await this.readModifyWrite(path, (current: unknown) => {
      const arr = Array.isArray(current) ? current : [current];
      arr.push(entity);
      return arr;
    });

    this.index.set(id, path);
    this.invalidateIndex();
    this.invalidateFindAllCache();
    this.invalidateMonthlyRollups();
    log('create', id, { path, status: 'committed' });
    return id;
  }

  override async update(id: string, data: Partial<Transaction>): Promise<void> {
    await this.buildIndex();
    const filePath = this.index.get(id);
    if (!filePath) {
      throw new Error(`Transaction not found: ${id}`);
    }

    log('update', id, { path: filePath });

    await this.readModifyWrite(filePath, (current: unknown) => {
      const arr = Array.isArray(current) ? current : [current];
      const idx = arr.findIndex((e: unknown) => (e as { id?: string })?.id === id);
      if (idx < 0) throw new Error(`Transaction not found in file: ${id}`);
      arr[idx] = { ...arr[idx], ...data, id } as Transaction;
      return arr;
    });

    if (data.date_time) {
      const newPath = this.pathResolver(id, { ...data, id, date_time: data.date_time } as Transaction);
      if (newPath !== filePath) {
        await this.readModifyWrite(filePath, (current: unknown) => {
          const arr = Array.isArray(current) ? current : [current];
          return arr.filter((e: unknown) => (e as { id?: string })?.id !== id);
        });
        await this.readModifyWrite(newPath, (current: unknown) => {
          const arr = Array.isArray(current) ? current : [current];
          const updated = { ...data, id, date_time: data.date_time } as Transaction;
          arr.push(updated);
          return arr;
        });
        this.index.set(id, newPath);
      }
    }

    this.invalidateIndex();
    this.invalidateFindAllCache();
    this.invalidateMonthlyRollups();
    log('update', id, { path: filePath, status: 'committed' });
  }

  override async delete(id: string): Promise<void> {
    await this.buildIndex();
    const filePath = this.index.get(id);
    if (!filePath) {
      throw new Error(`Transaction not found: ${id}`);
    }

    log('delete', id, { path: filePath });

    await this.readModifyWrite(filePath, (current: unknown) => {
      const arr = Array.isArray(current) ? current : [current];
      return arr.map((e: unknown) => {
        const item = e as { id?: string; deleted?: boolean };
        if (item.id === id) {
          return { ...item, deleted: true, deletedAt: Date.now() };
        }
        return e;
      });
    });

    this.index.delete(id);
    this.invalidateFindAllCache();
    this.invalidateMonthlyRollups();
    log('delete', id, { path: filePath, status: 'committed' });
  }

  private async readModifyWrite(path: string, mutate: (current: unknown) => unknown): Promise<void> {
    return withFileLock(path, async () => {
      const dir = path.substring(0, path.lastIndexOf('/'));
      try {
        await filesystem.ensureDir(dir);
      } catch {
        // directory may already exist
      }

      let currentData: unknown = null;
      try {
        const exists = await filesystem.fileExists(path);
        if (exists) {
          const raw = await filesystem.readFile(path);
          currentData = JSON.parse(raw);
        }
      } catch {
        currentData = null;
      }

      const newData = mutate(currentData);
      await filesystem.writeFile(path, JSON.stringify(newData));
    });
  }
}

export const transactionRepository = new TransactionRepository();
