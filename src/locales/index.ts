import en from './language/en'
import ja from './language/ja'
import id from './language/id'
import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

type Locale = 'en' | 'ja' | 'id'

interface LocaleMessages {
  common: typeof en.common
  nav: typeof en.nav
  dashboard: typeof en.dashboard
  transactions: typeof en.transactions
  accounts: typeof en.accounts
  categories: typeof en.categories
  budgets: typeof en.budgets
  reports: typeof en.reports
  settings: typeof en.settings
  notifications: typeof en.notifications
  balanceStatistics: typeof en.balanceStatistics
  calendar: typeof en.calendar
  outlook: typeof en.outlook
  scheduled: typeof en.scheduled
  colorPicker: typeof en.colorPicker
}

const locales: Record<Locale, LocaleMessages> = { en, ja, id }

const SUPPORTED_LOCALES: Locale[] = ['en', 'ja', 'id']

function getInitialLocale(): Locale {
  const stored = localStorage.getItem('locale') as Locale | null
  if (stored && SUPPORTED_LOCALES.includes(stored)) {
    return stored
  }
  const browserLang = navigator.language.slice(0, 2) as Locale
  if (SUPPORTED_LOCALES.includes(browserLang)) {
    return browserLang
  }
  return 'en'
}

function applyLocale(locale: Locale) {
  document.documentElement.lang = locale
  localStorage.setItem('locale', locale)
}

export const currentLocale = ref<Locale>(getInitialLocale())

export function t(key: string, params?: Record<string, string | number>): string {
  const keys = key.split('.')
  let result: unknown = locales[currentLocale.value]

  for (const k of keys) {
    if (result && typeof result === 'object' && k in result) {
      result = (result as Record<string, unknown>)[k]
    } else {
      let fallback: unknown = locales.en
      for (const fk of keys) {
        if (fallback && typeof fallback === 'object' && fk in fallback) {
          fallback = (fallback as Record<string, unknown>)[fk]
        } else {
          console.warn(`[i18n] Missing translation key: ${key}`)
          return key
        }
      }
      result = fallback
      break
    }
  }

  if (typeof result !== 'string') {
    console.warn(`[i18n] Translation key not a string: ${key}`)
    return key
  }

  if (params) {
    let str = result
    // double-brace first: {{count}} -> value
    str = str.replace(/\{\{(\w+)\}\}/g, (_, k) => String(params[k] ?? ''))
    // single-brace backward compatibility: {month} -> value
    str = str.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ''))
    return str
  }

  return result
}

export const useI18nStore = defineStore('i18n', () => {
  function setLocale(locale: Locale) {
    if (!SUPPORTED_LOCALES.includes(locale)) {
      console.warn(`[i18n] Unsupported locale: ${locale}`)
      return
    }
    currentLocale.value = locale
    applyLocale(locale)
  }

  const availableLocales = computed(() =>
    SUPPORTED_LOCALES.map(l => ({
      code: l,
      name: l === 'en' ? 'English' : l === 'ja' ? '日本語' : 'Bahasa Indonesia'
    }))
  )

  applyLocale(currentLocale.value)

  return { currentLocale, t, setLocale, availableLocales }
})

export function useI18n() {
  const store = useI18nStore()
  return { t: store.t, locale: store.currentLocale, setLocale: store.setLocale }
}

applyLocale(currentLocale.value)

export type { Locale }
export { SUPPORTED_LOCALES }