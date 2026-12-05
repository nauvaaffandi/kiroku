import { describe, test, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useI18nStore } from '@/locales'

describe('i18n double-brace interpolation ({{param}})', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  test('interpolates {{name}} double-brace parameter in categories.subcategoriesTitle', () => {
    const i18n = useI18nStore()
    i18n.setLocale('en')
    const result = i18n.t('categories.subcategoriesTitle', { name: 'Food' })
    expect(result).toBe('Subcategories of Food')
  })

  test('interpolates multiple double-brace parameters in common.page (en)', () => {
    const i18n = useI18nStore()
    i18n.setLocale('en')
    const result = i18n.t('common.page', { current: 1, total: 10 })
    expect(result).toBe('Page 1 of 10')
  })

  test('interpolates multiple double-brace parameters in common.page (id)', () => {
    const i18n = useI18nStore()
    i18n.setLocale('id')
    const result = i18n.t('common.page', { current: 3, total: 10 })
    // In id.ts: page is 'Halaman {{current}} dari {{total}}'
    expect(result).toBe('Halaman 3 dari 10')
  })

  test('interpolates multiple double-brace parameters in common.page (ja)', () => {
    const i18n = useI18nStore()
    i18n.setLocale('ja')
    const result = i18n.t('common.page', { current: 42, total: 10 })
    // In ja.ts: page is '{{current}} / {{total}} ページ'
    expect(result).toBe('42 / 10 ページ')
  })

  test('interpolates {{name}} double-brace parameter in categories.subcategoriesTitle (ja)', () => {
    const i18n = useI18nStore()
    i18n.setLocale('ja')
    const result = i18n.t('categories.subcategoriesTitle', { name: 'Food' })
    // In ja.ts: subcategoriesTitle is '子カテゴリの {{name}}'
    expect(result).toBe('子カテゴリの Food')
  })

  test('supports single-brace {param} backward-compatibility', () => {
    const i18n = useI18nStore()
    i18n.setLocale('en')
    const result = i18n.t('calendar.monthTitle', { month: 'November', year: 2026 })
    expect(result).toBe('November 2026')
  })

  test('supports single-brace {param} backward-compatibility (ja)', () => {
    const i18n = useI18nStore()
    i18n.setLocale('ja')
    const result = i18n.t('calendar.monthTitle', { month: 'November', year: 2026 })
    // In ja.ts: monthTitle is '{year}年 {month}月'
    expect(result).toBe('2026年 November月')
  })
})
