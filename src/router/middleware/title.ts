import { useI18n } from '@/locales'

export function titleMiddleware(to: any) {
  const { t } = useI18n()
  const title = to.meta?.title
  if (typeof title === 'string' && title) {
    document.title = t(title) ?? title
  }
}
