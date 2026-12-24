import { NextResponse, type NextRequest } from 'next/server'
import { seoPageLang } from '@/lib/seo-catalog'

// Route and destination pages have a fixed language per URL (/fluege and /reisen German, /fr/… French, …).
// The layout reads this header so the page language, <html lang> and the menu match the URL
// instead of the visitor's saved language. Any value sent by the client is replaced.
export const PAGE_LOCALE_HEADER = 'x-page-locale'

// Every API call can use up a paid or limited allowance (OpenAI, SerpApi, RapidAPI). Browsers say when
// a request was started by another website; such requests are refused, so nobody can let the
// visitors of their own site use up our limits. Partner redirect and status are harmless.
const OPEN_API = new Set(['/api/go', '/api/status'])

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname.startsWith('/api/')) {
    if (request.headers.get('sec-fetch-site') === 'cross-site' && !OPEN_API.has(pathname)) return NextResponse.json({ error: 'Anfragen von fremden Webseiten sind nicht erlaubt.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
    return NextResponse.next()
  }
  const headers = new Headers(request.headers)
  headers.delete(PAGE_LOCALE_HEADER)
  const lang = seoPageLang(pathname)
  if (lang) headers.set(PAGE_LOCALE_HEADER, lang)
  return NextResponse.next({ request: { headers } })
}

export const config = { matcher: ['/api/:path*', '/fluege/:path*', '/fluege', '/reisen/:path*', '/reisen', '/fr/:path*', '/it/:path*', '/en/:path*'] }
