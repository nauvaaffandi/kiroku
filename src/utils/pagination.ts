export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  start: number
  end: number
  hasNext: boolean
  hasPrev: boolean
}

export function createPagination(page: number, limit: number, total: number): PaginationMeta {
  const totalPages = Math.ceil(total / limit) || 1
  const safePage = Math.max(1, Math.min(page, totalPages))
  const start = (safePage - 1) * limit
  const end = Math.min(start + limit, total)

  return {
    page: safePage,
    limit,
    total,
    totalPages,
    start,
    end,
    hasNext: safePage < totalPages,
    hasPrev: safePage > 1
  }
}

export function paginateArray<T>(array: T[], page: number, limit: number): { items: T[]; meta: PaginationMeta } {
  const meta = createPagination(page, limit, array.length)
  const items = array.slice(meta.start, meta.end)
  return { items, meta }
}
