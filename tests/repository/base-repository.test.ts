import { describe, beforeEach, afterEach, test, expect, vi } from 'vitest'
import { MemoryFilesystem } from '../stubs/memory-filesystem'

var memFs: MemoryFilesystem

vi.mock('@/repository/core/filesystem', () => {
  memFs = new MemoryFilesystem()
  return { filesystem: memFs }
})

import { labelRepository } from '@/repository/entities/label.repository'
import { cacheRegistry } from '@/repository/core/cache'
import { writeQueue } from '@/repository/queue/write-queue'

let logSpy: ReturnType<typeof vi.spyOn>
let readFileSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  memFs.__clear()
  cacheRegistry.clear()
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  readFileSpy = vi.spyOn(memFs, 'readFile')
})

afterEach(() => {
  logSpy.mockRestore()
  readFileSpy.mockRestore()
})

describe('base-repository (label)', () => {
  test('create lalu findById, findAll, update, dan soft delete (findById null setelah delete)', async () => {
    const id = await labelRepository.create({ name: 'labelsatu' })

    const found = await labelRepository.findById(id)
    expect(found?.id).toBe(id)
    expect(found?.name).toBe('labelsatu')

    const all = await labelRepository.findAll()
    expect(all.some((e) => e.id === id)).toBe(true)

    await labelRepository.update(id, { name: 'labeldua' })
    expect((await labelRepository.findById(id))?.name).toBe('labeldua')

    await labelRepository.delete(id)
    expect(await labelRepository.findById(id)).toBeNull()
  })

  test('findById kedua kali diambil dari cache (readFile tidak dipanggil lagi)', async () => {
    const id = await labelRepository.create({ name: 'cache' })
    cacheRegistry.clear()
    readFileSpy.mockClear()

    await labelRepository.findById(id)
    await labelRepository.findById(id)

    expect(readFileSpy).toHaveBeenCalledTimes(1)
  })

  test('file JSON korup: findById null tanpa throw, findAll melewati korup dan mengembalikan yang valid', async () => {
    await memFs.writeFile('data/label/valid.json', JSON.stringify({ id: 'valid', name: 'ok', deleted: false }))
    await memFs.writeFile('data/label/korup.json', '{not valid json')

    await expect(labelRepository.findById('korup')).resolves.toBeNull()

    const all = await labelRepository.findAll()
    expect(all.map((e) => e.id).sort()).toEqual(['valid'])
  })

  test('20 update bersamaan ke entity yang sama: tidak ada error, data tetap valid (tidak ada lost update)', async () => {
    const id = await labelRepository.create({ count: 0 })

    const updates = Array.from({ length: 20 }, (_, i) =>
      labelRepository.update(id, { count: i + 1 })
    )

    await Promise.all(updates)

    const entity = await labelRepository.findById(id)
    expect(entity).not.toBeNull()
    expect(typeof entity!.count).toBe('number')
    expect([...Array(20).keys()].map((i) => i + 1)).toContain(entity!.count)
    expect(JSON.parse(await memFs.readFile(`data/label/${id}.json`))).toMatchObject({ id })
  })

  test('gabungan: base repository dan write-queue menulis file yang sama secara bersamaan, data konsisten', async () => {
    const id = 'shared'
    await labelRepository.create({ id, count: 0 })

    const base = labelRepository.update(id, { count: 1 })
    const queued = writeQueue.enqueue({
      id: 'q1',
      type: 'update',
      entityId: id,
      target: `data/label/${id}.json`,
      mutate: (current) => ({
        ...(current as { count?: number }),
        count: ((current as { count?: number })?.count ?? 0) + 2,
      }),
      timestamp: Date.now(),
    })

    await Promise.all([base, queued])

    const data = JSON.parse(await memFs.readFile(`data/label/${id}.json`))
    expect(typeof data.count).toBe('number')
    // Hasil serialisasi lock bersama: base-repository (set count=1) atau write-queue (+2 dari 0),
    // atau komposisi keduanya (1+2=3). Tidak boleh ada data rusak/corrupt.
    expect([1, 3]).toContain(data.count)
  })
})
