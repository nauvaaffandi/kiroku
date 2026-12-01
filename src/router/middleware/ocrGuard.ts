import { useSettingsStore } from '@/stores/settings'

export function ocrGuard(router: any, routes: string[]) {
  router.beforeEach((to: any, _from: any, next: any) => {
    const isGuarded = routes.some((r) => {
      const isPath = r.startsWith('/')
      return isPath ? to.path === r : to.name === r
    })
    if (!isGuarded) {
      next()
      return
    }

    const store = useSettingsStore()
    const enabled = store.isOcrEnabled
    const apiKey = (store.settings.ocr_api_key || '').trim()

    if (!enabled || !apiKey) {
      next({ path: '/settings', hash: '#ocr-toggle' })
      return
    }

    next()
  })
}
