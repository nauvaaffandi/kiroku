import { computed } from 'vue'

const ENDPOINT = 'https://clients3.google.com/generate_204'
const TIMEOUT_MS = 8000
const CACHE_MS = 30000

let lastChecked = 0
const cached = { value: true as boolean }

async function checkOnce(): Promise<boolean> {
	const controller = new AbortController()
	const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
	try {
		const res = await fetch(ENDPOINT, {
			method: 'GET',
			signal: controller.signal,
			cache: 'no-cache',
		})
		clearTimeout(timeout)
		return res.status === 204 || res.ok
	} catch {
		clearTimeout(timeout)
		return false
	}
}

export function useOnline() {
	const isOnline = computed(() => cached.value)

	const check = async (): Promise<boolean> => {
		const now = Date.now()
		if (now - lastChecked < CACHE_MS) {
			return cached.value
		}
		lastChecked = now
		cached.value = await checkOnce()
		return cached.value
	}

	return { isOnline, check }
}
