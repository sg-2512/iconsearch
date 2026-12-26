import Link from 'next/link'
import { allLibraries, SEARCHABLE_ICON_COUNT } from '../../data/library-catalog'
import { createPageMetadata, generateBreadcrumbSchema } from '../../lib/seo'

const libraries = [...allLibraries].sort((a, b) => a.name.localeCompare(b.name, 'en'))

export function generateMetadata() {
  return createPageMetadata({
    title: 'Site Directory — SVG Icon Libraries, Guides and Tools',
    description: 'Browse every IconSearch icon library, framework guide, search tool, logo maker, and open-source license resource.',
    path: '/directory',
    keywords: [
      'iconsearch directory',
      'icon libraries list',
      'all svg icon sets',
      'developer icon guides',
      'icon search sitemap',
      'open source icon catalog',
    ],
  })
}

export default function DirectoryPage() {
  const breadcrumbs = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Site directory', url: '/directory' },
  ])

  return (
    <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px clamp(16px, 4vw, 48px)' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" style={{ display: 'flex', gap: '8px', fontSize: '13px', fontFamily: 'JetBrains Mono, monospace', marginBottom: '24px' }}>
        <Link href="/" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Home</Link>
        <span style={{ color: 'var(--text-dim)' }}>/</span>
        <span aria-current="page" style={{ color: 'var(--accent)' }}>Directory</span>
      </nav>

      {/* Hero */}
      <section style={{ margin: '0 0 48px', paddingBottom: '48px', borderBottom: '1px solid var(--border)' }}>
        <h1 style={{ fontSize: 'clamp(36px, 5vw, 56px)', fontWeight: 800, lineHeight: 1.1, marginBottom: '24px' }}>
          IconSearch site directory
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '16px', maxWidth: '600px', lineHeight: 1.8 }}>
          Find an icon library, learn how to use SVGs in your framework, or open an IconSearch tool.
        </p>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '48px' }}>
        
        {/* Core Pages */}
        <section>
          <h2 style={{ fontSize: '14px', color: 'var(--text)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '1px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
            CORE PAGES
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link href="/" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Homepage</Link>
            <Link href="/icon-search" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Search All Icons ({SEARCHABLE_ICON_COUNT.toLocaleString('en-US')})</Link>
            <Link href="/logo-maker" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Logo & App Icon Maker</Link>
            <Link href="/free-svg-icons" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Browse All Libraries</Link>
            <Link href="/categories" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Browse Icon Categories</Link>
            <Link href="/compare" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Compare Icon Libraries</Link>
            <Link href="/stats" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Global Statistics</Link>
            <Link href="/licenses" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Open Source License Guide</Link>
            <Link href="/blog" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Blog</Link>
          </div>
        </section>

        {/* Framework Guides */}
        <section>
          <h2 style={{ fontSize: '14px', color: 'var(--text)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '1px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
            FRAMEWORK GUIDES
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link href="/react-icons" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>React Icons Guide</Link>
            <Link href="/nextjs-icons" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Next.js Icons Guide</Link>
            <Link href="/vue-icons" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Vue Icons Guide</Link>
            <Link href="/svelte-icons" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Svelte Icons Guide</Link>
            <Link href="/tailwind-icons" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Tailwind CSS Icons Guide</Link>
            <Link href="/typescript-icons" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>TypeScript Icons Guide</Link>
          </div>
        </section>

        {/* Integrations & Plugins */}
        <section>
          <h2 style={{ fontSize: '14px', color: 'var(--text)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '1px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
            INTEGRATIONS & EXTENSIONS
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link href="/agents" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Icons for AI Agents</Link>
            <Link href="/docs/agents" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Agent Setup & MCP Guide</Link>
            <Link href="/vscode-extension" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>VS Code Extension</Link>
            <Link href="/figma-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Figma Plugin</Link>
            <Link href="/chrome-extension" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Chrome Extension</Link>
            <Link href="/framer-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Framer Plugin</Link>
            <Link href="/framer-template" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Framer Portfolio Template</Link>
            <Link href="/webflow-extension" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Webflow Designer Extension</Link>
            <Link href="/canva-app" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Canva App</Link>
            <Link href="/adobe-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Adobe Express Add-on</Link>
            <Link href="/raycast-extension" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Raycast Extension</Link>
            <Link href="/jetbrains-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>JetBrains Plugin</Link>
            <Link href="/penpot-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Penpot Plugin</Link>
            <Link href="/sketch-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Sketch Plugin</Link>
            <Link href="/obsidian-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Obsidian Plugin</Link>
            <Link href="/tailwind-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Tailwind Plugin</Link>
            <Link href="/storybook-addon" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Storybook Add-on</Link>
            <Link href="/shopify-extension" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Shopify Extension</Link>
            <Link href="/wordpress-plugin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>WordPress Plugin</Link>
            <Link href="/powerpoint-addin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>PowerPoint Add-in</Link>
            <Link href="/google-slides-addon" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Google Slides Add-on</Link>
          </div>
        </section>

        {/* Legal & About */}
        <section>
          <h2 style={{ fontSize: '14px', color: 'var(--text)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '1px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
            ABOUT & LEGAL
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link href="/about" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>About IconSearch</Link>
            <Link href="/contact" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Contact Us</Link>
            <Link href="/privacy-policy" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Privacy Policy</Link>
            <Link href="/terms" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '14px' }}>Terms of Service</Link>
          </div>
        </section>

      </div>

      <section style={{ marginTop: '48px' }} aria-labelledby="directory-libraries">
        <h2 id="directory-libraries">Icon libraries</h2>
        <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: '12px 24px', listStyle: 'none', padding: 0, marginTop: '16px' }}>
          {libraries.map((library) => (
            <li key={library.slug}>
              <Link href={`/icons/${library.slug}`} prefetch={false} style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                {library.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
