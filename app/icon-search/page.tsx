import { Suspense } from 'react'
import Link from 'next/link'
import IconSearchClient from './IconSearchClient'
import { NAMED_LIBRARY_COUNT, SEARCHABLE_ICON_COUNT } from '../../data/library-catalog'
import { createPageMetadata, generateWebApplicationSchema } from '../../lib/seo'

const title = 'SVG Icon Search, Customizer, and Export'
const description = 'Search SVG icons by keyword, library, style, and license. Adjust size, stroke, and color, then download SVG or copy React and Vue code.'

export const metadata = createPageMetadata({
  title,
  description,
  path: '/icon-search',
  keywords: [
    'svg icon search tool',
    'find svg icons online',
    'vector icon filter tool',
    'svg to jsx converter',
    'search open source icons',
    'filter icons by stroke',
    'duotone icons search',
    'react icon component search',
    'copy svg code',
    'online svg editor',
    'download vector icons',
    'free commercial svg icons',
  ],
})

export default async function IconSearchServerPage() {
  const webApplicationSchema = generateWebApplicationSchema({
    name: 'IconSearch Vector Icon Engine',
    description,
    path: '/icon-search',
    featureList: [
      'Universal 355,000+ vector SVG icon search',
      'Real-time color, stroke width, and size customization',
      'One-click React, Vue, Svelte, and TSX component export',
      'Multi-library search with 229 open-source icon sets',
      'Bulk batch download and workspace export collections',
    ],
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(webApplicationSchema).replace(/</g, '\\u003c'),
        }}
      />
      <header className="icon-search-intro">
        <h1 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 900, lineHeight: 1.1, marginBottom: '12px' }}>
          Search SVG icons
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '16px', maxWidth: '820px', lineHeight: 1.7 }}>
          Search, filter, and customize {SEARCHABLE_ICON_COUNT.toLocaleString('en-US')} vector icons across {NAMED_LIBRARY_COUNT} verified open-source libraries. Adjust stroke width, scale colors, and copy production-ready React JSX, Vue, or clean SVG markup.
        </p>
      </header>
      <Suspense fallback={<p className="icon-search-intro" role="status">Loading icon search…</p>}>
        <IconSearchClient />
      </Suspense>

      <section className="icon-search-guide">
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '48px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '12px' }}>
            How to find and export an icon
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '800px', lineHeight: 1.7, marginBottom: '32px' }}>
            Start with a keyword or <Link href="/categories">browse by category</Link>. If you already use a design system, <Link href="/free-svg-icons">choose its icon library</Link> to keep the style consistent.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '24px' }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '24px' }}>
              <div style={{ fontSize: '20px', marginBottom: '8px' }}>🔍</div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>Synonym &amp; Intent Matching</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                Search by concept rather than exact filenames. Queries like &quot;profile&quot; automatically match user, person, avatar, and account icons across all 229 indexed libraries.
              </p>
            </div>

            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '24px' }}>
              <div style={{ fontSize: '20px', marginBottom: '8px' }}>⚙️</div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>Multi-Facet Filtering</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                Narrow results by visual style (stroke, outline, solid, duotone), color model (monochromatic vs multi-color), and exact library collections like Lucide, Heroicons, and Tabler.
              </p>
            </div>

            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '24px' }}>
              <div style={{ fontSize: '20px', marginBottom: '8px' }}>🛡️</div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>Commercial-Safe Licensing</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                Use the commercial-use filter to narrow the results, then check the license on the icon you select. Some licenses require you to retain a notice when you distribute the icon. See the <Link href="/licenses">icon license guide</Link>.
              </p>
            </div>

            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '14px', padding: '24px' }}>
              <div style={{ fontSize: '20px', marginBottom: '8px' }}>⚡</div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>One-Click React &amp; TSX Export</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6 }}>
                Copy ready-to-paste JSX components, inline SVG tags, Vue templates, or Svelte imports formatted with optimal stroke-width, fill, and viewBox properties for modern frameworks.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

