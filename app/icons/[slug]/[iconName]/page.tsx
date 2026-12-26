import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { resolveLibraryMeta } from '../../../../data/library-catalog'
import { createPageMetadata, generateBreadcrumbSchema, generateImageObjectSchema, SITE_URL } from '../../../../lib/seo'
import { getIconsForLibrary, getCrossLibraryIcons } from '../../../../lib/collection-icons'
import { getKeywordHub } from '../../../../data/keyword-hubs'
import { getIconSourceSet } from '../../../../lib/icon-source-sets'
import IconDetailClient from './IconDetailClient'

export const dynamicParams = true

function resolveIcon(slug: string, iconName: string) {
  const library = resolveLibraryMeta(slug)
  if (!library) notFound()

  const icons = getIconsForLibrary(library)
  const query = iconName.replace(/\.svg$/i, '').toLowerCase()
  const icon = icons.find((item) => item.name.toLowerCase() === query)
  if (!icon) notFound()

  const path = `/icons/${encodeURIComponent(library.slug)}/${encodeURIComponent(icon.name)}` as const
  if (slug !== library.slug || iconName !== icon.name) permanentRedirect(path)
  return { library, icon, icons, path }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; iconName: string }>
}) {
  const { slug, iconName } = await params
  const { library: meta, icon, path } = resolveIcon(slug, iconName)
  const { name: cleanName, displayName: formattedName } = icon
  const title = `${formattedName} SVG Icon from ${meta.name}`
  const description = `Preview the ${formattedName} icon from ${meta.name}. Check its source license, customize the SVG, or copy React, Vue, and Svelte code.`

  return createPageMetadata({
    title,
    description,
    path,
    imageAlt: `${formattedName} icon from ${meta.name} on IconSearch`,
    keywords: [
      cleanName,
      `${cleanName} icon`,
      `${cleanName} svg`,
      `${cleanName} react icon`,
      `${meta.name} ${cleanName}`,
      'free svg icon',
      'vector icon download',
      'react icon component',
      meta.name,
    ],
  })
}

