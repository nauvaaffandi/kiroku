// Generates an RSA key pair for Capawesome Live Update code signing.
// Usage:   bun run src/signing/keygen.ts   (development)
//          (run once, store PRIVATE KEY in GitHub Secrets only)
//
// Output:
//   updates/keys/private.pem  -> GitHub Secret LIVE_UPDATE_SIGNING_PRIVATE_KEY (never commit)
//   updates/keys/public.pem   -> Capacitor config LIVE_UPDATE_PUBLIC_KEY (safe to commit)

import { generateKeyPairSync } from 'node:crypto'
import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import path from 'node:path'

const KEYS_DIR = path.resolve(process.cwd(), 'keys')
const PRIVATE_PATH = path.join(KEYS_DIR, 'private.pem')
const PUBLIC_PATH = path.join(KEYS_DIR, 'public.pem')

const KEY_BITS = 2048

function main() {
  mkdirSync(KEYS_DIR, { recursive: true })

  if (existsSync(PRIVATE_PATH) || existsSync(PUBLIC_PATH)) {
    console.error('[keygen] key pair already exists. Remove updates/keys/* to regenerate.')
    process.exit(1)
  }

  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: KEY_BITS,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  })

  writeFileSync(PRIVATE_PATH, privateKey, { mode: 0o600 })
  writeFileSync(PUBLIC_PATH, publicKey, { mode: 0o644 })

  console.log('[keygen] RSA key pair generated')
  console.log(`[keygen] private key: ${PRIVATE_PATH}  (chmod 600, add to GitHub Secret LIVE_UPDATE_SIGNING_PRIVATE_KEY)`)
  console.log(`[keygen] public key:  ${PUBLIC_PATH}  (add to Capacitor config / VITE_LIVE_UPDATE_PUBLIC_KEY)`)
}

main()
