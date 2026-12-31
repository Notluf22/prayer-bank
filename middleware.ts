import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

function getSafeNextPath(next: string | null): string {
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next
  }
  return '/dashboard'
}

function buildAuthRedirect(request: NextRequest): URL {
  const authUrl = new URL('/auth', request.url)
  const fullPath = `${request.nextUrl.pathname}${request.nextUrl.search}`
  if (fullPath && fullPath !== '/dashboard') {
    authUrl.searchParams.set('next', fullPath)
  }
  return authUrl
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const cookies = request.cookies.getAll()
  const hasSupabaseAuthCookie = cookies.some((c) => c.name.startsWith('sb-'))
  const pathname = request.nextUrl.pathname

  // Fast-path: skip remote Supabase auth round-trip when no session cookie exists
  if (!hasSupabaseAuthCookie) {
    if (pathname.startsWith('/dashboard')) {
      return NextResponse.redirect(buildAuthRedirect(request))
    }
    return response
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookies
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set({ name, value, ...options })
          )
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set({ name, value, ...options })
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // Protect dashboard routes and preserve intended destination (e.g. /dashboard/redeem?code=...)
  if (pathname.startsWith('/dashboard') && !user) {
    return NextResponse.redirect(buildAuthRedirect(request))
  }

  // Redirect away from auth if already logged in
  if (pathname.startsWith('/auth') && user && !pathname.includes('/callback')) {
    const destination = getSafeNextPath(request.nextUrl.searchParams.get('next'))
    return NextResponse.redirect(new URL(destination, request.url))
  }

  return response
}

export const config = {
  matcher: ['/dashboard/:path*', '/auth'],
}
