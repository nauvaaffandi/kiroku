// Environment helpers.
// isDev():  true during local dev / VITE_DEV=true
// isProd(): true during production build / VITE_DEV=false or unset
//
// Use these in `if` guards so intent is explicit: code only runs in dev or prod.

export function isDev(): boolean {
  return import.meta.env.VITE_DEV === 'true'
}

export function isProd(): boolean {
  return !isDev()
}
