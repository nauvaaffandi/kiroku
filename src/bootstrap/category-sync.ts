// One-time boot script: seed + sync default categories from definitions to repo.
// Runs once when main.ts loads. Definition is the absolute source of truth for
// isDefault categories, but respects the userEdited flag — categories the user
// has customized are never overwritten.
import { DEFAULT_CATEGORIES, type DefaultCategory } from '@/definitions/data/categories'
import { categoryRepository } from '@/repository/entities/category.repository'
import type { Category } from '@/types'
import { useLogger } from '@/composables/useLogger'

const logger = useLogger()

export interface CategorySyncResult {
  created: number
  updated: number
  skipped: number
  unresolved: number
  errors: string[]
}

function matchKey(name: string, parentName: string | null): string {
  return `${name}::${parentName ?? ''}`
}

function toRepoInput(def: DefaultCategory, parentId: string | null): Omit<Category, 'id' | 'children'> {
  return {
    name: def.name,
    parent_id: parentId,
    parent_name: def.parentName ?? null,
    icon: def.icon,
    color: def.color,
    nature: def.nature,
    sort_order: 0,
    depth: def.parentName ? 1 : 0,
    path: def.name,
    archived: !def.show,
    isDefault: true,
    userEdited: false,
  }
}

export async function syncDefaultCategories(): Promise<CategorySyncResult> {
  const result: CategorySyncResult = { created: 0, updated: 0, skipped: 0, unresolved: 0, errors: [] }

  logger.info('[CategorySync] start')

  const repoCats = await categoryRepository.findAll()
  logger.debug('[CategorySync] repo categories loaded', { count: repoCats.length })

  // Index existing repo categories by name + parent_name for lookup
  const repoIndex = new Map<string, Category>()
  for (const c of repoCats) {
    repoIndex.set(matchKey(c.name, c.parent_name), c)
  }

  // name -> id map built as we create/resolve categories (for parent resolution)
  const resolvedIds = new Map<string, string>()

  const defaults = DEFAULT_CATEGORIES.filter(d => d.isDefault)

  // Multi-pass to handle nested parent resolution
  const maxPasses = 10
  let remaining = [...defaults]
  let pass = 0

  while (remaining.length > 0 && pass < maxPasses) {
    pass++
    const stillRemaining: DefaultCategory[] = []

    for (const def of remaining) {
      const key = matchKey(def.name, def.parentName)
      const existing = repoIndex.get(key)

      // Resolve parent_id
      let parentId: string | null = null
      if (def.parentName) {
        parentId = resolvedIds.get(def.parentName) ?? null
        if (!parentId) {
          // Parent not resolved yet — defer to next pass
          stillRemaining.push(def)
          continue
        }
      }

      if (!existing) {
        // Create new default category
        try {
          const id = await categoryRepository.create({
            id: crypto.randomUUID(),
            ...toRepoInput(def, parentId),
          } as Category)
          resolvedIds.set(def.name, id)
          result.created++
          logger.debug('[CategorySync] created', { name: def.name, parentName: def.parentName })
        } catch (e) {
          result.errors.push(`create ${def.name}: ${e instanceof Error ? e.message : String(e)}`)
        }
      } else {
        // Existing category matching this default
        resolvedIds.set(def.name, existing.id)

        // Respect userEdited flag — never overwrite user-customized categories
        if (existing.userEdited) {
          result.skipped++
          logger.debug('[CategorySync] skipped (user edited)', { name: def.name })
          continue
        }

        // Definition is absolute: replace repo fields when they differ
        const needsUpdate =
          existing.icon !== def.icon ||
          existing.color !== def.color ||
          existing.nature !== def.nature ||
          existing.archived !== !def.show

        if (needsUpdate) {
          try {
            await categoryRepository.update(existing.id, {
              icon: def.icon,
              color: def.color,
              nature: def.nature,
              archived: !def.show,
              isDefault: true,
            })
            result.updated++
            logger.debug('[CategorySync] updated', { name: def.name })
          } catch (e) {
            result.errors.push(`update ${def.name}: ${e instanceof Error ? e.message : String(e)}`)
          }
        }
      }
    }

    remaining = stillRemaining
  }

  if (remaining.length > 0) {
    result.unresolved = remaining.length
    result.errors.push(`${remaining.length} categories unresolved (parent not found)`)
    logger.warn('[CategorySync] unresolved categories', { count: remaining.length })
  }

  logger.info('[CategorySync] done', result)
  return result
}
