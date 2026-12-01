import { createRouter, createWebHistory } from 'vue-router'
import { titleMiddleware } from './middleware/title'
import { ocrGuard } from './middleware/ocrGuard'
import { aiGuard } from './middleware/aiGuard'
import { routes } from './routes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

titleMiddleware(router)
ocrGuard(router, ['/transactions/scan'])
aiGuard(router, ['/transactions/scan'])

export default router
