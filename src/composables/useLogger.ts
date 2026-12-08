import { isDev } from '@/utils/env'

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
    alert('[Kiroku] FATAL\n' + args.map(String).join(' '))
  }

  return { trace, debug, info, warn, error, fatal }
}

export function useLogger() {
  return createLogger()
}

export type { LogLevel }
