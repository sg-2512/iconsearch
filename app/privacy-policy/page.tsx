import { createPageMetadata } from '../../lib/seo'

export const metadata = createPageMetadata({
  title: 'Privacy Policy — IconSearch',
  description: 'Privacy policy for IconSearch. Learn how we collect, use, and safeguard your data when using our vector SVG search platform and developer integrations.',
  path: '/privacy-policy',
})

export default function PrivacyPolicyPage() {
  return (
    <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 48px' }}>

      <section style={{ marginBottom: '48px', paddingBottom: '48px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: '12px', color: 'var(--accent)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '2px', marginBottom: '12px' }}>
          LEGAL
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 800, lineHeight: 1.1, marginBottom: '16px' }}>
          Privacy Policy
        </h1>
        <p style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', fontSize: '13px' }}>
          Last updated: December 11, 2026
        </p>
      </section>

      <article style={{ maxWidth: '720px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
        {[
          {
            title: '1. Introduction',
            content: 'Welcome to IconSearch ("we", "our", or "us"). IconSearch is an open-source icon discovery engine and developer productivity platform. This Privacy Policy explains how we collect, use, store, and protect information when you visit iconsearch.info or connect using our developer integrations. By using the Platform, you agree to the practices described in this policy.'
          },
          {
            title: '2. Information We Collect',
            content: "Supabase stores account information such as your email address, user ID, and authentication timestamps. When you connect an integration, we store its product, session status, and timestamps. Pairing codes and credentials are stored as hashes. We use a hash of the client IP for rate limiting when it is available from our hosting provider. On public pages, Google Analytics and Vercel Web Analytics measure page paths and aggregate activity such as search result counts and export formats."
          },
          {
            title: '3. Authentication & Security Architecture',
            content: "Integration pairing uses separate browser approval and private polling codes. You can disconnect an active device in Account > Connected devices. Agent API keys can be revoked in Account > API keys. You can remove the Canva connection in Canva."
          },
          {
            title: '4. Cookies & Local Browser Storage',
            content: 'We use first-party HTTP cookies and LocalStorage to:\n\n• Maintain your active Supabase user session.\n• Persist local UI settings (such as dark mode preferences, active customizer settings, and local cart items).\n\nThird-party cookies may be set by Google Analytics for traffic analysis and Google AdSense for displaying contextual advertisements. You can disable third-party cookies in your browser settings or opt out of Google Analytics via tools.google.com/dlpage/gaoptout.'
          },
          {
            title: '5. Google AdSense & Advertising',
            content: 'IconSearch partners with Google AdSense to display contextual advertisements on public pages to help fund server bandwidth and maintenance of our free open-source database. Google AdSense may use cookies, web beacons, and unique advertising identifiers to serve ads based on prior visits to our website or other sites on the internet. Users may opt out of personalized advertising by visiting Google Ad Settings (adssettings.google.com) or the Network Advertising Initiative (optout.networkadvertising.org).'
          },
          {
            title: '6. How We Use Your Information',
            content: "We use account and security data to sign users in, connect integrations, and protect the service from abuse. We use aggregate activity to improve search and exports. When a Shopify store displays this integration, the visitor’s browser sends requests for the merchant’s selected icon IDs to IconSearch. Sites using IconSearch Tailwind masks request the referenced icons from IconSearch or the configured icon provider. These requests share ordinary network information, including the visitor’s IP address, with the service receiving the request."
          },
          {
            title: '7. Data Sharing and Third Parties',
            content: "Supabase provides database storage and authentication. Google Analytics, Google AdSense, and Vercel Web Analytics process traffic measurement or advertising on public pages. Cloudflare and Vercel provide edge routing, caching, and abuse protection. Some integrations can request icon previews from upstream CDNs. Pairing, sign-in, OAuth consent, and account pages exclude website analytics and ads."
          },
          {
            title: '8. Data Retention and Deletion Rights',
            content: "We retain account records while your account is active. Our retention schedule removes historical search and export logs older than 30 days and old rate-limit records. To request an account data export or deletion, email iconsearchinfo@gmail.com."
          },
          {
            title: '9. GDPR & CCPA/CPRA Privacy Rights',
            content: 'If you reside in the European Economic Area (EEA), United Kingdom, or California, you have statutory rights under GDPR and CCPA, including rights to access, rectify, port, or erase your data, and to restrict or object to certain processing. To exercise these rights, contact us at iconsearchinfo@gmail.com.'
          },
          {
            title: '10. Children\'s Privacy',
            content: 'IconSearch is a professional technical platform intended for developers and designers. We do not knowingly collect or solicit personal information from children under 13. If we discover personal data from a child under 13, we will delete it immediately.'
          },
          {
            title: '11. Policy Updates',
            content: 'We may update this Privacy Policy periodically to reflect infrastructure or legal updates. Material updates will be indicated by revising the "Last updated" date at the top of this page.'
          },
          {
            title: '12. Contact Us',
            content: 'For privacy inquiries, data deletion requests, or security reports:\n\n📧 Email: iconsearchinfo@gmail.com\n🌐 Contact Form: https://iconsearch.info/contact\n📍 Operating from: India (Solo Founder / Independent Builder)'
          },
        ].map(section => (
          <div key={section.title}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px', color: 'var(--text)', fontFamily: 'JetBrains Mono, monospace' }}>
              {section.title}
            </h2>
            {section.content.split('\n\n').map((para, i) => (
              <p key={i} style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.8, marginBottom: '12px' }}>
                {para}
              </p>
            ))}
          </div>
        ))}
      </article>

    </main>
  )
}
