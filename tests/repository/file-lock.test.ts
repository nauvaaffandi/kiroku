import { describe, beforeEach, afterEach, test, expect, vi } from 'vitest'
import { withFileLock } from '@/repository/core/file-lock'

let logSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  logSpy.mockRestore()
})

// Guard waktu untuk mendeteksi deadlock (2 detik), bukan untuk menunggu hasil asli.
function timeoutGuard(ms = 2000): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`timeout ${ms}ms`)), ms)
  })
}

describe('file-lock', () => {
  test('dua operasi path sama berjalan berurutan (urutan start/end tercatat)', async () => {
    const log: string[] = []
    const tick = () => new Promise((r) => setTimeout(r, 5))

    await Promise.all([
      withFileLock('/p', async () => {
        log.push('start-1')
        await tick()
        log.push('end-1')
      }),
      withFileLock('/p', async () => {
        log.push('start-2')
        await tick()
        log.push('end-2')
      }),
    ])

    const i = (s: string) => log.indexOf(s)
    expect(i('start-1')).toBeGreaterThanOrEqual(0)
    expect(i('end-1')).toBeGreaterThan(i('start-1'))
    expect(i('start-2')).toBeGreaterThan(i('end-1'))
    expect(i('end-2')).toBeGreaterThan(i('start-2'))
  })

  test('dua operasi path berbeda boleh berjalan paralel', async () => {
    const started: string[] = []
    let releaseA: (() => void) | undefined
    let releaseB: (() => void) | undefined

    const pA = withFileLock('/a', async () => {
      started.push('a')
      await new Promise((r) => (releaseA = r))
    })
    const pB = withFileLock('/b', async () => {
      started.push('b')
      await new Promise((r) => (releaseB = r))
    })

    // biarkan kedua fn mulai (tidak saling menunggu karena beda path)
    await Promise.resolve()
    expect(started.sort()).toEqual(['a', 'b'])

    releaseA!()
    releaseB!()
    await Promise.all([pA, pB])
  })

  test('operasi pertama gagal (reject): operasi kedua tetap jalan dan sukses', async () => {
    const log: string[] = []
    const pA = withFileLock('/p', async () => {
      log.push('start-1')
      throw new Error('fail')
    })
    const pB = withFileLock('/p', async () => {
      log.push('start-2')
      log.push('end-2')
      return 'ok'
    })

    await expect(pA).rejects.toThrow('fail')
    const result = await pB
    expect(result).toBe('ok')
    expect(log).toEqual(['start-1', 'start-2', 'end-2'])
  })

  test('lock dilepas setelah selesai: operasi baru path sama langsung jalan tanpa macet', async () => {
    await withFileLock('/p', async () => {
      // simulasi kerja
    })

    const p = withFileLock('/p', async () => {
      // jika lock bocor dan menunggu promise yang tak pernah resolve, ini akan macet
    })

    await Promise.race([p, timeoutGuard(2000)])
  })

  test('tidak deadlock: operasi yang memegang lock memanggil jalur yang sama kembali selesai dalam 2 detik', async () => {
    let innerRan = false
    const outer = withFileLock('/p', async () => {
      await withFileLock('/p', async () => {
        innerRan = true
      })
    })

    await Promise.race([outer.then(() => undefined), timeoutGuard(2000)]).then(() => {
      expect(innerRan).toBe(true)
    })
  })
})
