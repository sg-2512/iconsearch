'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { isSensitivePage } from '../../lib/telemetry-url'

export default function GoogleAdSense({ client }: { client: string }) {
  const pathname = usePathname()
  useEffect(() => {
    if (!pathname || isSensitivePage(pathname)) return
    let loaded = false

    const loadAdSense = () => {
      if (loaded || isSensitivePage(window.location.pathname) || document.getElementById('google-adsense-script')) return
      loaded = true
      cleanup()

      const script = document.createElement('script')
      script.id = 'google-adsense-script'
      script.async = true
      script.crossOrigin = 'anonymous'
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`
      document.head.appendChild(script)
    }

    const events = ['scroll', 'touchstart', 'pointerdown', 'mousemove', 'keydown', 'click']
    const options: AddEventListenerOptions = { passive: true, once: true }

    events.forEach((event) => window.addEventListener(event, loadAdSense, options))

    function cleanup() {
      events.forEach((event) => window.removeEventListener(event, loadAdSense))
    }

    return cleanup
  }, [client, pathname])

  return null
}
