import { NextResponse, type NextRequest } from 'next/server'
import { seoPageLang } from '@/lib/seo-catalog'

// Route and destination pages have a fixed language per URL (/fluege and /reisen German, /fr/… French, …).
// The layout reads this header so the page language, <html lang> and the menu match the URL
// instead of the visitor's saved language. Any value sent by the client is replaced.
export const PAGE_LOCALE_HEADER = 'x-page-locale'

export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers)
  headers.delete(PAGE_LOCALE_HEADER)
  const lang = seoPageLang(request.nextUrl.pathname)
  if (lang) headers.set(PAGE_LOCALE_HEADER, lang)
  return NextResponse.next({ request: { headers } })
}

export const config = { matcher: ['/fluege/:path*', '/fluege', '/reisen/:path*', '/reisen', '/fr/:path*', '/it/:path*', '/en/:path*'] }
