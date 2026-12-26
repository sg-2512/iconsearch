import {
  getCanvaOauthConfig,
  getOauthClientCredentials,
  hashOauthToken,
  oauthJson,
  validateOauthClient,
} from '@/lib/canva-oauth'
import { createSupabaseAdminClient } from '@/lib/supabase-admin'

export const runtime = 'nodejs'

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
    return oauthJson({ error: 'invalid_client' }, 401)
  }

  const token = body.get('token') || ''
  if (!token) return oauthJson({ error: 'invalid_request' }, 400)

  try {
    const { error } = await admin.rpc('revoke_canva_grant', {
      p_client_id: config.clientId,
      p_token_hash: hashOauthToken(token, config),
    })
    if (error) throw error

    return new Response(null, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        Pragma: 'no-cache',
      },
    })
  } catch {
    return oauthJson({ error: 'server_error' }, 500)
  }
}
