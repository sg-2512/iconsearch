export function sameOriginRedirect(value: string | null, origin: string) {
  if (value?.startsWith('/') && !value.startsWith('//') && !/[\\\x00-\x1f\x7f]/.test(value)) {
    const target = new URL(value, origin)
    if (target.origin === origin && !target.pathname.startsWith('//')) return target
  }

  return new URL('/account', origin)
}
