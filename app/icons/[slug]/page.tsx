import { notFound } from 'next/navigation'
import { allLibraries, resolveLibraryMeta } from '../../../data/library-catalog'
import { getLibraryDetailData } from '../../../data/libraries'
import { createPageMetadata, generateFAQSchema, SITE_URL } from '../../../lib/seo'
import { getCollectionPage, getIconsForLibrary } from '../../../lib/collection-icons'
import CollectionPageClient from './CollectionPageClient'

export const dynamicParams = false

export async function generateStaticParams() {
  return allLibraries.map((library) => ({ slug: library.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const meta = resolveLibraryMeta(slug)
  if (!meta) return {}

  const count = meta.iconCount.toLocaleString('en-US')
  const title = `${meta.name} — ${count} Free SVG Icons for React, Tailwind & Web (${meta.license})`
  const description = `Download and search ${count} free ${meta.name} SVG icons under the ${meta.license} license. Customize color, size, and stroke width. Copy clean SVG, React JSX, or Vue code with one click.`

  return createPageMetadata({
    title,
    description,
    path: `/icons/${meta.slug}`,
    imageAlt: `${meta.name} SVG icon collection on IconSearch`,
    keywords: [
      meta.name,
      `${meta.name} icons`,
      `${meta.name} svg icons`,
      `download ${meta.name}`,
      `free ${meta.name} svg`,
      `${meta.name} react`,
      `${meta.name} tailwind`,
      'free svg icons',
      'vector icons library',
      'open source icons',
      'commercial use icons',
      'copy svg',
    ],
  })
}

export default async function LibraryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const meta = resolveLibraryMeta(slug)

  if (!meta) {
    notFound()
  }

  const { icons, total, pages } = getCollectionPage(getIconsForLibrary(meta), 1)
  const canonicalUrl = `${SITE_URL}/icons/${encodeURIComponent(meta.slug)}`
  const libraryDetail = getLibraryDetailData(meta)
  const faqSchema = generateFAQSchema(libraryDetail.faqs)

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        name: meta.name,
        description: `Collection of ${meta.iconCount.toLocaleString('en-US')} open-source vector SVG icons in ${meta.name}.`,
        url: canonicalUrl,
        inLanguage: 'en',
        isPartOf: {
          '@id': `${SITE_URL}/#website`,
        },
        breadcrumb: {
          '@id': `${canonicalUrl}#breadcrumb`,
        },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: total,
          itemListElement: icons.slice(0, 24).map((icon, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${canonicalUrl}/${encodeURIComponent(icon.name)}`,
            name: icon.displayName || icon.name,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Icon Libraries', item: `${SITE_URL}/free-svg-icons` },
          { '@type': 'ListItem', position: 3, name: meta.name, item: canonicalUrl },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        isPartOf: {
          '@id': `${SITE_URL}/#website`,
        },
        mainEntity: faqSchema.mainEntity,
      },
    ],
  }

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema).replace(/</g, '\\u003c') }}
      />
      <CollectionPageClient meta={meta} icons={icons} page={1} total={total} pages={pages} libraryDetail={libraryDetail} />
    </main>
  )
}
