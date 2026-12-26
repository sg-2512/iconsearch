import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { resolveLibraryMeta, type IconLibraryMeta } from '../data/library-catalog'
import { COLLECTION_PAGE_SIZE } from './collection-pagination'

type RawDbIcon = {
  id?: string
  name?: string
  displayName?: string
  library?: string
  libraryName?: string
  license?: string
  tags?: string[]
  svgUrl?: string
}

export type CollectionIcon = {
  id: string
  name: string
  displayName: string
  library: string
  libraryName: string
  license: string
  tags?: string[]
  svgUrl: string
}

let cachedDb: CollectionIcon[] | null = null
let libraryIcons: Map<string, CollectionIcon[]> | null = null

function loadIconsDatabase(): CollectionIcon[] {
  if (cachedDb) return cachedDb
  const gzPath = join(process.cwd(), 'data/canonical-icon-search.json.gz')
  if (existsSync(gzPath)) {
    try {
      const compressedData = readFileSync(gzPath)
      const decompressedData = gunzipSync(compressedData).toString('utf-8')
      const rawList = JSON.parse(decompressedData) as RawDbIcon[]
      if (Array.isArray(rawList)) {
        cachedDb = rawList.map((item) => ({
          id: item.id || `${item.library}-${item.name}`,
          name: item.name || '',
          displayName: item.displayName || item.name || '',
          library: item.library || '',
          libraryName: item.libraryName || '',
          license: item.license || '',
          tags: item.tags || [],
          svgUrl: item.svgUrl || `/api/svg/${item.library}/${item.name}`,
        }))
        return cachedDb
      }
    } catch (e) {
      console.error('Error reading canonical database for library page:', e)
    }
  }
  return []
}

export function getIconsForLibrary(meta: IconLibraryMeta): CollectionIcon[] {
  if (libraryIcons) return libraryIcons.get(meta.slug) ?? []

  const db = loadIconsDatabase()
  const grouped = new Map<string, Map<string, CollectionIcon>>()

  for (const icon of db) {
    const library = resolveLibraryMeta(icon.library)
    const name = icon.name.toLowerCase().trim()
    if (!library || !name) continue

    let icons = grouped.get(library.slug)
    if (!icons) {
      icons = new Map()
      grouped.set(library.slug, icons)
    }
    if (!icons.has(name)) icons.set(name, icon)
  }

  if (!cachedDb) return []
  libraryIcons = new Map([...grouped].map(([slug, icons]) => [slug, [...icons.values()]]))
  return libraryIcons.get(meta.slug) ?? []
}

export function getCrossLibraryIcons(
  cleanName: string,
  currentLibrarySlug: string,
  limit = 8
): { icon: CollectionIcon; libraryMeta: IconLibraryMeta }[] {
  const db = loadIconsDatabase()
  const targetName = cleanName.toLowerCase().trim()
  const curSlug = currentLibrarySlug.toLowerCase().trim()
  const seenLib = new Set<string>()
  const results: { icon: CollectionIcon; libraryMeta: IconLibraryMeta }[] = []

  for (const icon of db) {
    if (icon.name.toLowerCase().trim() === targetName) {
      const meta = resolveLibraryMeta(icon.library)
      if (meta && meta.slug.toLowerCase() !== curSlug && !seenLib.has(meta.slug.toLowerCase())) {
        seenLib.add(meta.slug.toLowerCase())
        results.push({ icon, libraryMeta: meta })
        if (results.length >= limit) break
      }
    }
  }

  return results
}

export function getCollectionPage(icons: CollectionIcon[], page: number) {
  const start = (page - 1) * COLLECTION_PAGE_SIZE
  return {
    icons: icons.slice(start, start + COLLECTION_PAGE_SIZE),
    total: icons.length,
    pages: Math.max(1, Math.ceil(icons.length / COLLECTION_PAGE_SIZE)),
  }
}
