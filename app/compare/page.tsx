import Link from 'next/link'
import { COMPARISONS } from '../../data/comparisons'
import { createPageMetadata, generateBreadcrumbSchema, SITE_URL } from '../../lib/seo'
import { getDynamicYear } from '../../lib/date'

export function generateMetadata() {
  const year = getDynamicYear()
  return createPageMetadata({
    title: `Icon Library Comparisons ${year} — Lucide, Heroicons, Tabler & More`,
    description: 'Direct side-by-side technical and visual comparisons between top open-source icon libraries. Compare icon counts, licenses, React/Vue/Svelte packages, and tree-shaking performance.',
    path: '/compare',
    keywords: [
      'icon library comparison',
      'lucide vs heroicons',
      'lucide vs tabler',
      'feather icons alternative',
      'phosphor icons vs lucide',
      'best react icon library',
      'open source icon sets compared',
    ],
  })
}

export default function CompareIndexPage() {
  const currentYear = getDynamicYear()

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Comparisons', url: '/compare' },
  ])

  return (
    <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 24px' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbsSchema),
        }}
      />

      <div style={{ marginBottom: '40px', textAlign: 'center' }}>
        <div
          style={{
            display: 'inline-block',
            fontSize: '12px',
            color: 'var(--accent)',
            fontFamily: 'var(--font-mono, monospace)',
            letterSpacing: '1.5px',
            marginBottom: '12px',
            padding: '4px 12px',
            borderRadius: '999px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
          }}
        >
          DEVELOPER BENCHMARKS & ARCHITECTURE
        </div>
        <h1
          style={{
            fontSize: 'clamp(28px, 4.5vw, 44px)',
            fontWeight: 800,
            margin: '0 0 16px 0',
            color: 'var(--text)',
            letterSpacing: '-0.5px',
          }}
        >
          Icon Library Comparisons & Benchmarks ({currentYear})
        </h1>
        <p
          style={{
            fontSize: '16px',
            color: 'var(--text-muted)',
            maxWidth: '750px',
            margin: '0 auto',
            lineHeight: 1.6,
          }}
        >
          Choosing the right icon system impacts bundle size, design cohesion, and developer velocity.
          Explore objective, side-by-side technical comparisons of the world’s top open-source icon libraries.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
          gap: '24px',
        }}
      >
        {COMPARISONS.map((comp) => (
          <Link
            key={comp.slug}
            href={`/compare/${comp.slug}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '24px',
              borderRadius: '16px',
              border: '1px solid var(--border)',
              background: 'var(--bg-card)',
              textDecoration: 'none',
              color: 'inherit',
              transition: 'transform 0.15s ease, border-color 0.15s ease',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px',
                }}
              >
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: 'rgba(99, 102, 241, 0.1)',
                    color: 'var(--accent)',
                    fontFamily: 'var(--font-mono, monospace)',
                  }}
                >
                  {comp.libA.name} ({comp.libA.iconCount.toLocaleString()})
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>vs</span>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: 'rgba(56, 189, 248, 0.1)',
                    color: '#38bdf8',
                    fontFamily: 'var(--font-mono, monospace)',
                  }}
                >
                  {comp.libB.name} ({comp.libB.iconCount.toLocaleString()})
                </span>
              </div>

              <h2
                style={{
                  fontSize: '18px',
                  fontWeight: 700,
                  margin: '0 0 10px 0',
                  color: 'var(--text)',
                  lineHeight: 1.35,
                }}
              >
                {comp.title}
              </h2>

              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-muted)',
                  lineHeight: 1.55,
                  margin: '0 0 18px 0',
                }}
              >
                {comp.description}
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '16px',
                borderTop: '1px solid var(--border)',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--accent)',
              }}
            >
              <span>Read comparison guide</span>
              <span>→</span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  )
}
