// Settings Types
export type Theme = 'light' | 'dark' | 'system'
export type Language = 'en' | 'id' | 'ja'
export type DateFormat = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY'
export type NumberFormat = 'ja-JP' | 'en-US' | 'id-ID'
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6 // 0 = Sunday, 1 = Monday

export interface NotifySettings {
  wallet_reminder: boolean
}

export interface Settings {
  theme: Theme
  language: Language
  base_currency: string
  date_format: DateFormat
  number_format: NumberFormat
  week_start: WeekStart
  totp_enabled: boolean
  hide_amounts: boolean
  fatal_log_telegram_enabled: boolean
  ocr_enabled: boolean
  notify: NotifySettings
  // Populated from secure storage (useSecureStorage), not the local JSON payload.
  // The local JSON payload stores '' for this field; the live value lives in encrypted at-rest storage.
  ocr_api_key: string
  ai_provider_enabled: boolean
  ai_provider_url: string
  ai_model: string
  // Populated from secure storage (useSecureStorage), not the local JSON payload.
  // The local JSON payload stores '' for this field; the live value lives in encrypted at-rest storage.
  ai_api_key: string
  // Base URL OCR (default OCR.space gratis). Tidak terhubung ke ai_provider_url.
  ocr_provider_url: string
  appVersion: string
  assetsVersion: string
  [key: string]: string | boolean | number | NotifySettings | undefined
}

export interface SettingsState {
  settings: Settings
  loading: boolean
  theme: Theme
  language: Language
  baseCurrency: string
  dateFormat: DateFormat
  numberFormat: NumberFormat
  weekStart: WeekStart
  isTotpEnabled: boolean
  isHideAmounts: boolean
  isOcrEnabled: boolean
  isAiProviderEnabled: boolean
  appVersion: string
  assetsVersion: string
}

export interface UpdateSettingsRequest {
  theme?: Theme
  language?: Language
  base_currency?: string
  date_format?: DateFormat
  number_format?: NumberFormat
  week_start?: WeekStart
  totp_enabled?: boolean
  appVersion?: string
  assetsVersion?: string
  [key: string]: string | boolean | number | undefined
}