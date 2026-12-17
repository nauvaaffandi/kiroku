import { isDev } from '@/utils/env'
import telegramConfig from '@/definitions/credentials/telegram'
import { useOnline } from '@/composables/useOnline'

type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error'

const LEVEL_ORDER: Record<LogLevel, number> = {
  trace: 0,
  debug: 1,
  info: 2,
  warn: 3,
  error: 4,
}

function resolveMinLevel(): LogLevel {
  const envLevel = import.meta.env.VITE_LOG_LEVEL as LogLevel | undefined
  if (envLevel && envLevel in LEVEL_ORDER) {
    return envLevel
  }
  if (isDev()) {
    return 'trace'
  }
  return 'info'
}

const MIN_LEVEL = resolveMinLevel()

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[MIN_LEVEL]
}

function createLogger() {
  const trace = (...args: unknown[]): void => {
    if (!shouldLog('trace')) return
    console.trace('[Kiroku]', ...args)
  }

  const debug = (...args: unknown[]): void => {
    if (!shouldLog('debug')) return
    console.debug('[Kiroku]', ...args)
  }

  const info = (...args: unknown[]): void => {
    if (!shouldLog('info')) return
    console.info('[Kiroku]', ...args)
  }

  const warn = (...args: unknown[]): void => {
    if (!shouldLog('warn')) return
    console.warn('[Kiroku]', ...args)
  }

  const error = (...args: unknown[]): void => {
    if (!shouldLog('error')) return
    console.error('[Kiroku]', ...args)
  }

  const fatal = (...args: unknown[]): void => {
    const message = formatFatal(args)
    alert('[Kiroku] FATAL\n' + message)
    sendTelegramFatal(message).catch(() => undefined)
  }

  return { trace, debug, info, warn, error, fatal }
}

function formatFatal(args: unknown[]): string {
  return args
    .map((arg) => {
      if (arg instanceof Error) {
        return `${arg.name}: ${arg.message}\n${arg.stack ?? ''}`
      }
      return String(arg)
    })
    .join('\n')
}

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10)
}

async function sendTelegramFatal(text: string): Promise<void> {
  let enabled = false
  try {
    const { useSettingsStore } = await import('@/stores/settings')
    enabled = useSettingsStore().isFatalLogTelegramEnabled
  } catch {
    enabled = false
  }
  if (!enabled) {
    return
  }

  const { check } = useOnline()
  if (!(await check())) {
    return
  }

  const { token, chat_id } = telegramConfig
  if (!token || !chat_id) {
    return
  }

  const url = `https://api.telegram.org/bot${token}/sendMessage`
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    [`log-fatal-${todayStamp()}`]: '1',
  }

  const body = JSON.stringify({
    chat_id,
    text: `[Kiroku] FATAL\n${text}`,
    disable_web_page_preview: true,
  })

  const res = await fetch(url, { method: 'POST', headers, body })
  if (!res.ok) {
    throw new Error(`telegram ${res.status}`)
  }
}

export function useLogger() {
  return createLogger()
}

export type { LogLevel }
