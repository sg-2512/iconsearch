export const COLLECTION_PAGE_SIZE = 120

export function collectionPagePath(slug: string, page = 1): `/icons/${string}` {
  const base = `/icons/${encodeURIComponent(slug)}` as const
  return page === 1 ? base : `${base}/page/${page}`
}
