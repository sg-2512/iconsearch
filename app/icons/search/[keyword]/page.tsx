import Link from 'next/link'
import { notFound } from 'next/navigation'
import { KEYWORD_HUBS, getKeywordHub } from '../../../../data/keyword-hubs'
import { getIconsForKeyword } from '../../../../lib/keyword-icons'
import { createPageMetadata, generateBreadcrumbSchema, SITE_URL } from '../../../../lib/seo'
import { getDynamicYear } from '../../../../lib/date'
import KeywordHubClient from './KeywordHubClient'

export const dynamicParams = true

export async function generateStaticParams() {
  return KEYWORD_HUBS.map((h) => ({ keyword: h.keyword }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ keyword: string }>
}) {
  const { keyword } = await params
  const cleanKeyword = keyword.toLowerCase()
  const hub = getKeywordHub(cleanKeyword)
  const year = getDynamicYear()

  const title = hub ? `${hub.title} (${year})` : `Free ${cleanKeyword.toUpperCase()} SVG Icons — Vector Download & React Code`
  const description = hub
    ? hub.description
    : `Download free ${cleanKeyword} SVG vector icons. Copy SVG, React JSX, or Vue component code from top open-source libraries.`

  return createPageMetadata({
    title,
    description,
    path: `/icons/search/${encodeURIComponent(cleanKeyword)}`,
    ...(hub ? {} : { robots: { index: false, follow: true } }),
    keywords: [
      cleanKeyword,
      `${cleanKeyword} icon`,
      `${cleanKeyword} svg`,
      `${cleanKeyword} icons`,
      `${cleanKeyword} react icon`,
      `${cleanKeyword} vector free`,
      'free svg icons',
      'vector icon download',
      'copy svg',
    ],
  })
}

export default async function KeywordSearchPage({
  params,
}: {
  params: Promise<{ keyword: string }>
}) {
  const { keyword } = await params
  const cleanKeyword = keyword.toLowerCase()
  const hub = getKeywordHub(cleanKeyword)
  const currentYear = getDynamicYear()

  const icons = getIconsForKeyword(cleanKeyword, 100)

  if (icons.length === 0) {
    notFound()
  }

  const heading = hub ? hub.heading : `Free ${cleanKeyword.charAt(0).toUpperCase() + cleanKeyword.slice(1)} SVG Icons`
  const description = hub
    ? hub.description
    : `Browse and download free ${cleanKeyword} vector icons from Lucide, Heroicons, Tabler, Phosphor, and other top open-source libraries.`

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Icon Search', url: '/icon-search' },
    { name: `${cleanKeyword.charAt(0).toUpperCase() + cleanKeyword.slice(1)} Icons`, url: `/icons/search/${encodeURIComponent(cleanKeyword)}` },
  ])

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: heading,
    description,
    url: `${SITE_URL}/icons/search/${encodeURIComponent(cleanKeyword)}`,
    numberOfItems: icons.length,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: icons.slice(0, 30).map((icon, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: `${icon.displayName} (${icon.libraryName})`,
        url: `${SITE_URL}/icons/${encodeURIComponent(icon.librarySlug)}/${encodeURIComponent(icon.name)}`,
      })),
    },
  }

  return (
    <main style={{ maxWidth: '1300px', margin: '0 auto', padding: '40px 24px' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([breadcrumbsSchema, collectionSchema]).replace(/</g, '\\u003c'),
        }}
      />

      {/* Breadcrumb Nav */}
      <nav style={{ marginBottom: '24px', fontSize: '13px', color: 'var(--text-muted)' }}>
        <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Home</Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <Link href="/icon-search" style={{ color: 'inherit', textDecoration: 'none' }}>Search</Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <span style={{ color: 'var(--text)', textTransform: 'capitalize' }}>{cleanKeyword} Icons</span>
      </nav>

      {/* Hero Header */}
      <header style={{ marginBottom: '36px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
          {hub && (
            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '6px',
                background: 'rgba(99, 102, 241, 0.1)',
                color: 'var(--accent)',
                fontFamily: 'var(--font-mono, monospace)',
              }}
            >
              {hub.category}
            </span>
          )}
          <span
            style={{
              fontSize: '12px',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono, monospace)',
            }}
          >
            {icons.length} verified vector glyphs indexed
          </span>
        </div>

        <h1
          style={{
            fontSize: 'clamp(28px, 4.5vw, 42px)',
            fontWeight: 800,
            margin: '0 0 14px 0',
            lineHeight: 1.2,
            color: 'var(--text)',
            letterSpacing: '-0.5px',
          }}
        >
          {heading} ({currentYear})
        </h1>

        <p
          style={{
            fontSize: '16px',
            color: 'var(--text-muted)',
            lineHeight: 1.6,
            maxWidth: '850px',
            margin: 0,
          }}
        >
          {description}
        </p>
      </header>

      {/* Interactive Grid & Client Workbench */}
      <KeywordHubClient icons={icons} keyword={cleanKeyword} heading={heading} />

      {/* Developer Accessibility & Integration Guidelines */}
      {hub && (
        <section
          style={{
            marginTop: '56px',
            padding: '32px',
            borderRadius: '16px',
            border: '1px solid var(--border)',
            background: 'var(--bg-card)',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '32px' }}>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 12px 0', color: 'var(--text)' }}>
                Accessibility & Screen Reader Best Practice
              </h2>
              <p style={{ margin: '0 0 16px 0', fontSize: '14px', lineHeight: 1.6, color: 'var(--text-muted)' }}>
                {hub.accessibilityTip}
              </p>
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: '8px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  fontFamily: 'var(--font-mono, monospace)',
                  fontSize: '12px',
                  color: 'var(--accent)',
                }}
              >
                {`<button aria-label="${cleanKeyword.charAt(0).toUpperCase() + cleanKeyword.slice(1)}">\n  <svg aria-hidden="true" ... />\n</button>`}
              </div>
            </div>

            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 12px 0', color: 'var(--text)' }}>
                Tailwind CSS & React Usage
              </h2>
              <p style={{ margin: '0 0 16px 0', fontSize: '14px', lineHeight: 1.6, color: 'var(--text-muted)' }}>
                All icons on IconSearch support standard Tailwind utility sizing and currentColor inheritance:
              </p>
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: '8px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  fontFamily: 'var(--font-mono, monospace)',
                  fontSize: '12px',
                  color: 'var(--text)',
                }}
              >
                {`<${cleanKeyword.charAt(0).toUpperCase() + cleanKeyword.slice(1)}Icon className="size-5 text-indigo-500 hover:text-indigo-600 transition-colors" />`}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Related Keywords & Taxonomy Clusters */}
      {hub && hub.relatedKeywords.length > 0 && (
        <section style={{ marginTop: '48px', paddingTop: '32px', borderTop: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px', color: 'var(--text)' }}>
            Related Icon Searches
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {hub.relatedKeywords.map((rel) => (
              <Link
                key={rel}
                href={`/icons/search/${rel}`}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-card)',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text)',
                  textDecoration: 'none',
                  textTransform: 'capitalize',
                  transition: 'all 0.15s ease',
                }}
              >
                {rel} Icons →
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
