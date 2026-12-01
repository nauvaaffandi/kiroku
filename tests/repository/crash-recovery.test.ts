import { describe, beforeEach, afterEach, test, expect, vi } from 'vitest'
import { MemoryFilesystem } from '../stubs/memory-filesystem'

var memFs: MemoryFilesystem

vi.mock('@/repository/core/filesystem', () => {
  memFs = new MemoryFilesystem()
  return { filesystem: memFs }
})

import { atomicWrite } from '@/repository/core/atomic-write'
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

const opId = 'op-crash'
const target = 'data/label/crash.json'
const journalPath = `tmp/recovery/${opId}.json`
const tempPath = `tmp/writes/${opId}.json`
const oldData = { v: 1 }
const newData = { v: 2 }

function writeTarget(data: unknown) {
  return memFs.writeFile(target, JSON.stringify(data))
}

async function readTarget(): Promise<unknown> {
  return JSON.parse(await memFs.readFile(target))
}

// Simulasikan "restart" aplikasi: reset kontrol kegagalan mock + cache,
// tapi isi file di filesystem mock dipertahankan.
function restart() {
  memFs.__resetState()
  cacheRegistry.clear()
}

// Scenario: jalankan execute dengan crash pada titik tertentu, restart,
// lalu recover(). Mengembalikan { threw, data }.
async function crashScenario(
  crashMethod: string,
  crashNth: number,
  mutate: (current: unknown) => unknown
): Promise<{ threw: boolean; data: unknown }> {
  await writeTarget(oldData)
  memFs.__resetCounts()
  memFs.__crashAfter(crashMethod, crashNth)

  let threw = false
  try {
    await atomicWrite.execute(opId, target, mutate)
  } catch {
    threw = true
  }

  restart()
  await atomicWrite.recover()

  // temp harus selalu dibersihkan setelah recovery; target harus konsisten
  expect(await memFs.fileExists(tempPath)).toBe(false)

  return { threw, data: await readTarget() }
}

describe('crash-recovery (end-to-end atomic-write)', () => {
  test('mati setelah journal.create (state prepared): data lama utuh, tmp bersih', async () => {
    const { threw, data } = await crashScenario(
      'writeFile',
      1,
      (current) => ({ v: ((current as { v?: number })?.v ?? 0) + 1 })
    )
    expect(threw).toBe(true)
    expect(data).toEqual(oldData)
  })

  test('mati setelah writeTemp (state prepared, temp ada): data lama utuh, tmp dibuang', async () => {
    const { threw, data } = await crashScenario(
      'writeFile',
      2,
      (current) => ({ v: ((current as { v?: number })?.v ?? 0) + 1 })
    )
    expect(threw).toBe(true)
    expect(data).toEqual(oldData)
  })

  test('mati setelah rename (state committing, target baru): data baru utuh, tmp bersih', async () => {
    // rename gagal ditangkap atomic-write (mengembalikan failed, tidak melempar),
    // tapi data target sudah terpindah sebelum crash, sehingga tetap utuh.
    const { threw, data } = await crashScenario(
      'rename',
      1,
      (current) => ({ v: ((current as { v?: number })?.v ?? 0) + 1 })
    )
    expect(threw).toBe(false)
    expect(data).toEqual(newData)
  })

  test('data target tidak pernah setengah-setengah (hanya lama utuh atau baru utuh)', async () => {
    const results = [
      (await crashScenario('writeFile', 1, (c) => ({ v: ((c as { v?: number })?.v ?? 0) + 1 }))).data,
      (await crashScenario('writeFile', 2, (c) => ({ v: ((c as { v?: number })?.v ?? 0) + 1 }))).data,
      (await crashScenario('rename', 1, (c) => ({ v: ((c as { v?: number })?.v ?? 0) + 1 }))).data,
    ]
    for (const r of results) {
      expect([oldData, newData]).toContainEqual(r)
    }
  })
})
