export function isSensitivePage(pathname: string) {
  return /^\/(?:connect|account|auth|oauth|api)(?:\/|$)/i.test(pathname)
}

export function telemetryPageUrl(value: string) {
  try {
    const url = new URL(value)
    return isSensitivePage(url.pathname) ? null : `${url.origin}${url.pathname}`
  } catch {
    return null
  }
}
