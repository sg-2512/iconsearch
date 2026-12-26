import { createServerSupabaseClient } from '@/lib/supabase-server'
import { sameOriginRedirect } from '@/lib/same-origin-redirect'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const next = sameOriginRedirect(url.searchParams.get('next'), url.origin)

  if (code) {
    const supabase = await createServerSupabaseClient()
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) return redirect(next)
    }
  }

  next.searchParams.set('authError', 'Could not complete sign in. Please try again.')
  return redirect(next)
}

function redirect(target: URL) {
  return new Response(null, {
    status: 307,
    headers: { Location: target.pathname + target.search + target.hash, 'Cache-Control': 'no-store' },
  })
}
