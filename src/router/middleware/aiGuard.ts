import { useSettingsStore } from '@/stores/settings'

export function aiGuard(router: any, routes: string[]) {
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
    const enabled = store.isAiProviderEnabled
    const providerUrl = (store.settings.ai_provider_url || '').trim()
    const model = (store.settings.ai_model || '').trim()
    const apiKey = (store.settings.ai_api_key || '').trim()

    if (!enabled || !providerUrl || !model || !apiKey) {
      next({ path: '/settings', hash: '#ai-toggle' })
      return
    }

    next()
  })
}
