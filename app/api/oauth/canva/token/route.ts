import {
  CANVA_OAUTH_ACCESS_TTL_SECONDS,
  CANVA_OAUTH_REFRESH_TTL_SECONDS,
  getCanvaOauthConfig,
  getOauthClientCredentials,
  hashOauthToken,
  oauthJson,
  parseScope,
  randomOauthToken,
  validateOauthClient,
  verifyPkce,
} from '@/lib/canva-oauth'
import { createSupabaseAdminClient } from '@/lib/supabase-admin'

export const runtime = 'nodejs'

type AdminClient = NonNullable<ReturnType<typeof createSupabaseAdminClient>>
export async function POST(request: Request) {
  const config = getCanvaOauthConfig()
  const admin = createSupabaseAdminClient()
  if (!config || !admin) {
    return oauthJson({ error: 'temporarily_unavailable' }, 503)
  }

  let body: URLSearchParams
  try {
    body = new URLSearchParams(await request.text())
  } catch {
    return oauthJson({ error: 'invalid_request' }, 400)
  }

  const credentials = getOauthClientCredentials(request, body)
  if (!validateOauthClient(credentials, config)) {
    return new Response(JSON.stringify({ error: 'invalid_client' }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        Pragma: 'no-cache',
        'WWW-Authenticate': 'Basic realm="IconSearch OAuth"',
      },
    })
  }

  try {
    const grantType = body.get('grant_type')
    if (grantType === 'authorization_code') {
      return await redeemAuthorizationCode(admin, config, body)
    }
    if (grantType === 'refresh_token') {
      return await rotateRefreshToken(admin, config, body)
    }
    return oauthJson({ error: 'unsupported_grant_type' }, 400)
  } catch {
    return oauthJson({ error: 'server_error' }, 500)
  }
}

async function redeemAuthorizationCode(admin: AdminClient, config: Config, body: URLSearchParams) {
  const code = body.get('code') || ''
  const redirectUri = body.get('redirect_uri') || ''
  const codeVerifier = body.get('code_verifier') || ''
  if (!code || !redirectUri || !codeVerifier) return oauthJson({ error: 'invalid_request' }, 400)

  const { data, error } = await admin.from('oauth_authorization_codes')
    .select('id,redirect_uri,code_challenge')
    .eq('code_hash', hashOauthToken(code, config))
    .eq('client_id', config.clientId)
    .maybeSingle()
  if (error) throw error
  if (!data || data.redirect_uri !== redirectUri || !verifyPkce(codeVerifier, data.code_challenge)) {
    return oauthJson({ error: 'invalid_grant' }, 400)
  }

  return exchange(admin, config, data.id, null, [])
}

type Config = NonNullable<ReturnType<typeof getCanvaOauthConfig>>

function rotateRefreshToken(admin: AdminClient, config: Config, body: URLSearchParams) {
  const refreshToken = body.get('refresh_token') || ''
  if (!refreshToken) return oauthJson({ error: 'invalid_request' }, 400)
  return exchange(admin, config, null, hashOauthToken(refreshToken, config), parseScope(body.get('scope') || ''))
}

async function exchange(admin: AdminClient, config: Config, codeId: string | null, previousHash: string | null, scope: string[]) {
  const accessToken = randomOauthToken()
  const refreshToken = randomOauthToken()
  const now = Date.now()
  const { data, error } = await admin.rpc('exchange_canva_tokens', {
    p_client_id: config.clientId,
    p_code_id: codeId,
    p_previous_hash: previousHash,
    p_requested_scope: scope,
    p_refresh_hash: hashOauthToken(refreshToken, config),
    p_access_hash: hashOauthToken(accessToken, config),
    p_refresh_expires_at: new Date(now + CANVA_OAUTH_REFRESH_TTL_SECONDS * 1000).toISOString(),
    p_access_expires_at: new Date(now + CANVA_OAUTH_ACCESS_TTL_SECONDS * 1000).toISOString(),
  })
  if (error) throw error
  if (data === 'invalid_grant' || data === 'invalid_scope') return oauthJson({ error: data }, 400)
  if (typeof data !== 'string' || !data) return oauthJson({ error: 'server_error' }, 500)
  return oauthJson({
    token_type: 'Bearer',
    access_token: accessToken,
    expires_in: CANVA_OAUTH_ACCESS_TTL_SECONDS,
    refresh_token: refreshToken,
    refresh_token_expires_in: CANVA_OAUTH_REFRESH_TTL_SECONDS,
    scope: data,
  })
}
