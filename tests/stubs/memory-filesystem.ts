import type { FileEntry } from '@/repository/types'

// In-memory implementation of the FilesystemAdapter API.
// Semua data disimpan di Map<string,string> (path -> isi file).
// Tidak menyentuh disk, tidak jaringan, tidak pakai Capacitor asli.
export class MemoryFilesystem {
  private data = new Map<string, string>()
  private failNext = new Map<string, Error>()
  private crashAfter: string | null = null
  // call counters per method, untuk crashAfter dengan posisi ke-N
  private callCount = new Map<string, number>()

  private checkFail(method: string): void {
    const err = this.failNext.get(method)
    if (err) {
      this.failNext.delete(method)
      throw err
    }
  }

  private crashNth: number | undefined

  private count(method: string): number {
    const n = (this.callCount.get(method) ?? 0) + 1
    this.callCount.set(method, n)
    return n
  }

  private checkCrash(method: string): void {
    const n = this.count(method)
    if (this.crashAfter === method && (this.crashNth === undefined || n === this.crashNth)) {
      this.crashAfter = null
      this.crashNth = undefined
      throw new Error(`[MemoryFilesystem] crash after ${method}#${n}`)
    }
  }

  async ensureDir(path: string): Promise<void> {
    this.checkFail('ensureDir')
    this.checkCrash('ensureDir')
    // direktori bersifat implisit (Map berbasis path), tidak perlu daftar
  }

  async writeFile(path: string, data: string): Promise<void> {
    this.checkFail('writeFile')
    this.data.set(path, data)
    this.checkCrash('writeFile')
  }

  async readFile(path: string): Promise<string> {
    this.checkFail('readFile')
    const data = this.data.get(path)
    if (data === undefined) {
      const err = new Error(`ENOENT: no such file '${path}'`)
      ;(err as { code?: string }).code = 'ENOENT'
      throw err
    }
    this.checkCrash('readFile')
    return data
  }

  async deleteFile(path: string): Promise<void> {
    this.checkFail('deleteFile')
    this.data.delete(path)
    this.checkCrash('deleteFile')
  }

  async fileExists(path: string): Promise<boolean> {
    this.checkFail('fileExists')
    this.checkCrash('fileExists')
    return this.data.has(path)
  }

  async readDir(path: string): Promise<FileEntry[]> {
    this.checkFail('readDir')
    const entries: FileEntry[] = []
    const prefix = path.endsWith('/') ? path : `${path}/`
    const dirs = new Set<string>()
    for (const [p, content] of this.data) {
      if (p.startsWith(prefix)) {
        const rel = p.slice(prefix.length)
        const slash = rel.indexOf('/')
        if (slash === -1) {
          entries.push({
            path: p,
            uri: '',
            name: rel,
            type: 'file',
            size: new TextEncoder().encode(content).length,
            lastModified: Date.now(),
          })
        } else {
          dirs.add(rel.slice(0, slash))
        }
      }
    }
    for (const name of dirs) {
      entries.push({
        path: `${prefix}${name}`,
        uri: '',
        name,
        type: 'directory',
        size: 0,
        lastModified: Date.now(),
      })
    }
    this.checkCrash('readDir')
    return entries
  }

  async rename(from: string, to: string): Promise<void> {
    this.checkFail('rename')
    const content = this.data.get(from)
    if (content === undefined) {
      const err = new Error(`ENOENT: no such file '${from}'`)
      ;(err as { code?: string }).code = 'ENOENT'
      throw err
    }
    this.data.set(to, content)
    this.data.delete(from)
    this.checkCrash('rename')
  }

  // ---- kontrol untuk uji (bukan bagian dari API produksi) ----

  __failNext(method: 'writeFile' | 'rename' | 'readFile', error: Error): void {
    this.failNext.set(method, error)
  }

  __crashAfter(method: string, nth = 1): void {
    this.crashAfter = method
    this.crashNth = nth
  }

  __resetCounts(): void {
    this.callCount.clear()
  }

  __resetState(): void {
    // reset kontrol kegagalan tanpa menghapus isi file (simulasi restart, data dipertahankan)
    this.failNext.clear()
    this.crashAfter = null
    this.crashNth = undefined
    this.callCount.clear()
  }

  __clear(): void {
    this.data.clear()
    this.__resetState()
  }

  __snapshot(): Map<string, string> {
    return new Map(this.data)
  }

  __restore(snapshot: Map<string, string>): void {
    this.data = new Map(snapshot)
  }
}

export function createMemoryFilesystem(): MemoryFilesystem {
  return new MemoryFilesystem()
}
