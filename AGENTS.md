# AGENTS.md

Instructions for AI coding agents working on Kiroku (記録), a self-hosted personal finance tracker. Humans: see [README.md](./README.md).

Read this file fully before changing anything. For any UI work, also read [DESIGN.md](./DESIGN.md).

## 1. Non-negotiable rules

1. **Styling: Tailwind first, and only through the `<style>` tag.** Start every component style block with `@reference "tailwindcss";`, then write normal CSS rules whose declarations use `@apply`. **Never write raw CSS pseudo-classes (`:hover`, `:focus`, `:focus-visible`, `:disabled`, `:last-child`, `:first-child`, `:nth-child`, `:not()`, `::placeholder`, `::before`, `::after`, `::selection`, `::marker`, etc.) in plain CSS.** The `:active` pseudo-class selector is permitted when its declaration block uses `@apply`. Always express state/positional styling through Tailwind variants via `@apply` (`hover:`, `focus-visible:`, `disabled:`, `last:`, `placeholder-...`, `group-hover:`, etc.). See [section 3](#3-styling-rule-tailwind-via-style-tag).
2. **UI follows DESIGN.md.** Do not invent colors, radii, spacing, shadows or CSS variable names. If DESIGN.md has no answer, pick the closest existing token and say so in your summary.
3. **Never open `.env`.** Read `.env.example` only. Never print, log or commit secrets, tokens, PINs, `data/`, `*.db*` or tunnel URLs.
4. **Keep diffs small.** Do the task asked. No unrelated refactors, renames, or reformatting. Reusable domain-agnostic logic/components may be extracted into shared layers (`src/components/ui/`, `src/components/shared/`, `src/composables/`, `src/utils/`) only when the same pattern already exists in **2+ consumers** or is clearly duplicated across features; never for single use or “for later”.
5. **Strict 4-tier UI Component Hierarchy.** Every AI agent MUST strictly follow the 4-tier UI hierarchy ([section 4](#strict-ui-component-hierarchy-4-tier-rule)): Level 1 `components/ui/` (primitives), Level 2 `components/shared/` (cross-domain), Level 3 `widgets/` (pure composite plug-and-play blocks), Level 4 `views/{domain}/components/` (feature-specific internals). Dumping domain-specific CRUD internals into `widgets/` or mixing primitives into feature views is strictly prohibited.
6. **Every user-facing string goes through i18n.** No hard-coded UI text. Add every new translation key to all locale files in `src/locales/language/*.ts`, then run `bun run i18n:missing` and `bun run i18n:inconsistent` to verify no key is missing or inconsistent.
7. **Verify before claiming done** (see [section 6](#6-definition-of-done)).
8. **YAGNI first, then domain-agnostic reuse.** Keep code modular, at most 400 lines per file; split files over 500 lines into small reusable functions/files used elsewhere. Locale data files in `src/locales/language/*.ts` are exempt from this limit. Extract logic or UI into shared layers only after it is duplicated in **2+ consumers** or spans multiple domains. No abstractions for single use, no “for later” configuration.
9. **Git workflow (wajib).** Commit hanya dilakukan jika user secara eksplisit meminta commit dalam task saat ini. AI dilarang meminta izin commit, AI tidak boleh mengajukan atau menyarankan commit. Izin commit hanya berlaku untuk task saat ini dan tidak berlaku ke task berikutnya — commit tidak boleh dibahas di task selanjutnya. Dilarang menggunakan `git add -A`; gunakan `git add <file>` spesifik per file yang dikerjakan. Dilarang `git push` dengan alasan apapun. Jika working tree mengandung banyak topik, pecah commit per topik (satu commit = satu topik/fitur). Dalam setiap laporan, dilarang menyebutkan commit yang belum dilakukan.

10. **AI is prohibited from mentioning version control.** AI is strictly prohibited from mentioning the words "git", "commit", "push", "pull", "branch", "merge", "working tree", "working tree not committed", or any version control terminology in any report or response. Only the user may type version control-related words. AI only executes user requests and reports the results only, without discussing anything about version control.

11. **Be a lazy coder/model; avoid unnecessary comments.** Never over-add comments that only restate or explain what the code plainly does. Use comments only when genuinely necessary, such as JSDoc, non-obvious logic, or intentional workarounds. Prefer clear, self-documenting code over explanation comments.

12. **Only do what the user/prompt instructs; nothing else.** Execute exactly what the prompt or user commands and do not perform any other action outside the instruction. This is a mandatory rule regardless of model, reason, or situation.

13. **No self-validation / no claiming done.** You are forbidden to say "selesai", "done", "correct", or claim validation is complete. Only the user may validate and decide. This is strictly prohibited regardless of model, reason, or situation.

## 2. Project snapshot

| Part       | Stack                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- |
| frontend   | Vue 3 + `<script setup lang="ts">`, Vite, Pinia, Vue Router, Tailwind CSS v4, ECharts   |
| storage    | Capacitor + `@capacitor/filesystem`, local JSON (`src/repository/`), offline-first |

Single user, many accounts and currencies. Mobile-first PWA / Capacitor Android app: the app shell is a centered column (max 480px). There is **no backend** — data lives in local JSON only.

### Commands

```bash
# frontend (run from repo root) — WAJIB pakai Bun, JANGAN npm
# npm tidak akan menyentuh bun.lock dan akan merusak sinkronisasi lock file.
bun run dev
bun run build        # vue-tsc + vite build, this is the type-check
```

Android CI: `.github/workflows/build-production.yml` (release), `build-development.yml` (`workflow_dispatch` / push `main`), dan `publish-update.yml` (live update bundles). Semua pakai Bun, Java 21, dan Android SDK; build dengan `bun run build`, salin aset web dengan `npx cap copy android`, dan assemble dengan `./gradlew`.

## 3. Styling rule: Tailwind via style tag

Tailwind is used **only** from the component's `<style scoped>` block, through `@apply`. The first line of the block is always `@reference "tailwindcss";`.

```vue
<template>
  <section class="hero">
    <h1 class="hero-title">{{ t('dashboard.title') }}</h1>
  </section>
</template>

<style scoped>
@reference "tailwindcss";

.hero {
  @apply m-auto flex max-w-md flex-col gap-4 px-4 py-6 bg-[var(--bg-card)];
}

.hero-title {
  @apply text-xl font-semibold tracking-tight text-[var(--text-primary)];
}
</style>
```

### Rules

- **Class names in the template are semantic** (`.hero`, `.stat`, `.row-amount`). Do not put utility classes (`flex`, `px-4`, `dark:bg-zinc-900`) in `class="..."`.
- **Use `@apply` for anything Tailwind can express**: layout, flex/grid, spacing, sizing, typography, radius, borders, transitions, states (`hover:`, `focus-visible:`, `disabled:`), responsive prefixes (`md:`).
- **Ban raw pseudo-classes.** `:hover`, `:focus`, `:focus-visible`, `:disabled`, `:active`, `:last-child`, `:first-child`, `:nth-child`, `:not()`, `::placeholder`, `::before`, `::after`, `::selection`, `::marker`, etc. are forbidden inside `<style scoped>`. Use the corresponding Tailwind variant through `@apply` instead (`hover:bg-[var(--bg-hover)]`, `focus-visible:ring-2`, `disabled:cursor-not-allowed`, `last:border-b-0`, `placeholder-[var(--text-muted)]`, etc.).
- **Plain CSS is allowed only for what `@apply` cannot do**: `@keyframes`, `env(safe-area-inset-*)`, `clip-path`, complex selectors. Keep it in the same style block, next to the rule that needs it.
- **Always `<style scoped>`.** Global styles belong in `src/assets/main.css` and need a reason.
- **Never** write `@import "tailwindcss"` inside a component. `main.css` already does it once.
- **State via semantic classes:** `:class="{ active: isActive }"` in the template, `.item.active { @apply ... }` in the style block.
- **Arbitrary values are fine** when no utility exists: `@apply w-[7.5rem]`. Prefer scale values first.

### Contoh konversi CSS polos → `@apply` (wajib)

Dilarang menulis `color: var(--*)`, `background-color: var(--*)`, `border-color: var(--*)` secara langsung. Pakai arbitrary-value variant Tailwind:

| CSS polos (DILARANG) | `@apply` (WAJIB) |
|---|---|
| `background-color: var(--bg-card);` | `@apply bg-[var(--bg-card)];` |
| `color: var(--text-primary);` | `@apply text-[var(--text-primary)];` |
| `border-color: var(--border-primary);` | `@apply border-[var(--border-primary)];` |
| `background-color: var(--bg-hover);` + `:hover` | `@apply hover:bg-[var(--bg-hover)];` |
| `color: var(--text-primary);` + `:hover` | `@apply hover:text-[var(--text-primary)];` |
| `cursor: not-allowed;` + `:disabled` | `@apply disabled:cursor-not-allowed;` |
| `border-bottom: none;` + `:last-child` | `@apply last:border-b-0;` |
| `color: var(--text-muted);` + `::placeholder` | `@apply placeholder-[var(--text-muted)];` |
| `ring-color: var(--accent);` + `:focus-visible` | `@apply focus-visible:ring-[var(--accent)];` |
| `outline-color: var(--border-focus);` + `:focus` | `@apply focus-visible:outline-[var(--border-focus)];` |

Varian Tailwind mendukung arbitrary-value langsung: `hover:bg-[var(--*)]`, `focus-visible:ring-[var(--*)]`, `disabled:bg-[var(--*)]`, `last:border-[var(--*)]`, `placeholder-text-[var(--*)]`, dst.

### Scope caveat: what `@reference "tailwindcss"` can see

`@reference "tailwindcss"` loads **stock Tailwind only**. It does not load `src/assets/main.css`, so inside `@apply`:

- Project `@theme` tokens (`bg-primary`, `text-danger`, etc.) are **not** available. Use explicit CSS variable arbitrary-value syntax: `bg-[var(--bg-card)]`, `text-[var(--text-primary)]`, `border-[var(--border-primary)]`, `rounded-[var(--radius)]`.
- The custom `dark` variant from `main.css` is **not** available. Use Tailwind's built-in `dark:` variant directly in `@apply` for dark-mode styling.
- Stock utilities are available, including the stock palette (`zinc-*`, `emerald-*`, etc.). Prefer explicit semantic CSS variable utilities such as `bg-[var(--bg-card)]` and `text-[var(--text-primary)]` over palette classes for color.
- **Stock utilities for layout, positioning, sizing, and visual states (`fixed`, `top-0`, `left-0`, `w-screen`, `h-[100dvh]`, `z-[500]`, `outline-none`, `box-border`, `opacity-100`, `scale-100`, `animate-none`, dst.) juga tersedia via `@apply`. Gunakan `@apply` untuk properti ini, jangan tulis raw CSS.**

### Dark mode

Use Tailwind's built-in `dark:` variant for dark-mode styling. Apply it directly through `@apply` inside the component's `<style scoped>` block.

```css
.hero {
  @apply bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100;
}

.hero-title {
  @apply text-zinc-900 dark:text-zinc-100;
}

**Wajib `dark:` eksplisit di setiap component.** Setiap `<style scoped>` component yang menyatakan warna, background, border, shadow, atau tekstur harus mencantumkan pasangan `dark:<utility>` untuk masing-masing properti yang berefek visual. Jika properti tidak berubah antara light dan dark, tetap tulis `dark:` dengan nilai identik untuk menegaskan sengaja tidak berubah. Dilarang mengandalkan hanya `var(--*)` tanpa nilai `dark:` eksplisit. Peraturan ini berlaku untuk semua level component (Level 1 ui, Level 2 shared/layout, Level 3 widgets, Level 4 view components).

## 4. Frontend conventions

- **Component shape:** `<template>`, then `<script setup lang="ts">`, then `<style scoped>`. Use typed `defineProps` / `defineEmits`.
- **Folders:**
  - `views/` — route-level pages. Feature-specific subcomponents belong in `views/{domain}/components/` (colocation).
  - `components/ui/` — base UI controls and primitives (dumb, domain-agnostic). Has `index.ts` barrel.
  - `components/shared/` — shared cross-domain components used across 2+ features with app context (e.g., AmountDisplay, DateFilterBar, ColorPicker).
  - `components/layout/` — layout-related shell components (SidebarNav, AppHeader).
  - `components/charts/` — reusable chart components.
  - `components/icons/` — icon components.
  - `components/forms/` — generic reusable form controls.
  - `src/widgets/` — self-contained, standalone composite UI blocks (plug-and-play overview applets, e.g. Dashboard summary, recent transaction cards, budget progress). NEVER for domain CRUD internals or single-view subcomponents. Each widget folder has an `index.ts` entry point. Barrel at `src/widgets/index.ts`.
  - `src/definitions/` — static domain definitions that are **not** repository data: `map/` (account icon map, color palettes) and `data/` (master currency list). Read-only reference data used by components/composables.
  - `src/stores/` — Pinia setup stores. Components call stores; stores call composables or `src/repository/`.
  - `src/repository/` — local JSON via Capacitor `@capacitor/filesystem`. `entities/` holds repository functions per entity kind; `core/` holds filesystem, cache, journal, atomic-write, manifest, schedule-month-dirs, cleanup, seed. Offline-first data layer.
  - `src/composables/` — reusable composables + `index.ts` barrel.
  - `src/types/` — TypeScript types + `index.ts`.
  - `src/utils/` — utility functions used across features.
  - `src/bootstrap/` — one-time boot scripts that run once when `main.ts` loads (seed, cleanup, manifest manager, new-month check, scheduled payment, etc). One shot at app boot, not every render. No reload drama.
  - `src/locales/` — `language/` folder with `en.ts`, `ja.ts`, `id.ts` + `index.ts` barrel (custom Pinia-based i18n store, `useI18n()`).

### Strict UI Component Hierarchy (4-Tier Rule)

All AI agents must strictly categorize every component into one of these 4 tiers. Violations (e.g. creating domain-specific CRUD components inside `widgets/` or dumping feature internals into global `components/`) are forbidden.

| Level | Directory | Scope & Nature | Dependencies & Knowledge | Examples |
|---|---|---|---|---|
| **Level 1: Base Primitives** | `src/components/ui/` | 100% dumb, domain-agnostic UI controls. Zero knowledge of finance domain. | Generic props & standard events only. Never imports stores, domain composables, or entity types. | `BaseButton`, `BaseInput`, `BaseModal`, `Badge`, `SkeletonRow`, `FilterBar`. |
| **Level 2: Shared Cross-Domain** | `src/components/shared/` | Reusable across 2+ distinct feature domains. Understands app context but independent of single entity. | Can format money, dates, or handle global app UI, but not bound to single CRUD domain. | `AmountDisplay`, `DateFilterBar`, `ThemeToggle`, `ColorPicker`. |
| **Level 3: Pure Composite Widgets** | `src/widgets/` | Self-contained, standalone composite UI blocks/mini-applets. | Location-agnostic pure composites; plug-and-play blocks that can be placed anywhere. Assembles domain data into a high-level summary. | `SummaryWidget`, `RecentTransactionsWidget`, `SpendingTrendChartsWidget`, `BudgetProgressWidget`. |
| **Level 4: Feature-Specific Internals** | `src/views/{domain}/components/` | Tightly coupled to one domain/page. Private to that feature. | Uses domain repository, composables, or stores directly. | `TransactionTable`, `TransactionRow`, `AccountFormModal`, `ReceiptReviewCard`. |

#### Component Placement Decision Tree (Evaluate in order):
1. **Does this component have zero knowledge of finance or app business logic?**
   - ➔ **Yes**: Put in `src/components/ui/`.
2. **Is it used across 2+ domain features with app context?**
   - ➔ **Yes**: Put in `src/components/shared/`.
3. **Is it a standalone, plug-and-play composite block for Dashboard/Overview?**
   - ➔ **Yes**: Put in `src/widgets/`.
4. **Is it an internal subcomponent of a specific feature/page (tables, modals, rows, forms)?**
   - ➔ **Yes**: Put in `src/views/{domain}/components/` (Colocation). **NEVER put single-domain CRUD tables, rows, or modals in `src/widgets/`.**
- **Repository infrastructure (`src/repository/`):**
  - `index.ts` — barrel export (core, crud, entities, queue)
  - `types.ts` — `EntityKind`, `FileEntry`, `Filter`, `RepositoryConfig`, `WriteOperation`, `JournalEntry`, `CacheEntry`
  - `core/` — `filesystem` (Capacitor `Filesystem` wrapper, `Directory.Data`), `cache` (MemoryCache + CacheRegistry), `journal` (crash-recovery log), `atomic-write` (two-phase commit via journal), `manifest` (manifest.json), `schedule-month-dirs` (daily `transaction/{y}/{m}/{d}.json`), `cleanup` (startup recovery), `seed` (init `data/{kind}` dirs)
  - `crud/base.ts` — `BaseRepository<T>` (findById, findAll, create, update, soft-delete, count; in-memory cache + per-file locks)
  - `entities/` — one repository per `EntityKind` extending `BaseRepository`; `transaction.repository.ts` overrides to store daily arrays with in-memory id→path index
  - `queue/write-queue.ts` — `WriteQueue` (serialize writes per target file; not yet wired into BaseRepository)
  - **Flow:** Component → composable (`src/composables/use*.ts`) → entity repository → `BaseRepository` → `filesystem` → local JSON at `data/{kind}/`. Components and views may call composables directly, or wrap a repository instance with `useRepositoryProxy`.
  - **Soft delete:** `deleted: true` + `deletedAt`; filtered out on all reads unless trash/restore
  - **Logging:** use `useLogger()` from `@/composables` for all data-flow tracing (see [Section 5](#5-logging)). Never raw `console.log`. Applies to both the repository layer and its composable wrapper.
  - **Repository wrapper pattern:** use `useRepositoryProxy<T>(repo, entity)` from `src/composables/useRepositoryProxy.ts` to wrap any repository instance. The Proxy:
    - logs at the start and end (success/error) of every method automatically via `useLogger()` (no per-method registration needed),
    - triggers `useUIStore().error()` **only when an operation throws** — never on success,
    - translates user-facing messages with `useI18n().t('repository.error.fetch', { entity })`,
    - re-throws the error after logging and notifying so callers can still handle it.
    - Example: `const accountRepo = useRepositoryProxy(accountRepository, 'account')`
- **Imports:** use the `@/` alias for `src/`.
- **No barrel self-imports inside `src/composables/` and `src/repository/`:** File di dalam scope `src/composables/**/*.ts` dan `src/repository/**/*` dilarang mengimpor dari barrel `@/composables` atau `@/repository`. Gunakan impor eksplisit ke file target, contoh: `from '@/composables/useLogger'`, `from '@/composables/useAmount'`, `from '@/repository/core/filesystem'`. Eksepsi: impor dari luar scope (`@/stores`, `@/types`, `@/utils`, `@/locales`) boleh tetap lewat barrel jika ada. File di luar kedua scope (`views/`, `widgets/`, `components/`) boleh mengimpor lewat barrel `@/composables` karena merupakan consumer satu arah.
- **State:** Pinia stores in `src/stores/`. Components call stores; stores call composables or `src/repository/`. Components may also use `useRepositoryProxy` to access repository directly.
- **i18n:** use `const { t } = useI18n()` from `@/locales`. Add every new translation key to all locale files in `src/locales/language/*.ts`, then run `bun run i18n:missing` and `bun run i18n:inconsistent` to verify no key is missing or inconsistent.
- **Icons:** use `@lucide/vue` first (already a dependency) for new icons. Custom icons are allowed in `src/components/icons/*.vue` and should accept the `size` prop; `color` and `stroke` are optional where applicable. Do not introduce inline `<svg>` blocks. Emoji are reserved for user-selected category and account icons, never UI chrome.
- **Utilities:** prefer `@vueuse` (already a dependency) for reusable utility composition (debounce, pagination, throttling, etc.) before writing custom composables. Check `@vueuse/core` exports first; only add a custom composable when `@vueuse` cannot cover the need.
- **Money:** format values with `Intl.NumberFormat` using the user's number-format settings. Route displayed amounts through `utils/amountDisplay` so the **hide amounts** setting remains effective. Right-align monetary values and use tabular numerals.
- **Dates:** use `dayjs`. Respect the `date_format` and `week_start` settings.
- **Theme:** read and update theme state through `useSettingsStore` / `useUIStore`. Never manipulate `data-theme` directly elsewhere.
- **Storage:** entities are soft-deleted (`deleted = true`). Queries must filter `deleted = false` unless the feature is about trash or restore.
- **Accessibility:** use semantic `<button>` and `<a>` elements, provide accessible labels for icon-only buttons, maintain visible `:focus-visible` states, ensure touch targets are at least 44px, and never rely on color alone to distinguish income from expenses.
- **Logging:** Full frontend, no complex logging level. Always use `useLogger()` from `@/composables` for all data flow operations. Every **get**, **save**, **update**, and **delete** process MUST log input payload, response data, and errors. Never log secrets, PINs, or raw auth tokens.

## 5. Logging

All data-flow tracing goes through `useLogger()` from `@/composables` (`src/composables/useLogger.ts`). Never use raw `console.log()`.

- **API:** `useLogger()` returns `{ trace, debug, info, warn, error, fatal }`, each `(...args: unknown[]): void`.
- **Level filter:** `trace | debug | info | warn | error`. Minimum level comes from env `VITE_LOG_LEVEL`; default `info` (`trace` when `VITE_DEV=true`). Lower levels than the minimum are silently dropped.
- **Wajib log:** input payload, response data, dan errors di awal dan akhir setiap operasi **get**, **save**, **update**, dan **delete** — di layer repository dan di wrapper composable (`useRepositoryProxy`).
- **Dilarang:** log secrets, PINs, token, `data/`, `*.db*`, atau tunnel URLs.
- **Imports:** file di dalam `src/composables/**` dan `src/repository/**` impor eksplisit ke `@/composables/useLogger`, bukan lewat barrel `@/composables` (lihat aturan no barrel self-import di Section 4).

## 6. Definition of done

- **Kriteria penyelesaian tugas ditentukan oleh user untuk setiap task.** Jangan menetapkan kriteria sendiri, mengasumsikan tugas selesai, atau menyatakan tugas selesai kecuali user menetapkan kriteria tersebut dan hasilnya telah diverifikasi.
- **Pre-commit verification:** `bun run build` **hanya dijalankan ketika user secara eksplisit meminta commit**. Jika build gagal, jangan lakukan commit dan laporkan kegagalan beserta detailnya.
- Untuk kriteria yang user berikan, laporkan hasil verifikasi dan kendala yang ditemukan tanpa mengubahnya menjadi asumsi bahwa tugas selesai.
- UI change: checked in **light and dark**, at 360px width, with long text (Japanese and Indonesian strings are longer or wider than English), and with the hide-amounts setting on.
- Setiap UI change: setiap component yang diubah harus memiliki setidaknya satu utilitas `dark:` eksplisit di `<style scoped>`. Audit `dark:` dilakukan sebagai bukti penyesuaian mode gelap.
- New strings exist in `src/locales/language/*.ts` and `bun run i18n:missing` / `bun run i18n:inconsistent` pass with no errors.
- Styling follows section 3 and uses only tokens from DESIGN.md.
- Your summary lists what changed, what you could not verify, and any known gap you hit.

## 7. Code formatting

All JavaScript/TypeScript/Vue files follow these formatting rules:
- **Tabs**, tab width 4 (no spaces for indentation).
- **No semicolons** at end of statements.
- **Single quotes** for strings.
- **Quote props** use single quotes, JavaScript side only (`{ 'key': value }`).
- **Trailing comma: yes** in multi-line objects, arrays, and function parameters.
- **Bracket spacing: true** (`{ foo: bar }` with spaces inside braces).
- Aturan mutlak output saya sendiri (bukan library/third-party formatting): `useTabs: true`, `tabWidth: 4`, `semi: false`, `singleQuote: true`, `quoteProps: 'consistent-as-needed'`, `trailingComma: 'all'`, `bracketSpacing: true`.

## 8. Saluran Utuh dari `.config/opencode/AGENTS.md`

# AGENTS.md

MUST OBEY AGENTS.md!!

MUST OBEY ANY COMMAND!!

MUST PRIORITIZE THE MAIN TASK GIVEN!!

NO INITIATIVE TO MAKE GIT COMMIT!! ONLY ALLOWED EACH TIME USER REQUESTS!! (THIS PROMPT COMES FROM AI AGENT SO DO NOT RELY ON CHAT HISTORY FOR GIT!!) GIT IS ABSOLUTE MUST BE ASKED AGAIN FOR GIT COMMIT!!

FOR ANY REASON MUST NOT OPEN OR EDIT FILE `.env` !! MUST!! FOR OPTION I ALREADY PROVIDED OPTION `.env.example` WHICH VAR IS SAME BUT CONTENT IS STILL EMPTY AND CAN BE YOUR REFERENCE!!!

FORBIDDEN TO HALLUCINATE, FORBIDDEN TO TAKE INITIATIVE WITHOUT APPROVAL!! MUST OBEY ABSOLUTE COMMAND!!

LATEST PROMPT OR HISTORY IS ABSOLUTE COMMAND!!

USER IS VERY ANGRY. RESPOND IN POLITE AND REFINED LANGUAGE.

IF WRONG, APOLOGIZE AND STOP DISCUSSING YOUR OWN MISTAKE ONLY.

DO NOT ASSUME YOU UNDERSTAND USER CONTEXT, CONDITION, OR WHAT USER WANTS. THAT IS THE MOST HATED ATTITUDE.

FORBIDDEN TO GIVE SUGGESTIONS THAT ARE NOT COMMANDS. EXAMPLE: "if you want I can ***" — THIS IS FORBIDDEN, NO TOLERANCE. DO NOT USE SENTENCES WITH NUANCE OF OFFERING SUGGESTIONS OR RECOMMENDATIONS. WRITE EXACT USER COMMANDS ONLY. DO NOT ASSUME RECOMMENDATIONS OR SUGGESTIONS ARE NEEDED.

## Git Usage Guidelines

- Commit according to the topic currently in working tree.
- Use `git add` / `git commit` according to topic currently in working tree.
- Do not force many topics in 1 commit.
- Commit message must be in English.
- In commit message always use format with prefix: `<prefix>(<scope>): <description>`
- Allowed prefixes: fix, feat, style, docs, perf, refactor, test, build, ci, chore, revert, hotfix, init, deps, release, config, security, i18n, a11y, ui, types

Examples:

- `feat(auth): add login endpoint`
- `fix(ui): resolve navbar overflow on mobile`
- `docs(readme): update installation steps`

### Git Permission Rules

- Do not recklessly do dangerous git commands without approval.
- Forbidden to do `git add` / `git commit` without direct permission from user.
- If user gives permission, permission is only valid once.
- If there is another `git add` / `git commit`, there must be new permission/command from user.

### Git Discussion Rule

- Forbidden to discuss git unless user commands it.
- Permission from that command is only valid as the latest prompt.

### Communication Rule

- Forbidden to say "menunggu perintah Anda" or similar phrases that can be assumed by user as recommendations. Strictly forbidden.

### Absolute Rules

- Do not act like telling something like "* file changes in working tree not committed". It is trash command, disturbing and annoying because already violated rule "agent is tools" not decision-making tool.

## 9. Perintah Tunggal dan Larangan Pembicaraan Commit

1. **Gabungkan perintah verifikasi dan tes menjadi satu perintah (kecuali version control).** Saat menjalankan proses verifikasi (contoh `bun run build`, pemeriksaan tipe TypeScript, `bun run i18n:missing`, dan `bun run i18n:inconsistent`) atau banyak tes sekaligus (contoh `run find:*`, `i18n:*`, `css:*`), susun dalam satu perintah tunggal dengan `&&`, jangan dipisah per baris. Contoh: `bun run build && bun run i18n:missing && bun run i18n:inconsistent`.

Operasi version control (`git add`, `git commit`, `git push`) harus dijalankan dalam perintah terpisah, jangan digabungkan dengan verifikasi atau tes.

2. **Gabungkan operasi tambah dan simpan dalam satu perintah.** Jika dilakukan, operasi penambahan dan penyimpanan perubahan dilakukan dalam satu perintah tunggal, tidak dipisah.

3. **Larangan ekstrem pembicaraan commit.** Di kondisi apapun, dilarang secara total membahas commit. Fokus murni pada kode saja. Dilarang membahas topik terkait commit dengan alasan apa pun. Alasan apa pun tidak akan diterima oleh user.

## Global Agent Guard

Read and strictly follow:
`~/.config/opencode/agent-guard/AGENTS.md`

These global restrictions supplement project-specific instructions.
Project instructions may be stricter but must never weaken these restrictions.

## 11. Absolute Task Isolation & Authorization

1. Every user message that introduces a new task creates a
   completely independent authorization scope.

2. Authorization is strictly limited to the exact task in
   which it was explicitly granted.

3. Authorization from previous tasks MUST NEVER be inherited,
   remembered, inferred, or reused.

4. Completing a task does not grant authorization for any
   additional operation.

5. A new task immediately invalidates every authorization
   granted in previous tasks.

6. Only an explicit instruction in the CURRENT user message
   can grant authorization for a restricted operation.

7. References to previous instructions, previous tasks,
   previous approvals, or previous agent actions do not
   constitute authorization.

8. When the current task does not explicitly authorize a
   restricted operation, the operation is forbidden.

9. Never initiate, suggest, request approval for, or attempt
   a restricted operation without current-task authorization.

10. When a task is complete, report only the work performed
    and its verification results. Do not initiate additional
    operations.