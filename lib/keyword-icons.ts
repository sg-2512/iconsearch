import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { gunzipSync } from 'zlib'
import { resolveLibraryMeta, type IconLibraryMeta } from '../data/library-catalog'

export type KeywordMatchedIcon = {
  id: string
  name: string
  displayName: string
  library: string
  libraryName: string
  librarySlug: string
  license: string
  svgUrl: string
}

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

let cachedDb: RawDbIcon[] | null = null

function getRawIcons(): RawDbIcon[] {
  if (cachedDb) return cachedDb
  const gzPath = join(process.cwd(), 'data/canonical-icon-search.json.gz')
  if (existsSync(gzPath)) {
    try {
      const compressedData = readFileSync(gzPath)
      const decompressedData = gunzipSync(compressedData).toString('utf-8')
      cachedDb = JSON.parse(decompressedData) as RawDbIcon[]
      return cachedDb
    } catch (e) {
      console.error('Error loading canonical icons for keyword search:', e)
    }
  }
  return []
}

// Preferred library slugs for higher relevance in search results
const PREFERRED_LIBRARIES = new Set([
  'lucide-icons',
  'tabler-icons',
  'heroicons',
  'phosphor-icons',
  'remix-icon',
  'feather-icons',
  'bootstrap-icons',
  'radix-icons',
  'octicons',
  'iconoir',
  'ionicons',
])

export function getIconsForKeyword(keyword: string, limit = 80): KeywordMatchedIcon[] {
  const db = getRawIcons()
  const cleanKw = keyword.toLowerCase().trim()
  if (!cleanKw) return []

  const scored: { score: number; item: RawDbIcon; library: IconLibraryMeta }[] = []
  const seen = new Set<string>()

  for (const icon of db) {
    if (!icon.name || !icon.library) continue
    const name = icon.name.toLowerCase()
    const lib = icon.library.toLowerCase()

    let score = 0
    if (name === cleanKw) {
      score = 150
    } else if (name.startsWith(`${cleanKw}-`) || name.endsWith(`-${cleanKw}`)) {
      score = 100
    } else if (name.includes(cleanKw)) {
      score = 60
    } else if (icon.tags && icon.tags.some((t) => t.toLowerCase() === cleanKw)) {
      score = 40
    }

    if (score > 0) {
      // Bonus points for preferred high-quality libraries
      if (PREFERRED_LIBRARIES.has(lib)) {
        score += 25
      }

      const library = resolveLibraryMeta(lib)
      if (!library) continue
      const dedupeKey = `${library.slug}:${name}`
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey)
        scored.push({ score, item: icon, library })
      }
    }

    // Safety brake to avoid processing massive arrays unnecessarily
    if (scored.length >= 1500) break
  }

  scored.sort((a, b) => b.score - a.score)

  return scored.slice(0, limit).map(({ item, library }) => {
    const { slug: librarySlug, name: libraryName } = library
    const license = item.license || library.license
    const name = item.name || ''
    const displayName =
      item.displayName ||
      name
        .split('-')
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join(' ')

    return {
      id: item.id || `${librarySlug}-${name}`,
      name,
      displayName,
      library: item.library || '',
      libraryName,
      librarySlug,
      license,
      svgUrl: item.svgUrl || `/api/svg/${encodeURIComponent(item.library || '')}/${encodeURIComponent(name)}`,
    }
  })
}
