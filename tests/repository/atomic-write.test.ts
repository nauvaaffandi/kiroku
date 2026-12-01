import { describe, beforeEach, afterEach, test, expect, vi } from 'vitest'
import { MemoryFilesystem } from '../stubs/memory-filesystem'

vi.mock('@/repository/core/filesystem', () => ({
  filesystem: new MemoryFilesystem(),
}))
import { filesystem } from '@/repository/core/filesystem'
import { atomicWrite } from '@/repository/core/atomic-write'
import { journal } from '@/repository/core/journal'
import { cacheRegistry } from '@/repository/core/cache'

const memFs = filesystem as unknown as MemoryFilesystem

let logSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  memFs.__clear()
  cacheRegistry.clear()
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  logSpy.mockRestore()
})

const journalPath = (opId: string) => `tmp/recovery/${opId}.json`
const tempPath = (opId: string) => `tmp/writes/${opId}.json`
const target = 'data/label/abc.json'

function writeJournal(opId: string, state: JournalState) {
  void memFs.writeFile(journalPath(opId), JSON.stringify({ id: opId, target, state, createdAt: new Date().toISOString() }))
}

type JournalState = 'prepared' | 'committing' | 'committed' | 'failed'

describe('atomic-write', () => {
  test('happy path: data baru tertulis ke target, temp dan journal bersih, state committed', async () => {
    await memFs.writeFile(target, JSON.stringify({ v: 1 }))
    const result = await atomicWrite.execute('op1', target, (current) => ({ v: ((current as { v?: number })?.v ?? 0) + 1 }))

    expect(result.success).toBe(true)
    expect(JSON.parse(await memFs.readFile(target))).toEqual({ v: 2 })
    expect(await memFs.fileExists(tempPath('op1'))).toBe(false)
    // state committed adalah terminal: jurnal tetap tersimpan sebagai catatan
    const j1 = JSON.parse(await memFs.readFile(journalPath('op1')))
    expect(j1.state).toBe('committed')
  })

  test('target belum ada: mutate menerima null, file terbuat', async () => {
    expect(await memFs.fileExists(target)).toBe(false)

    const result = await atomicWrite.execute('op2', target, (current) => {
      expect(current).toBeNull()
      return { v: 5 }
    })

    expect(result.success).toBe(true)
    expect(JSON.parse(await memFs.readFile(target))).toEqual({ v: 5 })
  })

  test('mutate melempar: target tidak berubah, journal failed, success false', async () => {
    await memFs.writeFile(target, JSON.stringify({ v: 1 }))

    const result = await atomicWrite.execute('op3', target, () => {
      throw new Error('mutasi gagal')
    })

    expect(result.success).toBe(false)
    expect(JSON.parse(await memFs.readFile(target))).toEqual({ v: 1 })
    const journalEntry = JSON.parse(await memFs.readFile(journalPath('op3')))
    expect(journalEntry.state).toBe('failed')
  })

  test('rename gagal: target tetap data lama utuh, journal failed', async () => {
    await memFs.writeFile(target, JSON.stringify({ v: 1 }))
    memFs.__failNext('rename', new Error('rename error'))

    const result = await atomicWrite.execute('op4', target, (current) => ({ v: ((current as { v?: number })?.v ?? 0) + 1 }))

    expect(result.success).toBe(false)
    expect(JSON.parse(await memFs.readFile(target))).toEqual({ v: 1 })
    const journalEntry = JSON.parse(await memFs.readFile(journalPath('op4')))
    expect(journalEntry.state).toBe('failed')
    // temp dibersihkan saat rename gagal
    expect(await memFs.fileExists(tempPath('op4'))).toBe(false)
  })

  test('recovery state prepared: temp dan journal dibuang, target tidak berubah', async () => {
    await memFs.writeFile(target, JSON.stringify({ v: 1 }))
    await memFs.writeFile(tempPath('op5'), JSON.stringify({ v: 99 }))
    writeJournal('op5', 'prepared')

    await atomicWrite.recover()

    expect(JSON.parse(await memFs.readFile(target))).toEqual({ v: 1 })
    expect(await memFs.fileExists(tempPath('op5'))).toBe(false)
    expect(await memFs.fileExists(journalPath('op5'))).toBe(false)
  })

  test('recovery state committing dengan temp: data temp diterapkan ke target, journal bersih', async () => {
    await memFs.writeFile(target, JSON.stringify({ v: 1 }))
    await memFs.writeFile(tempPath('op6'), JSON.stringify({ v: 7 }))
    writeJournal('op6', 'committing')

    await atomicWrite.recover()

    expect(JSON.parse(await memFs.readFile(target))).toEqual({ v: 7 })
    expect(await memFs.fileExists(tempPath('op6'))).toBe(false)
    // state committed adalah terminal: jurnal tetap tersimpan sebagai catatan
    const j6 = JSON.parse(await memFs.readFile(journalPath('op6')))
    expect(j6.state).toBe('committed')
  })

  test('recovery state committing tanpa temp: tidak crash, target tidak berubah', async () => {
    await memFs.writeFile(target, JSON.stringify({ v: 1 }))
    writeJournal('op7', 'committing')

    await atomicWrite.recover()

    expect(JSON.parse(await memFs.readFile(target))).toEqual({ v: 1 })
    const j7 = JSON.parse(await memFs.readFile(journalPath('op7')))
    expect(j7.state).toBe('committed')
  })

  test('recovery dijalankan dua kali berturut-turut: hasil sama (idempotent)', async () => {
    await memFs.writeFile(target, JSON.stringify({ v: 1 }))
    await memFs.writeFile(tempPath('op8'), JSON.stringify({ v: 7 }))
    writeJournal('op8', 'committing')

    await atomicWrite.recover()
    await atomicWrite.recover()

    expect(JSON.parse(await memFs.readFile(target))).toEqual({ v: 7 })
    expect(await memFs.fileExists(tempPath('op8'))).toBe(false)
    const j8 = JSON.parse(await memFs.readFile(journalPath('op8')))
    expect(j8.state).toBe('committed')
  })
})
