import { notFound, permanentRedirect } from 'next/navigation'
import { resolveLibraryMeta } from '../../../../../data/library-catalog'
import { getLibraryDetailData } from '../../../../../data/libraries'
import { getCollectionPage, getIconsForLibrary } from '../../../../../lib/collection-icons'
import { collectionPagePath } from '../../../../../lib/collection-pagination'
import { createPageMetadata } from '../../../../../lib/seo'
import CollectionPageClient from '../../CollectionPageClient'

type Props = { params: Promise<{ slug: string; page: string }> }

async function resolvePage(params: Props['params']) {
  const { slug, page: pageParam } = await params
  const page = Number(pageParam)
  const meta = resolveLibraryMeta(slug)
  if (!meta || !/^[1-9]\d*$/.test(pageParam) || !Number.isSafeInteger(page)) notFound()

  const collection = getCollectionPage(getIconsForLibrary(meta), page)
  if (page > collection.pages) notFound()
  const path = collectionPagePath(meta.slug, page)
  if (page === 1 || slug !== meta.slug) permanentRedirect(path)
  return { meta, page, ...collection, path }
}

export async function generateMetadata({ params }: Props) {
  const { meta, page, path } = await resolvePage(params)
  return createPageMetadata({
    title: `${meta.name} SVG Icons — Page ${page}`,
    description: `Browse page ${page} of the ${meta.name} SVG icon collection. Preview icons, check their source licenses, and download SVGs or copy React code.`,
    path,
  })
}

export default async function PaginatedCollectionPage({ params }: Props) {
  const { meta, icons, page, total, pages } = await resolvePage(params)
  return (
    <main>
      <CollectionPageClient
        meta={meta}
        icons={icons}
        page={page}
        total={total}
        pages={pages}
        libraryDetail={getLibraryDetailData(meta)}
      />
    </main>
  )
}
