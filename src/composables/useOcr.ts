import { ref, computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import type { ReceiptJob, AINormalizationResult, CreateReceiptJobReq } from '@/types'

const OCR_BASE_PATH = '/ocr'

interface OcrScanResponse {
  job_id: string
  status: string
  stage: string
}

interface OcrState {
  loading: boolean
  error: string | null
  currentJobId: string | null
  lastJob: ReceiptJob | null
  lastDraft: AINormalizationResult | null
}

export function useOcr() {
  const settingsStore = useSettingsStore()
  const state = ref<OcrState>({
    loading: false,
    error: null,
    currentJobId: null,
    lastJob: null,
    lastDraft: null
  })

  const isEnabled = computed(() => settingsStore.isOcrEnabled)
  const apiKey = computed(() => settingsStore.settings.ocr_api_key)
  const baseUrl = computed(() => settingsStore.settings.ai_provider_url)

  const loading = computed(() => state.value.loading)
  const error = computed(() => state.value.error)
  const currentJobId = computed(() => state.value.currentJobId)
  const lastJob = computed(() => state.value.lastJob)
  const lastDraft = computed(() => state.value.lastDraft)

  function authHeaders() {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.value}`
    }
  }

  async function scan(
    imageBase64: string,
    originalSize: number,
    compressedSize: number
  ): Promise<ReceiptJob> {
    console.log('[OCR] scan input', {
      originalSize,
      compressedSize,
      imageBase64Length: imageBase64.length
    })

    if (!isEnabled.value) {
      const err = 'OCR tidak diaktifkan. Aktifkan di pengaturan OCR & AI.'
      state.value.error = err
      console.log('[OCR] scan error', err)
      throw new Error(err)
    }
    if (!apiKey.value) {
      const err = 'OCR API key belum diatur. Isi di pengaturan OCR & AI.'
      state.value.error = err
      console.log('[OCR] scan error', err)
      throw new Error(err)
    }
    if (!baseUrl.value) {
      const err = 'AI provider URL belum diatur. Isi di pengaturan AI Provider.'
      state.value.error = err
      console.log('[OCR] scan error', err)
      throw new Error(err)
    }

    state.value.loading = true
    state.value.error = null

    const payload: CreateReceiptJobReq = {
      image_base64: imageBase64,
      original_size: originalSize,
      compressed_size: compressedSize
    }

    try {
      const res = await fetch(`${baseUrl.value}${OCR_BASE_PATH}/scan`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      })
      console.log('[OCR] scan response status', res.status)

      if (!res.ok) {
        const errText = await res.text()
        const err = `OCR scan gagal (${res.status}): ${errText}`
        state.value.error = err
        console.log('[OCR] scan error', err)
        throw new Error(err)
      }

      const data: OcrScanResponse = await res.json()
      console.log('[OCR] scan response data', data)

      const job: ReceiptJob = {
        id: data.job_id,
        user_id: '',
        status: data.status as ReceiptJob['status'],
        stage: data.stage,
        original_size: originalSize,
        compressed_size: compressedSize,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      state.value.currentJobId = job.id
      state.value.lastJob = job
      state.value.loading = false

      return job
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : 'Unknown error'
      state.value.error = msg
      state.value.loading = false
      console.log('[OCR] scan exception', msg)
      throw e
    } finally {
      state.value.loading = false
    }
  }

  async function getStatus(jobId: string): Promise<ReceiptJob> {
    console.log('[OCR] getStatus input', { jobId })

    if (!baseUrl.value) {
      const err = 'AI provider URL belum diatur.'
      state.value.error = err
      console.log('[OCR] getStatus error', err)
      throw new Error(err)
    }

    try {
      const res = await fetch(`${baseUrl.value}${OCR_BASE_PATH}/job/${jobId}`, {
        method: 'GET',
        headers: authHeaders()
      })
      console.log('[OCR] getStatus response status', res.status)

      if (!res.ok) {
        const errText = await res.text()
        const err = `Gagal ambil status job (${res.status}): ${errText}`
        state.value.error = err
        console.log('[OCR] getStatus error', err)
        throw new Error(err)
      }

      const data: ReceiptJob = await res.json()
      console.log('[OCR] getStatus response data', data)

      state.value.lastJob = data
      if (data.status === 'draft_ready' || data.status === 'failed' || data.status === 'cancelled') {
        state.value.currentJobId = null
      }

      return data
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : 'Unknown error'
      state.value.error = msg
      state.value.loading = false
      console.log('[OCR] getStatus exception', msg)
      throw e
    }
  }

  async function poll(
    jobId: string,
    onEvent?: (job: ReceiptJob) => void,
    options?: { intervalMs?: number; maxAttempts?: number }
  ): Promise<ReceiptJob> {
    const intervalMs = options?.intervalMs ?? 2000
    const maxAttempts = options?.maxAttempts ?? 30
    let attempts = 0

    console.log('[OCR] poll start', { jobId, intervalMs, maxAttempts })

    while (attempts < maxAttempts) {
      attempts += 1
      const job = await getStatus(jobId)
      onEvent?.(job)

      if (job.status === 'draft_ready' || job.status === 'failed' || job.status === 'cancelled') {
        console.log('[OCR] poll complete', { jobId, status: job.status, attempts })
        return job
      }

      await new Promise(resolve => setTimeout(resolve, intervalMs))
    }

    const err = `OCR job melebihi batas polling (${maxAttempts} kali percobaan)`
    state.value.error = err
    console.log('[OCR] poll timeout', err)
    throw new Error(err)
  }

  async function cancel(jobId: string): Promise<void> {
    console.log('[OCR] cancel input', { jobId })

    if (!baseUrl.value) {
      const err = 'AI provider URL belum diatur.'
      state.value.error = err
      console.log('[OCR] cancel error', err)
      throw new Error(err)
    }

    try {
      const res = await fetch(`${baseUrl.value}${OCR_BASE_PATH}/job/${jobId}/cancel`, {
        method: 'POST',
        headers: authHeaders()
      })
      console.log('[OCR] cancel response status', res.status)

      if (!res.ok) {
        const errText = await res.text()
        const err = `Gagal batalkan job (${res.status}): ${errText}`
        state.value.error = err
        console.log('[OCR] cancel error', err)
        throw new Error(err)
      }

      state.value.currentJobId = null
      console.log('[OCR] cancel success', { jobId })
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : 'Unknown error'
      state.value.error = msg
      console.log('[OCR] cancel exception', msg)
      throw e
    }
  }

  function parseOcrText(ocrText: string): Partial<AINormalizationResult> {
    console.log('[OCR] parseOcrText input', { ocrTextLength: ocrText.length })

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

    console.log('[OCR] parseOcrText result', draft)
    return draft
  }

  function setDraft(draft: Partial<AINormalizationResult>): void {
    state.value.lastDraft = draft as AINormalizationResult
    console.log('[OCR] setDraft', draft)
  }

  function reset(): void {
    state.value.loading = false
    state.value.error = null
    state.value.currentJobId = null
    state.value.lastJob = null
    state.value.lastDraft = null
    console.log('[OCR] reset')
  }

  return {
    isEnabled,
    apiKey,
    baseUrl,
    loading,
    error,
    currentJobId,
    lastJob,
    lastDraft,
    scan,
    getStatus,
    poll,
    cancel,
    parseOcrText,
    setDraft,
    reset
  }
}
