import { telemetryPageUrl } from './telemetry-url'

const measurementId = 'G-T75PM4NWBD'
const scriptId = 'google-analytics-script'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export function startGoogleAnalytics() {
  if (typeof window === 'undefined') return
  const { hostname } = window.location
  if (hostname !== 'www.iconsearch.info' && hostname !== 'iconsearch.info') return
  const pageLocation = telemetryPageUrl(window.location.href)
  if (!pageLocation) return

  const pageReferrer = telemetryPageUrl(document.referrer) || ''
  if (document.getElementById(scriptId)) {
    window.gtag?.('set', { page_location: pageLocation, page_referrer: pageReferrer })
    return window.gtag
  }

  window.dataLayer ??= []
  window.gtag ??= function gtag() {
    // Queue commands in the same format as Google's tag snippet.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments)
  }

  window.gtag('js', new Date())
  window.gtag('config', measurementId, {
    send_page_view: false,
    page_location: pageLocation,
    page_referrer: pageReferrer,
  })

  const script = document.createElement('script')
  script.id = scriptId
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
  document.head.appendChild(script)

  return window.gtag
}
