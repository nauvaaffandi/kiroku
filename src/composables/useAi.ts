import { ref, computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useUIStore } from '@/stores/ui'
import { useI18n } from '@/locales'
import BASE_PROMPT from '@/prompts/ai-base-prompt.txt?raw'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()
const { t } = useI18n()

const MAX_ATTEMPTS = 3
const BASE_DELAY_MS = 1000 // jeda awal 1 detik
const MAX_DELAY_MS = 8000 // batas jeda 8 detik
const ENDPOINT_PATH = '/ai/complete'

interface AiState {
  loading: boolean
  error: string | null
  lastAttempt: number
  lastResponse: unknown | null
}

interface CompleteOptions {
  variables?: Record<string, string>
  onAttempt?: (attempt: number) => void
  endpointPath?: string
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function delayForAttempt(attempt: number): number {
  // Exponential backoff: 1s, 2s, 4s, 8s, ... dibatasi MAX_DELAY_MS
  return Math.min(BASE_DELAY_MS * Math.pow(2, attempt - 1), MAX_DELAY_MS)
}

function interpolate(template: string, variables?: Record<string, string>): string {
  if (!variables) return template
  return template.replace(/\{\{([^}]+)\}\}/g, (_match, key) => {
    const trimmedKey = key.trim()
    return trimmedKey in variables ? variables[trimmedKey] : _match
  })
}

function extractJson(text: string): unknown {
  // 1. Coba parse langsung
  try {
    return JSON.parse(text)
  } catch {
    // ignore
  }

  // 2. Buang markdown code fence (```json ... ``` atau ``` ... ```)
  const fenced = text.match(/```(?:json)?\s*\n([\s\S]*?)\n```/)
  if (fenced?.[1]) {
    try {
      return JSON.parse(fenced[1].trim())
    } catch {
      // ignore
    }
  }

  // 3. Ambil objek JSON pertama antara { dan }
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start !== -1 && end !== -1 && end > start) {
    try {
      return JSON.parse(text.slice(start, end + 1))
    } catch {
      // ignore
    }
  }

  throw new Error('Respons AI bukan objek JSON yang valid')
}

export function useAi() {
  const settingsStore = useSettingsStore()
  const uiStore = useUIStore()
  const state = ref<AiState>({
    loading: false,
    error: null,
    lastAttempt: 0,
    lastResponse: null
  })

  const isEnabled = computed(() => settingsStore.isAiProviderEnabled)
  const apiKey = computed(() => settingsStore.settings.ai_api_key)
  const baseUrl = computed(() => settingsStore.settings.ai_provider_url)
  const model = computed(() => settingsStore.settings.ai_model)

  const loading = computed(() => state.value.loading)
  const error = computed(() => state.value.error)
  const lastAttempt = computed(() => state.value.lastAttempt)
  const lastResponse = computed(() => state.value.lastResponse)

  function buildHeaders() {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.value}`
    }
  }

  async function complete(
    userPrompt: string,
    options?: CompleteOptions
  ): Promise<unknown> {
    logger.debug('[AI] complete input', {
      promptLength: userPrompt.length,
      endpoint: options?.endpointPath ?? ENDPOINT_PATH,
      variables: options?.variables ? Object.keys(options.variables) : []
    })

    if (!isEnabled.value) {
      const err = 'AI provider tidak diaktifkan. Aktifkan di pengaturan AI.'
      state.value.error = err
      state.value.lastAttempt = 0
      logger.error('[AI] complete error', err)
      throw new Error(err)
    }
    if (!apiKey.value) {
      const err = 'AI API key belum diatur. Isi di pengaturan AI Provider.'
      state.value.error = err
      state.value.lastAttempt = 0
      logger.error('[AI] complete error', err)
      throw new Error(err)
    }
    if (!baseUrl.value) {
      const err = 'AI provider URL belum diatur. Isi di pengaturan AI Provider.'
      state.value.error = err
      state.value.lastAttempt = 0
      logger.error('[AI] complete error', err)
      throw new Error(err)
    }

    const endpointPath = options?.endpointPath ?? ENDPOINT_PATH
    const variablesPrompt = interpolate(userPrompt, options?.variables)

    state.value.loading = true
    state.value.error = null
    state.value.lastAttempt = 0

    const body = {
      model: model.value || null,
      messages: [
        { role: 'system', content: BASE_PROMPT.trim() },
        { role: 'user', content: variablesPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2
    }

    let lastError: unknown = null

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      state.value.lastAttempt = attempt
      options?.onAttempt?.(attempt)

      logger.trace(`[AI] attempt ${attempt}/${MAX_ATTEMPTS}`)

      try {
        const res = await fetch(`${baseUrl.value}${endpointPath}`, {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify(body)
        })
        logger.debug(`[AI] attempt ${attempt} response status`, res.status)

        if (!res.ok) {
          const errText = await res.text()
          const err = `AI provider merespons ${res.status}: ${errText}`
          lastError = new Error(err)
          state.value.error = err
          logger.error(`[AI] attempt ${attempt} error`, err)
          uiStore.error(t('settings.aiFailed', { attempt, max: MAX_ATTEMPTS, msg: err }))
          if (attempt < MAX_ATTEMPTS) {
            await sleep(delayForAttempt(attempt))
            continue
          }
          break
        }

        const data = await res.json()
        logger.debug(`[AI] attempt ${attempt} response data`, data)

        // Ambil konten teks dari respons OpenAI-compatible
        let content = ''
        if (data?.choices?.[0]?.message?.content) {
          content = data.choices[0].message.content
        } else if (typeof data === 'string') {
          content = data
        } else if (data?.content) {
          content = data.content
        } else {
          content = JSON.stringify(data)
        }

        const parsed = extractJson(content)
        state.value.lastResponse = parsed
        state.value.loading = false
        state.value.error = null
        state.value.lastAttempt = 0
        logger.info('[AI] complete success', parsed)
        return parsed
      } catch (e: any) {
        const msg = e instanceof Error ? e.message : 'Unknown error'
        lastError = e
        state.value.error = msg
        logger.error(`[AI] attempt ${attempt} exception`, msg)
        uiStore.error(t('settings.aiFailed', { attempt, max: MAX_ATTEMPTS, msg }))
        if (attempt < MAX_ATTEMPTS) {
          await sleep(delayForAttempt(attempt))
          continue
        }
        break
      } finally {
        if (attempt === MAX_ATTEMPTS) {
          state.value.loading = false
        }
      }
    }

    state.value.loading = false
    state.value.lastAttempt = 0
    const finalMsg = lastError instanceof Error ? lastError.message : 'AI gagal setelah semua percobaan'
    logger.error('[AI] complete failed all attempts', finalMsg)
    throw new Error(finalMsg)
  }

  async function completeJson(
    userPrompt: string,
    options?: CompleteOptions
  ): Promise<Record<string, unknown>> {
    const result = await complete(userPrompt, options)
    if (result && typeof result === 'object' && !Array.isArray(result)) {
      return result as Record<string, unknown>
    }
    throw new Error('Hasil AI bukan objek JSON')
  }

  function reset(): void {
    state.value.loading = false
    state.value.error = null
    state.value.lastAttempt = 0
    state.value.lastResponse = null
    logger.info('[AI] reset')
  }

  return {
    isEnabled,
    apiKey,
    baseUrl,
    model,
    loading,
    error,
    lastAttempt,
    lastResponse,
    MAX_ATTEMPTS,
    complete,
    completeJson,
    extractJson,
    reset
  }
}
