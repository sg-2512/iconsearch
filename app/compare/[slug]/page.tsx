import Link from 'next/link'
import { notFound } from 'next/navigation'
import { COMPARISONS, getComparisonBySlug } from '../../../data/comparisons'
import { resolveLibraryMeta } from '../../../data/library-catalog'
import { createPageMetadata, generateBreadcrumbSchema, generateFAQSchema, SITE_URL } from '../../../lib/seo'
import { getDynamicYear } from '../../../lib/date'

export const dynamicParams = false

export async function generateStaticParams() {
  return COMPARISONS.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const comp = getComparisonBySlug(slug)
  if (!comp) return {}

  const year = getDynamicYear()

  return createPageMetadata({
    title: `${comp.title} (${year})`,
    description: comp.description,
    path: `/compare/${comp.slug}`,
    type: 'article',
    keywords: [
      `${comp.libA.name} vs ${comp.libB.name}`,
      `${comp.libA.name} comparison`,
      `${comp.libB.name} comparison`,
      comp.libA.packageNpm,
      comp.libB.packageNpm,
      'react icon library comparison',
      'svg icons comparison',
      'tree shaking icons',
    ],
  })
}

export default async function ComparisonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const comp = getComparisonBySlug(slug)
  if (!comp) notFound()

  const currentYear = getDynamicYear()
  const metaA = resolveLibraryMeta(comp.libA.slug)
  const metaB = resolveLibraryMeta(comp.libB.slug)

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Comparisons', url: '/compare' },
    { name: `${comp.libA.name} vs ${comp.libB.name}`, url: `/compare/${comp.slug}` },
  ])

  const faqSchema = generateFAQSchema(comp.faqs)

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: `${comp.title} (${currentYear})`,
    description: comp.description,
    author: {
      '@type': 'Organization',
      name: 'IconSearch Engineering',
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'IconSearch',
      url: SITE_URL,
    },
    dateModified: '2026-09-27',
  }

  return (
    <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '40px 24px' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([breadcrumbsSchema, faqSchema, articleSchema]),
        }}
      />

      {/* Breadcrumb Bar */}
      <nav style={{ marginBottom: '24px', fontSize: '13px', color: 'var(--text-muted)' }}>
        <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Home</Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <Link href="/compare" style={{ color: 'inherit', textDecoration: 'none' }}>Comparisons</Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <span style={{ color: 'var(--text)' }}>{comp.libA.name} vs {comp.libB.name}</span>
      </nav>

      {/* Header */}
      <header style={{ marginBottom: '40px', paddingBottom: '32px', borderBottom: '1px solid var(--border)' }}>
        <div
          style={{
            display: 'inline-block',
            fontSize: '12px',
            color: 'var(--accent)',
            fontFamily: 'var(--font-mono, monospace)',
            letterSpacing: '1px',
            marginBottom: '12px',
            fontWeight: 700,
          }}
        >
          ARCHITECTURE COMPARISON & BENCHMARK ({currentYear})
        </div>
        <h1
          style={{
            fontSize: 'clamp(28px, 4vw, 42px)',
            fontWeight: 800,
            margin: '0 0 16px 0',
            lineHeight: 1.2,
            color: 'var(--text)',
            letterSpacing: '-0.5px',
          }}
        >
          {comp.title}
        </h1>
        <p style={{ fontSize: '17px', color: 'var(--text-muted)', lineHeight: 1.6, margin: 0, maxWidth: '850px' }}>
          {comp.subtitle}
        </p>
      </header>

      {/* Quick Verdict Box */}
      <section
        style={{
          padding: '24px 28px',
          borderRadius: '16px',
          background: 'rgba(99, 102, 241, 0.05)',
          border: '1px solid rgba(99, 102, 241, 0.2)',
          marginBottom: '48px',
        }}
      >
        <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 8px 0', color: 'var(--accent)' }}>
          Quick Verdict
        </h2>
        <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.65, color: 'var(--text)' }}>
          {comp.verdict}
        </p>
      </section>

      {/* Side-by-Side Comparison Matrix */}
      <section style={{ marginBottom: '56px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '20px', color: 'var(--text)' }}>
          Side-by-Side Technical Matrix
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '14px',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              overflow: 'hidden',
            }}
          >
            <thead>
              <tr style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '16px 20px', width: '25%', color: 'var(--text-muted)', fontWeight: 600 }}>Feature</th>
                <th style={{ padding: '16px 20px', width: '37.5%', color: 'var(--accent)', fontWeight: 700, fontSize: '16px' }}>
                  {comp.libA.name}
                </th>
                <th style={{ padding: '16px 20px', width: '37.5%', color: '#38bdf8', fontWeight: 700, fontSize: '16px' }}>
                  {comp.libB.name}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text)' }}>Total Icons</td>
                <td style={{ padding: '14px 20px', fontWeight: 700, color: 'var(--text)' }}>
                  {comp.libA.iconCount.toLocaleString()} vector glyphs
                </td>
                <td style={{ padding: '14px 20px', fontWeight: 700, color: 'var(--text)' }}>
                  {comp.libB.iconCount.toLocaleString()} vector glyphs
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-card)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text)' }}>License</td>
                <td style={{ padding: '14px 20px' }}>
                  <span style={{ fontFamily: 'var(--font-mono, monospace)', fontWeight: 600 }}>{comp.libA.license}</span> (Commercial Safe)
                </td>
                <td style={{ padding: '14px 20px' }}>
                  <span style={{ fontFamily: 'var(--font-mono, monospace)', fontWeight: 600 }}>{comp.libB.license}</span> (Commercial Safe)
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text)' }}>Design Grid</td>
                <td style={{ padding: '14px 20px' }}>{comp.libA.gridSize}</td>
                <td style={{ padding: '14px 20px' }}>{comp.libB.gridSize}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-card)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text)' }}>Stroke Width</td>
                <td style={{ padding: '14px 20px' }}>{comp.libA.strokeWidth}</td>
                <td style={{ padding: '14px 20px' }}>{comp.libB.strokeWidth}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text)' }}>Style Weights</td>
                <td style={{ padding: '14px 20px' }}>{comp.libA.weights.join(', ')}</td>
                <td style={{ padding: '14px 20px' }}>{comp.libB.weights.join(', ')}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-card)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text)' }}>React NPM Package</td>
                <td style={{ padding: '14px 20px', fontFamily: 'var(--font-mono, monospace)', color: 'var(--accent)' }}>
                  npm i {comp.libA.packageNpm}
                </td>
                <td style={{ padding: '14px 20px', fontFamily: 'var(--font-mono, monospace)', color: '#38bdf8' }}>
                  npm i {comp.libB.packageNpm}
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text)' }}>Bundle Impact</td>
                <td style={{ padding: '14px 20px' }}>{comp.libA.bundleImpact}</td>
                <td style={{ padding: '14px 20px' }}>{comp.libB.bundleImpact}</td>
              </tr>
              <tr style={{ background: 'var(--bg-card)' }}>
                <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text)' }}>Best Suited For</td>
                <td style={{ padding: '14px 20px', lineHeight: 1.5 }}>{comp.libA.bestFor}</td>
                <td style={{ padding: '14px 20px', lineHeight: 1.5 }}>{comp.libB.bestFor}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Visual Side-by-Side Glyph Preview */}
      <section style={{ marginBottom: '56px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 6px 0', color: 'var(--text)' }}>
              Visual Comparison: Common Glyphs
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '14px' }}>
              Side-by-side rendering of identical icon concepts to compare stroke weights and corner rounding
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '16px',
          }}
        >
          {comp.commonIcons.map((iconName) => {
            const previewA = `/api/svg/${encodeURIComponent(metaA?.id || comp.libA.slug)}/${encodeURIComponent(iconName)}`
            const previewB = `/api/svg/${encodeURIComponent(metaB?.id || comp.libB.slug)}/${encodeURIComponent(iconName)}`
            const cleanName = iconName.replace(/-/g, ' ')

            return (
              <div
                key={iconName}
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-card)',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 600, textTransform: 'capitalize', color: 'var(--text)', marginBottom: '14px', textAlign: 'center' }}>
                  {cleanName}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
                  <Link
                    href={`/icons/${comp.libA.slug}/${iconName}`}
                    title={`${comp.libA.name} ${cleanName} icon`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textDecoration: 'none',
                      color: 'inherit',
                    }}
                  >
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '8px',
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        marginBottom: '6px',
                      }}
                    >
                      <img src={previewA} alt={`${comp.libA.name} ${iconName}`} width={24} height={24} loading="lazy" />
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{comp.libA.name}</span>
                  </Link>

                  <div style={{ fontSize: '12px', color: 'var(--border)', fontWeight: 700 }}>vs</div>

                  <Link
                    href={`/icons/${comp.libB.slug}/${iconName}`}
                    title={`${comp.libB.name} ${cleanName} icon`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textDecoration: 'none',
                      color: 'inherit',
                    }}
                  >
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '8px',
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        marginBottom: '6px',
                      }}
                    >
                      <img src={previewB} alt={`${comp.libB.name} ${iconName}`} width={24} height={24} loading="lazy" />
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{comp.libB.name}</span>
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* In-depth Strengths Breakdown */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', marginBottom: '56px' }}>
        <div
          style={{
            padding: '24px',
            borderRadius: '16px',
            border: '1px solid var(--border)',
            background: 'var(--bg-card)',
          }}
        >
          <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 16px 0', color: 'var(--accent)' }}>
            Why Choose {comp.libA.name}?
          </h3>
          <ul style={{ margin: 0, paddingLeft: '20px', lineHeight: 1.6, fontSize: '14px', color: 'var(--text-muted)' }}>
            {comp.libA.primaryStrengths.map((str, idx) => (
              <li key={idx} style={{ marginBottom: '10px' }}>
                <strong style={{ color: 'var(--text)' }}>{str}</strong>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: '20px' }}>
            <Link
              href={`/icons/${comp.libA.slug}`}
              style={{
                display: 'inline-block',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--accent)',
                textDecoration: 'none',
              }}
            >
              Browse all {comp.libA.name} ({comp.libA.iconCount.toLocaleString()}) →
            </Link>
          </div>
        </div>

        <div
          style={{
            padding: '24px',
            borderRadius: '16px',
            border: '1px solid var(--border)',
            background: 'var(--bg-card)',
          }}
        >
          <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 16px 0', color: '#38bdf8' }}>
            Why Choose {comp.libB.name}?
          </h3>
          <ul style={{ margin: 0, paddingLeft: '20px', lineHeight: 1.6, fontSize: '14px', color: 'var(--text-muted)' }}>
            {comp.libB.primaryStrengths.map((str, idx) => (
              <li key={idx} style={{ marginBottom: '10px' }}>
                <strong style={{ color: 'var(--text)' }}>{str}</strong>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: '20px' }}>
            <Link
              href={`/icons/${comp.libB.slug}`}
              style={{
                display: 'inline-block',
                fontSize: '13px',
                fontWeight: 600,
                color: '#38bdf8',
                textDecoration: 'none',
              }}
            >
              Browse all {comp.libB.name} ({comp.libB.iconCount.toLocaleString()}) →
            </Link>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section style={{ marginBottom: '56px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 20px 0', color: 'var(--text)' }}>
          Frequently Asked Questions
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {comp.faqs.map((faq, idx) => (
            <div
              key={idx}
              style={{
                padding: '20px 24px',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
              }}
            >
              <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 8px 0', color: 'var(--text)' }}>
                {faq.q}
              </h3>
              <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Related Comparisons Footer */}
      <section style={{ paddingTop: '32px', borderTop: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px', color: 'var(--text)' }}>
          Explore Other Comparisons
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          {COMPARISONS.filter((c) => c.slug !== comp.slug).map((c) => (
            <Link
              key={c.slug}
              href={`/compare/${c.slug}`}
              style={{
                fontSize: '13px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                background: 'var(--bg-card)',
                color: 'var(--text)',
                textDecoration: 'none',
                fontWeight: 500,
              }}
            >
              {c.libA.name} vs {c.libB.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
