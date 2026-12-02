import { filesystem } from './filesystem'
import { withFileLock } from './file-lock'

interface RollupEntry<T> {
  data: T
  updatedAt: number
}

export class FileRollupStore<T> {
  private readonly namespace: string
  private readonly memory = new Map<string, T>()

  constructor(namespace: string) {
    this.namespace = namespace
  }

  private path(key: string): string {
    return `${this.namespace}/${key}.json`
  }

  async get(key: string): Promise<T | null> {
    const mem = this.memory.get(key)
    if (mem !== undefined) {
      return mem
    }
    const file = await this.readFile(key)
    if (file) {
      this.memory.set(key, file.data)
      return file.data
    }
    return null
  }

  async set(key: string, data: T): Promise<void> {
    await this.writeFile(key, data)
    this.memory.set(key, data)
  }

  async remove(key: string): Promise<void> {
    this.memory.delete(key)
  }

  async clear(): Promise<void> {
    this.memory.clear()
  }

  private async readFile(key: string): Promise<RollupEntry<T> | null> {
    const path = this.path(key)
    let exists = false
    try {
      exists = await filesystem.fileExists(path)
    } catch {
      exists = false
    }
    if (!exists) {
      return null
    }
    let raw: string
    try {
      raw = await filesystem.readFile(path)
    } catch {
      return null
    }
    try {
      return JSON.parse(raw) as RollupEntry<T>
    } catch {
      return null
    }
  }

  private async writeFile(key: string, data: T): Promise<void> {
    const path = this.path(key)
    await withFileLock(path, async () => {
      const dir = path.substring(0, path.lastIndexOf('/'))
      try {
        await filesystem.ensureDir(dir)
      } catch {
        // directory may already exist
      }
      await filesystem.writeFile(path, JSON.stringify({ data, updatedAt: Date.now() }))
    })
  }
}
