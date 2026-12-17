import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import returnUrls from '@/definitions/data/return-urls'
import type { Toast, ToastType } from '@/types'

export const useUIStore = defineStore('ui', () => {
  // sidebarOpen: true = expanded (280px rail), false = collapsed (64px rail), default false
  const sidebarOpen = ref(false)
  const toasts = ref<Toast[]>([])
  const theme = ref<'light' | 'dark' | 'system'>(
    (localStorage.getItem('theme') as 'light' | 'dark' | 'system') || 'system'
  )
  let toastId = 0

  const router = useRouter()

  // pendingReturn: janji kembali setelah add sukses. Hanya di-set secara eksplisit
  // oleh pemanggil sebelum pindah ke URL terdaftar (mis. /currencies).
  const pendingReturn = ref<{ url: string; source: string } | null>(null)

  const toggleSidebar = () => {
    sidebarOpen.value = !sidebarOpen.value
  }

  const setTheme = (newTheme: 'light' | 'dark' | 'system') => {
    theme.value = newTheme
    localStorage.setItem('theme', newTheme)
    applyTheme(newTheme)
  }

  const applyTheme = (currentTheme: 'light' | 'dark' | 'system') => {
    const root = document.documentElement
    if (currentTheme === 'system') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', currentTheme)
    }
  }

  const showToast = (type: ToastType, message: string, duration = 4000) => {
    const id = ++toastId
    toasts.value.push({ id, type, message })
    setTimeout(() => {
      toasts.value = toasts.value.filter(t => t.id !== id)
    }, duration)
  }

  const success = (message: string) => showToast('success', message)
  const error = (message: string) => showToast('error', message)
  const warning = (message: string) => showToast('warning', message)
  const info = (message: string) => showToast('info', message)

  // Initialize theme on store creation
  applyTheme(theme.value)

  /* ---------------- Pending Return (agnostic back-after-add) ---------------- */

  const setPendingReturn = (url?: string) => {
    const route = router.currentRoute.value
    pendingReturn.value = {
      url: url ?? route.fullPath,
      source: String(route.name ?? route.fullPath)
    }
  }

  const getPendingReturn = () => pendingReturn.value

  const consumePendingReturn = () => {
    const p = pendingReturn.value
    pendingReturn.value = null
    return p
  }

  const goBackOrStay = () => {
    const p = consumePendingReturn()
    if (p?.url) {
      return router.push(p.url)
    }
    // Tidak ada janji kembali → diam di halaman saat ini, tidak back buta.
    return Promise.resolve()
  }

  const isRegistered = (url: string) => {
    return (returnUrls as readonly string[]).includes(url)
  }

  // Device back (hardware back di Android). Hanya aktif pada route terdaftar.
  const initDeviceBack = () => {
    const handleBack = () => {
      const route = router.currentRoute.value
      if (!isRegistered(route.path)) return
      const p = consumePendingReturn()
      if (p?.url) {
        router.push(p.url)
        return
      }
      // Tidak ada janji → biarkan perilaku back default (keluar app / back biasa)
    }

    if (Capacitor.getPlatform() !== 'web') {
      App.addListener('backButton', handleBack)
    } else {
      window.addEventListener('popstate', handleBack)
    }
  }

  initDeviceBack()

  return {
    sidebarOpen,
    toasts,
    theme,
    toggleSidebar,
    setTheme,
    showToast,
    success,
    error,
    warning,
    info,
    pendingReturn,
    setPendingReturn,
    getPendingReturn,
    consumePendingReturn,
    goBackOrStay,
    isRegistered
  }
})