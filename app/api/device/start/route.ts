import {
  DEVICE_CODE_TTL_MS,
  DEVICE_POLL_INTERVAL_SECONDS,
  WEBFLOW_DEVICE_CODE_PREFIX,
  getErrorText,
  getRequestFingerprint,
  getTrustedClientIp,
  hashOpaqueToken,
  parseExtensionProduct,
  publicJson,
  publicOptions,
  publicSiteUrl,
  randomToken,
} from '@/lib/device-auth'
import { createSupabaseAdminClient } from '@/lib/supabase-admin'

export const runtime = 'nodejs'

export function OPTIONS() {
  return publicOptions()
}

export async function POST(request: Request) {
  const admin = createSupabaseAdminClient()
  if (!admin) {
    console.error('[device-start] Supabase admin configuration is missing.')
    return publicJson({ error: 'Extension sign-in is not configured on the server.' }, { status: 503 })
  }

  let body: Record<string, unknown>
  try {
    const parsed = await request.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return publicJson({ error: 'Invalid JSON body.' }, { status: 400 })
    }
    body = parsed as Record<string, unknown>
  } catch {
    return publicJson({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const product = parseExtensionProduct(body.product)
  if (!product) {
    return publicJson(
      {
        error:
          'Product must be vscode, figma, chrome, framer, raycast, mcp, jetbrains, storybook, canva, tailwind, webflow, adobe, wordpress, penpot, google-slides, sketch, or obsidian.',
      },
      { status: 400 }
    )
  }

  try {
    // Keep the Webflow prefixes and the polling-code shape used by installed clients.
    const deviceCode = (product === 'webflow' ? WEBFLOW_DEVICE_CODE_PREFIX : '') + randomToken()
    const userCode = (product === 'webflow' ? 'wfu_' : 'icu_') + randomToken(16)
    const { data: issued, error } = await admin.rpc('issue_device_pairing', {
      p_device_code_hash: hashOpaqueToken(deviceCode),
      p_browser_code_hash: hashOpaqueToken(userCode),
      p_product: product,
      p_client_name:
        typeof body.clientName === 'string'
          ? body.clientName.trim().slice(0, 80) || 'IconSearch'
          : 'IconSearch',
      p_fingerprint: getRequestFingerprint(request),
      p_limit: getTrustedClientIp(request) ? 30 : 200,
    })
    if (error) {
      console.error('[device-start] issue_device_pairing failed:', getErrorText(error))
      return unavailable()
    }
    if (issued !== true) {
      return publicJson({ error: 'Too many sign-in attempts. Try again shortly.' }, {
        status: 429, headers: { 'Retry-After': String(DEVICE_CODE_TTL_MS / 1000) },
      })
    }

    const verificationUrl = new URL('/connect', publicSiteUrl(request))
    verificationUrl.searchParams.set('product', product)
    verificationUrl.searchParams.set('userCode', userCode)
    return publicJson({
      deviceCode,
      userCode,
      verificationUri: new URL('/connect', verificationUrl).toString(),
      verificationUriComplete: verificationUrl.toString(),
      expiresIn: DEVICE_CODE_TTL_MS / 1000,
      interval: DEVICE_POLL_INTERVAL_SECONDS,
    })
  } catch (error) {
    console.error('[device-start] failed:', getErrorText(error))
    return unavailable()
  }
}

function unavailable() {
  return publicJson({ error: 'Integration sign-in is temporarily unavailable.' }, { status: 503 })
}
