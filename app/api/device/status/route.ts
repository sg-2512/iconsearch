import {
  EXTENSION_SESSION_TTL_MS,
  getErrorText,
  hashOpaqueToken,
  publicJson,
  publicOptions,
  randomToken,
  DEVICE_POLL_CODE_PATTERN,
} from '@/lib/device-auth'
import { createSupabaseAdminClient } from '@/lib/supabase-admin'

export const runtime = 'nodejs'

export function OPTIONS() {
  return publicOptions()
}

export async function POST(request: Request) {
  const admin = createSupabaseAdminClient()
  if (!admin) {
    return publicJson({ error: 'Extension authentication is not configured.' }, { status: 503 })
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return publicJson({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const deviceCode = typeof body?.deviceCode === 'string' ? body.deviceCode.trim() : ''
  if (!deviceCode) return publicJson({ error: 'Missing device code.' }, { status: 400 })
  if (!DEVICE_POLL_CODE_PATTERN.test(deviceCode)) return publicJson({ status: 'invalid' }, { status: 404 })

  try {
    const codeHash = hashOpaqueToken(deviceCode)
    const { data: device, error } = await admin
      .from('device_codes')
      .select('approved_by,consumed_at,expires_at')
      .eq('code_hash', codeHash)
      .not('browser_code_hash', 'is', null)
      .maybeSingle()

    if (error) throw error
    if (!device) return publicJson({ status: 'invalid' }, { status: 404 })
    if (new Date(device.expires_at).getTime() <= Date.now()) {
      return publicJson({ status: 'expired' }, { status: 410 })
    }
    if (device.consumed_at) return publicJson({ status: 'consumed' }, { status: 410 })
    if (!device.approved_by) return publicJson({ status: 'pending' })

    const sessionToken = randomToken(48)
    const sessionExpiresAt = new Date(Date.now() + EXTENSION_SESSION_TTL_MS)
    const { data, error: consumeError } = await admin.rpc('consume_device_code', {
      p_code_hash: codeHash,
      p_token_hash: hashOpaqueToken(sessionToken),
      p_session_expires_at: sessionExpiresAt.toISOString(),
    })

    if (consumeError) throw consumeError
    const result = Array.isArray(data) ? data[0] : data
    if (!result) throw new Error('No session was returned.')

    return publicJson({
      status: 'authorized',
      token: sessionToken,
      access: {
        product: result.session_product,
        tier: result.entitlement_tier,
        founderNumber: result.entitlement_founder_number,
        expiresAt: result.session_expires_at,
      },
    })
  } catch (error) {
    const message = getErrorText(error)
    if (message.includes('expired_device_code')) return publicJson({ status: 'expired' }, { status: 410 })
    if (message.includes('consumed_device_code')) return publicJson({ status: 'consumed' }, { status: 410 })
    return publicJson({ error: 'Integration sign-in is temporarily unavailable.' }, { status: 503 })
  }
}
