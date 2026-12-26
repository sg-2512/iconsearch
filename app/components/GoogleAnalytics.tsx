'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { startGoogleAnalytics } from '../../lib/google-analytics'
import { Analytics } from '@vercel/analytics/next'
import { isSensitivePage, telemetryPageUrl } from '../../lib/telemetry-url'

export default function GoogleAnalytics() {
  const pathname = usePathname()
  const previousPath = useRef<string | null>(null)

  useEffect(() => {
    if (!pathname || previousPath.current === pathname) return
    if (isSensitivePage(pathname)) {
      previousPath.current = null
      return
    }

    let previous = previousPath.current
    if (!previous && document.referrer) {
      const referrer = new URL(document.referrer)
      if (referrer.origin === window.location.origin) previous = referrer.pathname
    }
    previousPath.current = pathname

    const gtag = startGoogleAnalytics()
    gtag?.('event', 'page_view', { page_location: telemetryPageUrl(window.location.href) })
    const article = pathname.match(/^\/blog\/([^/]+)$/)?.[1]
    const previousArticle = previous?.match(/^\/blog\/([^/]+)$/)?.[1]

    if (article) gtag?.('event', 'blog_article_view', { article_slug: article })
    if (previousArticle && /^\/(?:icons(?:\/|$)|icon-search$|free-svg-icons$|categories(?:\/|$))/.test(pathname)) {
      gtag?.('event', 'blog_catalog_continue', { article_slug: previousArticle, catalog_path: pathname })
    }
  }, [pathname])

  return pathname && !isSensitivePage(pathname) ? <Analytics beforeSend={(event) => {
    const url = telemetryPageUrl(event.url)
    return url && !isSensitivePage(window.location.pathname) ? { ...event, url } : null
  }} /> : null
}
