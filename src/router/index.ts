import { createRouter, createWebHistory } from 'vue-router'
import { titleMiddleware } from './middleware/title'
import { routes } from '@/routes/routes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

router.beforeEach((to) => {
  titleMiddleware(to)
})

export default router
