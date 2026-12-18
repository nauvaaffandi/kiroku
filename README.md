# 記録 (Kiroku)

Offline-first personal finance tracker. Single user, many accounts and currencies. Mobile-first PWA / Capacitor Android app with local JSON only — **no backend**.

[![Vue 3](https://img.shields.io/badge/Vue-3-%234FC08D?style=for-the-badge&logo=vue.js)](https://vuejs.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-%2338BDF8?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com)
[![Capacitor Android](https://img.shields.io/badge/Capacitor-Android-%2325D366?style=for-the-badge&logo=capacitor)](https://capacitorjs.com)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

---

## Table of Contents

1. [What is Kiroku?](#what-is-kiroku)
2. [Stack](#stack)
3. [Architecture](#architecture)
4. [Settings](#settings)
5. [OCR & AI Provider Settings](#ocr--ai-provider-settings)
6. [API Keys & At-Rest Encryption](#api-keys--at-rest-encryption)
7. [Commands](#commands)
8. [Android / Capacitor Build](#android--capacitor-build)
9. [Known Gaps & Limitations](#known-gaps--limitations)
10. [Contributing](#contributing)
11. [License](#license)

---

## What is Kiroku?

**Kiroku (記録 — "Record" or "Log" in Japanese)** is a privacy-first, offline-capable personal finance tracker. Your financial records never leave your device: data lives in local JSON files, not on a server.

- Single user, many accounts and multiple currencies.
- Mobile-first PWA / Capacitor Android app. App shell is a centered column (max 480px).
- Offline-first by design: no network request is required to record a transaction or view accounts.
- No third-party statistics, no mandatory SaaS dependencies.
- Every user-facing string is internationalized across English (`en`), Japanese (`ja`), and Indonesian (`id`).

---

## Stack

All commands run from the repo root (there is no `frontend/` or `backend/` directory).

| Layer | Technology |
|---|---|
| UI framework | Vue 3 (`<script setup lang="ts">`) |
| State | Pinia stores |
| Routing | Vue Router |
| Styling | Tailwind CSS v4, consumed only via `<style scoped>` blocks with `@reference "tailwindcss";` and `@apply` |
| Build / dev server | Vite |
| Type check | `vue-tsc` (part of `npm run build`) |
| Local storage | Capacitor + `@capacitor/filesystem`, local JSON (`src/repository/`), offline-first |
| Icons | `@lucide/vue` |
| Dates | `dayjs` |
| Charts | `echarts` / `vue-echarts` |
| Export | `jszip` |
| Maps | `leaflet` |
| Native shell | `@capacitor/android` (Capacitor Android app) |
| i18n | Custom Pinia-based store (`src/locales/language/`, `useI18n()`), locales `en.ts`, `ja.ts`, `id.ts` |
| Definitions | Static domain reference data (`src/definitions/map/`, `src/definitions/data/`): account icon map, color palettes, master currency list |

See `package.json` for exact versions.

---

## Architecture

There is **no backend**. Data reads and writes go through composables → `src/repository/` → `BaseRepository` → `filesystem` → local JSON at `data/{kind}/`. Do not hard-code a host and do not expect `/api/v1` endpoints.

Data layer (`src/repository/`):
- Entity kinds: `account`, `category`, `currency`, `label`, `notification`, `transaction`, `template`, `scheduled`, `budget`, `goal`, `setting`, `cache`.
- Each entity stores `id`, `kind`, `payload` (JSON), `updated_at`, and `deleted` (soft-delete flag).
- Queries filter `deleted = 0` unless the feature is trash or restore.

State:
- Pinia stores in `src/stores/` own reactive state; components call composables (`src/composables/`), composables call `src/repository/` (local storage).
- Settings live as one `setting` row (`id: 'settings'`, kind `setting`) whose `payload` is JSON shaped by `Settings` in `src/types/settings.ts`.

Code conventions (from `AGENTS.md`):
- UI strings go through i18n (`en`, `ja`, `id`); every new key added to all three locale files.
- Tailwind only via `<style scoped>` `@reference "tailwindcss";` + `@apply`; semantic class names in templates.
- Files at most 400 lines; split files over 500 lines into small reusable functions/files.
- Every `get` / `save` / `update` / `delete` logs via `useLogger()` (input payload, response data, errors). Never log secrets, PINs, or raw auth tokens.
- `.env` is never opened or committed.

---

## Settings

Managed by `useSettingsStore` (`src/stores/settings.ts`) with defaults in `defaultSettings`.

Theme is applied via `data-theme` on `<html>` through `useSettingsStore` / `useUIStore`; never manipulate `data-theme` directly elsewhere. Amounts are routed through `src/utils/amountDisplay.ts` so the hide-amounts setting stays effective; dates use `dayjs` respecting `date_format` and `week_start`.

---

## OCR & AI Provider Settings

Two setting groups rendered by `SettingsOCRAISection.vue` (`src/views/settings/components/SettingsOCRAISection.vue`), each with its own toggle:

**OCR & Receipt Scanning** (`settings.ocrTitle` / i18n keys `settings.ocr*`):
1. `ocr_enabled` — toggle ("Enable OCR receipt scanning")
2. `ocr_api_key` — password input ("OCR API key"), disabled when OCR off

**AI Provider** (`settings.aiTitle` / i18n keys `settings.ai*`):
3. `ai_provider_enabled` — toggle ("Enable AI provider")
4. `ai_provider_url` — URL input ("AI provider URL"), disabled when AI off
5. `ai_model` — text input ("AI model"), disabled when AI off
6. `ai_api_key` — password input ("AI API key"), disabled when AI off

Warning banner (`settings.aiLocalOnlyWarning`, key `aiLocalOnlyWarning`):

> Stored locally only. No backend configured. OCR/AI calls not wired.

All values are stored as JSON `payload` in local JSON via `src/repository/`; API key fields (`ocr_api_key`, `ai_api_key`) are routed to secure storage (section 6), so local JSON stores `''` for them after migration.

Offline-only note: no network request is wired for OCR or AI calls. `ocr_api_key` and `ai_api_key` are stored locally only. Actual OCR/AI provider integration requires a backend/network layer that does not exist in this repository.

---

## API Keys & At-Rest Encryption

`SECURE_KEYS = ['ocr_api_key', 'ai_api_key']` (`src/composables/useSecureStorage.ts`).

- `ocr_api_key` and `ai_api_key` are stored via `capacitor-secure-storage-plugin` (Android EncryptedSharedPreferences / Keystore-backed), **not** plaintext in local JSON.
- `migratePlaintextKeys()` moves any existing plaintext API keys from the local JSON `setting` payload into secure storage, then redacts them in local JSON to `''`. Keys whose secure write failed are intentionally left in local JSON plaintext so they are not lost.
- On load, secure storage wins over the (possibly redacted/empty) local JSON value.
- Backups (`createBackup()`) include every entity kind including `setting`, but **exclude API keys** — after a restore, the user must re-enter `ocr_api_key` and `ai_api_key`.

**Production prerequisite:** `capacitor-secure-storage-plugin` is declared in `package.json` (`^0.14.2`) and IS installed in `node_modules` at `^0.14.2`.

`capacitor.config.ts` declares `plugins: { SecureStoragePlugin: {} }`.

---

## Commands

Run all commands from the repo root:

```bash
# Dev server (Vite, host: true, port 5173)
npm run dev

# Production build: vue-tsc type-check + vite build
npm run build

# Preview production build locally
npm run preview

```

`npm run build` is also the type-check (`bunx vue-tsc && bunx vite build`).

---

## Android / Capacitor Build

Native shell: Capacitor Android (`@capacitor/android` ^8.6.2).

`capacitor.config.ts`:
- `appId: 'app.kiroku.finance'`
- `appName: 'Kiroku'`
- `webDir: 'dist'`
- `plugins: { SecureStoragePlugin: {} }`
- `server.url: 'http://localhost:5173'`, `cleartext: true` — local Android testing only (cleartext dev server)

Build flow:

```bash
# Build web assets
npm run build

# Sync web assets into the Android native project
npx cap sync android

# Build the debug APK
./gradlew assembleDebug
```

CI:
- `.github/workflows/build-production.yml` — release trigger; Bun, Java 21, Android SDK; `bun install`, `bun run build`, `npx cap copy android`, `./gradlew assembleProductionDebug`, uploads `kiroku.apk`.
- `.github/workflows/build-development.yml` — `workflow_dispatch` / push to `main`; `VITE_DEV=true`, `CAPACITOR_DEV=true`; builds and uploads `kiroku-dev.apk`.
- `.github/workflows/publish-update.yml` — release / `workflow_dispatch`; builds `dist/`, signs the bundle, and commits it plus `latest.json` manifest to `updates/` on GitHub Pages.

---

## Self-Hosted Live Update (Capawesome)

Kiroku integrates `@capawesome/capacitor-live-update` (v8.10.0) with a self-hosted update server that lives in `updates/` and publishes to GitHub Pages.

- **Infrastructure:** `updates/` — bundles, signing keygen, manifest. See `updates/README.md`.
- **Frontend integration:** `src/composables/useLiveUpdate.ts` + `SettingsUpdateSection`. `capacitor.config.ts` configures `LiveUpdate` (`appId`, `publicKey`, `defaultChannel: 'production'`, `readyTimeout: 10000`, `autoUpdateStrategy: 'none'`) when `VITE_LIVE_UPDATE_PUBLIC_KEY` is set.
- **App lifecycle:** `main.ts` calls `useLiveUpdate().init()` on native once the app is ready (stops the plugin rollback timer).
- **Update channel:** `production`. Manual "Check for updates" / "Apply update" in Settings.
- **Code signing:** bundles are signed with SHA256withRSA. Private key lives only in GitHub Secret `LIVE_UPDATE_SIGNING_PRIVATE_KEY`; public key is embedded in the app.
- **Publishing:** `.github/workflows/publish-update.yml` builds `dist/`, zips it, signs it, and commits the bundle plus `latest.json` manifest to `updates/` on GitHub Pages. Triggered on release or `workflow_dispatch`. Development builds (`CAPACITOR_DEV=true`) never point at the production update server.

### Release procedure

1. Tag and create a GitHub release (e.g. `v1.0.1`).
2. `publish-update.yml` runs: builds, zips `dist/`, signs, commits to the `production` channel on GitHub Pages.
3. Installed clients detect the new bundle on the next update check and can apply it from Settings.

Required GitHub Secrets: `LIVE_UPDATE_SIGNING_PRIVATE_KEY`, `LIVE_UPDATE_PUBLIC_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.

---

## Known Gaps & Limitations

- **Secure storage: real package installed.** `capacitor-secure-storage-plugin` is installed at `^0.14.2`. Production Android at-rest encryption requires `npx cap sync android` + `./gradlew assembleDebug` (native rebuild).
- **Backups exclude API keys.** `createBackup()` zips all entity kinds including `setting`, but API keys live in secure storage and are not included; re-enter them after restore.
- **No `start.sh`.** Previously referenced PM2 + cloudflared wrapper; it does not exist. Do not reference it.
- **Cleartext dev server.** `capacitor.config.ts` `server.url` uses cleartext HTTP on a private LAN address for local Android testing only.

---

## Contributing

Contributions, bug reports, and pull requests are welcome. All changes must adhere to `AGENTS.md` (i18n `en`/`ja`/`id`, Tailwind via `<style scoped>` `@reference "tailwindcss";` + `@apply` semantic classes, offline-first local JSON only, no backend, `.env` never opened or committed, `useLogger()` on data operations, max 400 lines per file, small diffs).

## License

Distributed under the **MIT License**. See `LICENSE` for more information.
