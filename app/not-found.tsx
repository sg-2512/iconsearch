import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="icon-search-intro">
      <h1>Page not found</h1>
      <p>The page may have moved. You can search the catalog or browse the icon libraries.</p>
      <ul className="not-found-links">
        <li><Link href="/icon-search">Search SVG icons</Link></li>
        <li><Link href="/free-svg-icons">Browse icon libraries</Link></li>
        <li><Link href="/blog">Read icon guides</Link></li>
      </ul>
    </main>
  )
}
