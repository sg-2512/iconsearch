import { DEVICE_USER_CODE_PATTERN, getErrorText, hashOpaqueToken, parseExtensionProduct } from '@/lib/device-auth'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { createSupabaseAdminClient } from '@/lib/supabase-admin'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return Response.json({ error: 'Invalid request origin.' }, { status: 403 })
  }

  const supabase = await createServerSupabaseClient()
  const admin = createSupabaseAdminClient()
  if (!supabase || !admin) return unavailable()

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
  const userId = claimsData?.claims?.sub
  if (claimsError || typeof userId !== 'string') {
    return Response.json({ error: 'Sign in before approving this device.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const userCode = typeof body?.userCode === 'string' ? body.userCode.trim() : ''
  const product = parseExtensionProduct(body?.product)
  if (!product || !DEVICE_USER_CODE_PATTERN.test(userCode)) {
    return Response.json({ error: 'Start a new sign-in from your integration.' }, { status: 400 })
  }

  try {
    const { data, error } = await admin.rpc('approve_device_pairing', {
      p_browser_code_hash: hashOpaqueToken(userCode),
      p_user_id: userId,
      p_product: product,
    })
    if (error) throw error
    const entitlement = Array.isArray(data) ? data[0] : data
    if (!entitlement) return unavailable()
    return Response.json({
      product: entitlement.product_id,
      tier: entitlement.entitlement_tier,
      status: entitlement.entitlement_status,
      founderNumber: entitlement.entitlement_founder_number,
      expiresAt: entitlement.entitlement_expires_at,
    })
  } catch (error) {
    const message = getErrorText(error)
    if (/expired_device_code|consumed_device_code/.test(message)) {
      return Response.json({ error: 'This link expired or was used. Start a new sign-in from your integration.' }, { status: 410 })
    }
    if (message.includes('invalid_device_code')) {
      return Response.json({ error: 'This sign-in link is invalid.' }, { status: 400 })
    }
    if (message.includes('device_code_already_approved')) {
      return Response.json({ error: 'This sign-in link was already approved.' }, { status: 409 })
    }
    return unavailable()
  }
}

function unavailable() {
  return Response.json({ error: 'Integration sign-in is temporarily unavailable.' }, { status: 503 })
}
