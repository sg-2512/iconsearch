import type { NextRequest } from 'next/server'
import { resolveLibraryMeta } from '../../../../data/library-catalog'
import { getCollectionPage, getIconsForLibrary } from '../../../../lib/collection-icons'

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const meta = resolveLibraryMeta(slug)
  const query = request.nextUrl.searchParams.get('q')?.trim().toLowerCase()
  const page = Number(request.nextUrl.searchParams.get('page') ?? '1')
  if (!meta) return Response.json({ error: 'Collection not found' }, { status: 404 })
  if (!query || query.length > 120 || !Number.isSafeInteger(page) || page < 1) {
    return Response.json({ error: 'Invalid collection search' }, { status: 400 })
  }
  const matches = getIconsForLibrary(meta).filter((icon) => (
    icon.name.toLowerCase().includes(query) ||
    icon.displayName.toLowerCase().includes(query) ||
    icon.tags?.some((tag) => tag.toLowerCase().includes(query))
  ))
  return Response.json(getCollectionPage(matches, page))
}
