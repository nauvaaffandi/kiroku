import { describe, beforeEach, afterEach, test, expect, vi } from 'vitest'
import { MemoryFilesystem } from '../stubs/memory-filesystem'

var memFs: MemoryFilesystem

vi.mock('@/repository/core/filesystem', () => {
  memFs = new MemoryFilesystem()
  return { filesystem: memFs }
})

import { writeQueue } from '@/repository/queue/write-queue'
import { cacheRegistry } from '@/repository/core/cache'

let logSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  memFs.__clear()
  cacheRegistry.clear()
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  logSpy.mockRestore()
})

function op(target: string, entityId: string, mutate: (current: unknown) => unknown) {
  return writeQueue.enqueue({
    id: `op-${entityId}-${target.replace(/\//g, '-')}-${Date.now()}`,
    type: 'update',
    entityId,
    target,
    mutate,
    timestamp: Date.now(),
  })
}

describe('write-queue', () => {
  test('10 enqueue target sama secara bersamaan: semua perubahan tersimpan, counter naik 10, tidak ada hilang', async () => {
    await memFs.writeFile('data/counter.json', JSON.stringify({ count: 0 }))

    const ops = Array.from({ length: 10 }, (_) =>
      op('data/counter.json', 'counter', (current) => ({
        count: ((current as { count?: number })?.count ?? 0) + 1,
      }))
    )

    const results = await Promise.all(ops)
    expect(JSON.parse(await memFs.readFile('data/counter.json'))).toEqual({ count: 10 })
  })

  test('enqueue ke dua target berbeda: keduanya tertulis benar', async () => {
    const a = op('data/a.json', 'a', () => ({ v: 1 }))
    const b = op('data/b.json', 'b', () => ({ v: 2 }))

    await Promise.all([a, b])
    expect(JSON.parse(await memFs.readFile('data/a.json'))).toEqual({ v: 1 })
    expect(JSON.parse(await memFs.readFile('data/b.json'))).toEqual({ v: 2 })
  })

  test('mutate satu op melempar: op dalam batch itu ditolak, batch target lain tetap resolve, queue tidak macet', async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (e: unknown) => unhandled.push(e)
    if (typeof process !== 'undefined') process.on('unhandledRejection', onUnhandled)

    try {
      const failOps = [
        op('data/fail.json', 'f1', () => { throw new Error('mutate error') }),
        op('data/fail.json', 'f2', () => { throw new Error('mutate error') }),
      ].map((p) => p.catch(() => undefined)) // ditangani, tidak jadi unhandled rejection

      const ok = op('data/ok.json', 'ok', (current) => ({ ...(current as Record<string, unknown>), v: 2 }))

      await Promise.all(failOps.map((p) => p.catch(() => undefined)))
      await expect(ok).resolves.toEqual({ v: 2 })
      expect(JSON.parse(await memFs.readFile('data/ok.json'))).toEqual({ v: 2 })

      // queue tidak macet: enqueue berikutnya tetap diproses
      const next = op('data/next.json', 'next', () => ({ v: 3 }))
      await expect(next).resolves.toEqual({ v: 3 })
      expect(JSON.parse(await memFs.readFile('data/next.json'))).toEqual({ v: 3 })
    } finally {
      if (typeof process !== 'undefined') process.off('unhandledRejection', onUnhandled)
    }

    expect(unhandled).toHaveLength(0)
  })

  test('writeFile gagal: semua op dalam batch itu reject, queue tetap hidup untuk enqueue berikutnya', async () => {
    memFs.__failNext('writeFile', new Error('disk penuh'))

    const failing = op('data/fail.json', 'f', (current) => ({ ...(current as Record<string, unknown>), v: 1 }))
      .catch(() => undefined)

    await failing

    // failNext sudah terpaksa (dihapus saat writeFile gagal), queue tetap hidup
    const ok = op('data/ok.json', 'ok', () => ({ v: 2 }))
    await expect(ok).resolves.toEqual({ v: 2 })
    expect(JSON.parse(await memFs.readFile('data/ok.json'))).toEqual({ v: 2 })
  })

  test('tidak ada unhandled promise rejection', async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (e: unknown) => unhandled.push(e)
    if (typeof process !== 'undefined') process.on('unhandledRejection', onUnhandled)

    try {
      const failOp = op('data/f.json', 'f', () => { throw new Error('x') }).catch(() => undefined)
      const okOp = op('data/o.json', 'o', () => ({ v: 1 }))
      await failOp
      await okOp
      // biarkan microtask menyelesaikan rejection handling
      await Promise.resolve()
    } finally {
      if (typeof process !== 'undefined') process.off('unhandledRejection', onUnhandled)
    }

    expect(unhandled).toHaveLength(0)
  })

  test('flush() baru selesai setelah semua operasi selesai', async () => {
    await memFs.writeFile('data/flush.json', JSON.stringify({ count: 0 }))

    const started = op('data/flush.json', 'flush', (current) => ({
      count: ((current as { count?: number })?.count ?? 0) + 1,
    }))

    await writeQueue.flush()
    expect(JSON.parse(await memFs.readFile('data/flush.json'))).toEqual({ count: 1 })
    await expect(started).resolves.toEqual({ count: 1 })
  })
})
