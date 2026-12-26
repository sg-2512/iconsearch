import { accountJson, requireAccountApiContext, requireSameOrigin } from '@/lib/account-api'

export const runtime = 'nodejs'

export async function GET() {
  const result = await requireAccountApiContext()
  if (!result.ok) return result.response
  const { admin, userId } = result.context
  const { data, error } = await admin.from('extension_sessions')
    .select('id,product,created_at,last_seen_at,expires_at')
    .eq('user_id', userId)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
  if (error) return accountJson({ error: 'Could not load connected devices.' }, { status: 503 })
  return accountJson({ sessions: data })
}

export async function DELETE(request: Request) {
  const rejected = requireSameOrigin(request)
  if (rejected) return rejected
  const result = await requireAccountApiContext()
  if (!result.ok) return result.response

  const id = new URL(request.url).searchParams.get('id') || ''
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) {
    return accountJson({ error: 'Invalid device session.' }, { status: 400 })
  }

  const { admin, userId } = result.context
  const { error } = await admin.from('extension_sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', userId)
    .is('revoked_at', null)
  if (error) return accountJson({ error: 'Could not disconnect the device.' }, { status: 503 })
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
