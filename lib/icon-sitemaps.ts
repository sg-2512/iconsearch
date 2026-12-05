import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { gunzipSync } from 'zlib'
import { resolveLibraryMeta } from '../data/library-catalog'
import snapshot from '../data/icon-search.snapshot.json'

export const ICONS_PER_SITEMAP = 1000
export const TOTAL_ICON_SITEMAP_CHUNKS = 50

type RawDbIcon = {
  id?: string
  name?: string
  library?: string
}

let cachedIconsList: { path: string }[] | null = null

function loadAllIndexedIcons(): { path: string }[] {
  if (cachedIconsList) return cachedIconsList

  const gzPath = join(process.cwd(), 'data/canonical-icon-search.json.gz')
  if (existsSync(gzPath)) {
    try {
      const compressedData = readFileSync(gzPath)
      const decompressedData = gunzipSync(compressedData).toString('utf-8')
      const rawList = JSON.parse(decompressedData) as RawDbIcon[]

      // Take the top 50,000 canonical icons (50 sitemaps x 1,000 icons)
      const targetCount = TOTAL_ICON_SITEMAP_CHUNKS * ICONS_PER_SITEMAP
      const paths = new Map<string, { path: string }>()
      for (const item of rawList) {
        if (!item.library || !item.name) continue
        const library = resolveLibraryMeta(item.library)
        if (!library) continue
        const key = `${library.slug}/${item.name.toLowerCase()}`
        if (paths.has(key)) continue
        paths.set(key, { path: `/icons/${encodeURIComponent(library.slug)}/${encodeURIComponent(item.name)}` })
        if (paths.size === targetCount) break
      }
      cachedIconsList = [...paths.values()]

      return cachedIconsList
    } catch (e) {
      console.error('Error loading canonical icons for sitemaps:', e)
    }
  }

  return []
}

/**
 * Returns at most 1,000 icons for the given sitemap chunk index (1-indexed).
 */
export function getIconSitemapChunk(chunkIndex: number): { path: string; lastModified: string }[] {
  if (chunkIndex < 1 || chunkIndex > TOTAL_ICON_SITEMAP_CHUNKS) {
    return []
  }

  const allIcons = loadAllIndexedIcons()
  const startIndex = (chunkIndex - 1) * ICONS_PER_SITEMAP
  const endIndex = Math.min(startIndex + ICONS_PER_SITEMAP, allIcons.length)
  const lastModified = snapshot.generatedAt || '2026-08-20'

  const chunk = allIcons.slice(startIndex, endIndex)
  return chunk.map((item) => ({
    path: item.path,
    lastModified,
  }))
}
