export function titleMiddleware(router: any) {
  router.beforeEach((to: any, _from: any, next: any) => {
    const title = to.meta?.title
    if (typeof title === 'string' && title) {
      document.title = title
    }
    next()
  })
}
