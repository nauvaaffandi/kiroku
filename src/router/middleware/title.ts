import { useI18n } from '@/locales'

export function titleMiddleware(router: any) {
  router.beforeEach((to: any, _from: any, next: any) => {
    const { t } = useI18n()
    const title = to.meta?.title
    if (typeof title === 'string' && title) {
      document.title = t(title) ?? title
    }
    next()
  })
}
