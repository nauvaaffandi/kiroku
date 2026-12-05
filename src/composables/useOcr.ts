import { ref, computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import type { AINormalizationResult } from '@/types'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

interface OcrScanResponse {
  ParsedResults?: Array<{
    ParsedText?: string
    ErrorMessage?: string
    ErrorDetails?: string
  }>
  OCRExitCode?: number
  IsErroredOnProcessing?: boolean
  ErrorMessage?: string
}

interface OcrState {
  loading: boolean
  error: string | null
  lastJob: { parsedText: string; language: string } | null
  lastDraft: AINormalizationResult | null
}

const OCR_LANGUAGE_MAP: Record<string, string> = {
  en: 'eng',
  id: 'id',
  ja: 'jpn',
}

export function useOcr() {
  const settingsStore = useSettingsStore()
  const state = ref<OcrState>({
    loading: false,
    error: null,
    lastJob: null,
    lastDraft: null
  })

  const isEnabled = computed(() => settingsStore.isOcrEnabled)
  const apiKey = computed(() => settingsStore.settings.ocr_api_key)
  const baseUrl = computed(() => settingsStore.settings.ocr_provider_url || 'https://api.ocr.space')

  const loading = computed(() => state.value.loading)
  const error = computed(() => state.value.error)
  const lastJob = computed(() => state.value.lastJob)
  const lastDraft = computed(() => state.value.lastDraft)

  async function scan(
    imageBase64: string,
    language?: string
  ): Promise<{ parsedText: string }> {
    logger.debug('[OCR] scan input', {
      imageBase64Length: imageBase64.length,
      language
    })

    if (!isEnabled.value) {
      const err = 'OCR tidak diaktifkan. Aktifkan di pengaturan OCR.'
      state.value.error = err
      logger.error('[OCR] scan error', err)
      throw new Error(err)
    }
    if (!apiKey.value) {
      const err = 'OCR API key belum diatur. Isi di pengaturan OCR.'
      state.value.error = err
      logger.error('[OCR] scan error', err)
      throw new Error(err)
    }

    state.value.loading = true
    state.value.error = null

    const ocrLanguage = language ?? OCR_LANGUAGE_MAP[settingsStore.settings.language as string] ?? 'eng'
    const formData = new FormData()
    formData.append('base64Image', imageBase64)
    formData.append('language', ocrLanguage)
    formData.append('OCREngine', '2')
    formData.append('isOverlayRequired', 'false')

    try {
      const res = await fetch(`${baseUrl.value}/parse/image`, {
        method: 'POST',
        headers: {
          apikey: apiKey.value
        },
        body: formData
      })
      logger.debug('[OCR] scan response status', res.status)

      if (!res.ok) {
        const errText = await res.text()
        const err = `OCR scan gagal (${res.status}): ${errText}`
        state.value.error = err
        logger.error('[OCR] scan error', err)
        throw new Error(err)
      }

      const data: OcrScanResponse = await res.json()
      logger.debug('[OCR] scan response data', data)

      if (data.IsErroredOnProcessing || data.OCRExitCode !== 0) {
        const err = data.ErrorMessage ?? 'OCR space memproses dengan kesalahan'
        state.value.error = err
        logger.error('[OCR] scan error', err)
        throw new Error(err)
      }

      const parsedText = data.ParsedResults?.[0]?.ParsedText ?? ''
      if (!parsedText) {
        const err = 'OCR tidak menemukan teks pada gambar'
        state.value.error = err
        logger.error('[OCR] scan error', err)
        throw new Error(err)
      }

      const draft = parseOcrText(parsedText)
      state.value.lastJob = { parsedText, language: ocrLanguage }
      state.value.lastDraft = draft as AINormalizationResult
      state.value.loading = false

      logger.info('[OCR] scan success', { parsedTextLength: parsedText.length, draft })
      return { parsedText }
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : 'Unknown error'
      state.value.error = msg
      state.value.loading = false
      logger.error('[OCR] scan exception', msg)
      throw e
    }
  }

  function parseOcrText(ocrText: string): Partial<AINormalizationResult> {
    logger.debug('[OCR] parseOcrText input', { ocrTextLength: ocrText.length })

    const draft: Partial<AINormalizationResult> = {}

    const dateMatch =
      ocrText.match(/\d{4}-\d{2}-\d{2}/) ?? ocrText.match(/\d{2}\/\d{2}\/\d{4}/)
    if (dateMatch) draft.date_time = dateMatch[0]

    const amountMatch = ocrText.match(
      /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d+[.,]\d{2})/
    )
    if (amountMatch) {
      const raw = amountMatch[0].replace(/,/g, '.').replace(/\./g, '')
      const amt = parseFloat(raw)
      if (!isNaN(amt)) draft.amount = amt
    }

    const lines = ocrText.split('\n').map(l => l.trim()).filter(l => l.length > 0)
    if (lines.length > 0) draft.payee_payer = lines[0]

    logger.debug('[OCR] parseOcrText result', draft)
    return draft
  }

  function setDraft(draft: Partial<AINormalizationResult>): void {
    state.value.lastDraft = draft as AINormalizationResult
    logger.debug('[OCR] setDraft', draft)
  }

  function reset(): void {
    state.value.loading = false
    state.value.error = null
    state.value.lastJob = null
    state.value.lastDraft = null
    logger.debug('[OCR] reset')
  }

  return {
    isEnabled,
    apiKey,
    baseUrl,
    loading,
    error,
    lastJob,
    lastDraft,
    scan,
    parseOcrText,
    setDraft,
    reset
  }
}