export default async function IconDetailPage({
  params,
}: {
  params: Promise<{ slug: string; iconName: string }>
}) {
  const { slug, iconName } = await params
  const { library: meta, icon, icons, path } = resolveIcon(slug, iconName)
  const { name: cleanName, displayName: formattedName } = icon

  const source = getIconSourceSet(icon.library)
  const license = source?.license || icon.license || meta.license
  const previewOnly = source?.exportAllowed === false
  const svgApiUrl = `/api/${previewOnly ? 'icon-preview' : 'svg'}/${encodeURIComponent(icon.library)}/${encodeURIComponent(cleanName)}`

  const imageSchema = generateImageObjectSchema({
    name: `${formattedName} Icon`,
    description: `${formattedName} vector SVG icon from ${meta.name}`,
    contentUrl: `${SITE_URL}${svgApiUrl}`,
    license,
    licenseUrl: source?.licenseUrl,
    creator: source?.authorName || meta.name,
    tags: [cleanName, meta.name, 'SVG', 'Vector', 'Icon', meta.license],
  })

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Free SVG Icons', url: '/free-svg-icons' },
    { name: meta.name, url: `/icons/${meta.slug}` },
    { name: formattedName, url: path },
  ])

  const siblings = icons
    .filter((i) => i.name.toLowerCase() !== cleanName.toLowerCase())
    .slice(0, 12)

  const crossMatches = getCrossLibraryIcons(cleanName, meta.slug, 8)
  const baseKeyword = cleanName.split('-')[0]
  const matchedHub = getKeywordHub(cleanName) || getKeywordHub(baseKeyword)

  return (
    <main style={{ maxWidth: '1300px', margin: '0 auto', padding: '32px 24px' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([imageSchema, breadcrumbsSchema]).replace(/</g, '\\u003c'),
        }}
      />
      {previewOnly ? (
        <section className="connect-card">
          <h1>{formattedName}</h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={svgApiUrl} width={96} height={96} alt={formattedName} />
          <p>Preview only. See the source license for usage terms.</p>
        </section>
      ) : <IconDetailClient
        iconName={cleanName}
        displayName={formattedName}
        library={{ ...meta, license }}
        svgApiUrl={svgApiUrl}
      />}

      <section id="icon-source" className="icon-source-details" aria-label="Icon source and license">
        <h2>Source and license</h2>
        <p>{formattedName} is an SVG icon from {meta.name}. Its catalog license is {license}.</p>
        {source?.usageRequirements && <p>{source.usageRequirements}</p>}
        <p>
          {source?.sourceUrl && <><a href={source.sourceUrl}>Original icon library</a>{' · '}</>}
          {source?.licenseUrl && <><a href={source.licenseUrl}>Original license terms</a>{' · '}</>}
          <Link href="/licenses">Icon license guide</Link>
        </p>
      </section>

      {/* Cross-Library Semantic Equivalent Cluster */}
      {crossMatches.length > 0 && (
        <section
          style={{
            marginTop: '56px',
            paddingTop: '36px',
            borderTop: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 4px 0', color: 'var(--text)' }}>
                Compare &ldquo;{formattedName}&rdquo; Across Other Libraries
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                Equivalent {formattedName} vector glyphs in other open-source design systems
              </p>
            </div>
            {matchedHub && (
              <Link
                href={`/icons/search/${matchedHub.keyword}`}
                style={{
                  fontSize: '13px',
                  color: 'var(--accent)',
                  textDecoration: 'none',
                  fontFamily: 'var(--font-mono, monospace)',
                  fontWeight: 600,
                }}
              >
                Browse all {matchedHub.heading} →
              </Link>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
              gap: '12px',
            }}
          >
            {crossMatches.map(({ icon: crossIcon, libraryMeta }) => {
              const crossHref = `/icons/${encodeURIComponent(libraryMeta.slug)}/${encodeURIComponent(crossIcon.name)}`
              const crossPreview = crossIcon.svgUrl || `/api/svg/${encodeURIComponent(libraryMeta.id || libraryMeta.slug)}/${encodeURIComponent(crossIcon.name)}`

              return (
                <Link
                  key={`${libraryMeta.slug}-${crossIcon.name}`}
                  href={crossHref}
                  title={`${formattedName} icon in ${libraryMeta.name}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '110px',
                    padding: '12px 8px',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-card)',
                    textDecoration: 'none',
                    color: 'inherit',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <img
                    src={crossPreview}
                    alt={`${formattedName} SVG icon in ${libraryMeta.name}`}
                    width={28}
                    height={28}
                    loading="lazy"
                    style={{ objectFit: 'contain', marginBottom: '8px' }}
                  />
                  <span
                    style={{
                      fontSize: '11px',
                      color: 'var(--accent)',
                      fontWeight: 600,
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginBottom: '2px',
                    }}
                  >
                    {libraryMeta.name}
                  </span>
                  <span
                    style={{
                      fontSize: '10px',
                      color: 'var(--text-muted)',
                      fontFamily: 'var(--font-mono, monospace)',
                    }}
                  >
                    {libraryMeta.license}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Sibling / Related Icons Crawl Cluster */}
      {siblings.length > 0 && (
        <section
          style={{
            marginTop: '56px',
            paddingTop: '36px',
            borderTop: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 4px 0', color: 'var(--text)' }}>
                Related {meta.name} Icons
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                More open-source vector SVG icons in the {meta.name} collection
              </p>
            </div>
            <Link
              href={`/icons/${meta.slug}`}
              style={{
                fontSize: '13px',
                color: 'var(--accent)',
                textDecoration: 'none',
                fontFamily: 'var(--font-mono, monospace)',
                fontWeight: 600,
              }}
            >
              View all {meta.iconCount.toLocaleString('en-US')} icons →
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
              gap: '12px',
            }}
          >
            {siblings.map((sib) => {
              const sibHref = `/icons/${encodeURIComponent(meta.slug)}/${encodeURIComponent(sib.name)}`
              const sibPreview = sib.svgUrl || `/api/svg/${encodeURIComponent(meta.id || meta.slug)}/${encodeURIComponent(sib.name)}`

              return (
                <Link
                  key={sib.id}
                  href={sibHref}
                  title={`${sib.displayName || sib.name} vector SVG icon`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '100px',
                    padding: '12px 8px',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-card)',
                    textDecoration: 'none',
                    color: 'inherit',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <img
                    src={sibPreview}
                    alt={`${sib.displayName || sib.name} SVG icon`}
                    width={28}
                    height={28}
                    loading="lazy"
                    style={{ objectFit: 'contain', marginBottom: '8px' }}
                  />
                  <span
                    style={{
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      fontWeight: 500,
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontFamily: 'var(--font-mono, monospace)',
                    }}
                  >
                    {sib.displayName || sib.name}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </main>
  )
}
