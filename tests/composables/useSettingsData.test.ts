import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { mockFindAll } = vi.hoisted(() => ({
  mockFindAll: vi.fn().mockResolvedValue([])
}))

// useLogger level-filtering (default `info`) drops `debug`/`trace` calls, so the
// barrel mock forwards every level to its console counterpart, letting assertions
// observe them regardless of the active log level. useLogger.ts itself is untouched.
vi.mock('@/composables', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/composables')>()
  return {
    ...actual,
    useLogger: () => ({
      trace: (...args: unknown[]) => console.debug('[Kiroku]', ...args),
      debug: (...args: unknown[]) => console.debug('[Kiroku]', ...args),
      info: (...args: unknown[]) => console.info('[Kiroku]', ...args),
      warn: (...args: unknown[]) => console.warn('[Kiroku]', ...args),
      error: (...args: unknown[]) => console.error('[Kiroku]', ...args),
    })
  }
})

vi.mock('@/repository', () => ({
  accountRepository: { findAll: mockFindAll },
  categoryRepository: { findAll: mockFindAll },
  labelRepository: { findAll: mockFindAll },
  notificationRepository: { findAll: mockFindAll },
  transactionRepository: { findAll: mockFindAll },
  templateRepository: { findAll: mockFindAll },
  scheduledRepository: { findAll: mockFindAll },
  budgetRepository: { findAll: mockFindAll },
  goalRepository: { findAll: mockFindAll },
  settingRepository: { findAll: mockFindAll }
}))
vi.mock('@/stores/ui', () => ({
  useUIStore: vi.fn(() => ({ success: vi.fn(), error: vi.fn() }))
}))
vi.mock('@/locales', () => ({
  useI18n: vi.fn(() => ({ t: (k: string) => k }))
}))

import { useSettingsData } from '@/composables/useSettingsData'

let consoleSpies: ReturnType<typeof vi.spyOn>[] = []
let originalCreateObjectURL: typeof URL.createObjectURL
let originalRevokeObjectURL: typeof URL.revokeObjectURL

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  mockFindAll.mockResolvedValue([])
  for (const method of ['log', 'info', 'debug', 'warn', 'error'] as const) {
    consoleSpies.push(vi.spyOn(console, method).mockImplementation(() => {}))
  }
  originalCreateObjectURL = globalThis.URL.createObjectURL
  originalRevokeObjectURL = globalThis.URL.revokeObjectURL
  globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:fake-url')
  globalThis.URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  for (const spy of consoleSpies) {
    spy.mockRestore()
  }
  globalThis.URL.createObjectURL = originalCreateObjectURL
  globalThis.URL.revokeObjectURL = originalRevokeObjectURL
})

function consoleCalls() {
  return consoleSpies.flatMap((spy) => spy.mock.calls)
}

describe('useSettingsData tracing (get/save/update/delete)', () => {
  test('createBackup logs initiation of the get/save flow', async () => {
    const { createBackup } = useSettingsData()
    await createBackup()
    expect(consoleCalls()).toContainEqual(['[Kiroku]', '[SettingsData] Initiating backup download'])
  })

  test('createBackup traces get operations via settings store createBackup', async () => {
    const { createBackup } = useSettingsData()
    await createBackup()
    expect(consoleCalls()).toContainEqual(['[Kiroku]', '[Backup] Starting backup creation'])
    expect(consoleCalls()).toContainEqual([expect.stringContaining('[Backup] Fetching data for kind:')])
    expect(consoleCalls()).toContainEqual([expect.stringContaining('[Backup] Retrieved')])
  })

  test('createBackup traces save operation (ZIP blob creation)', async () => {
    const { createBackup } = useSettingsData()
    await createBackup()
    expect(consoleCalls()).toContainEqual([expect.stringContaining('[Backup] ZIP created successfully')])
  })

  test('createBackup logs completion message', async () => {
    const { createBackup } = useSettingsData()
    await createBackup()
    expect(consoleCalls()).toContainEqual(['[Kiroku]', expect.stringContaining('[SettingsData] Backup downloaded as')])
  })

  test('createBackup traces a get for all 10 entity kinds', async () => {
    const { createBackup } = useSettingsData()
    await createBackup()
    const kindLogs = consoleCalls().filter(
      ([arg]) => typeof arg === 'string' && (arg as string).includes('Fetching data for kind:')
    )
    expect(kindLogs.length).toBeGreaterThanOrEqual(10)
  })

  test('error path logs via console.error on failure', async () => {
    mockFindAll.mockRejectedValueOnce(new Error('db read failed'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { createBackup } = useSettingsData()
    await createBackup()
    expect(errorSpy).toHaveBeenCalledWith('[Kiroku]', expect.stringContaining('[SettingsData] Failed to create backup:'), expect.any(Error))
    errorSpy.mockRestore()
  })
})
