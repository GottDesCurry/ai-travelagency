import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { cookies, headers } from 'next/headers'
import FlightExperience from '@/components/FlightExperience'
import { I18nProvider, LanguageSwitcher } from '@/components/I18nProvider'
import { LOCALE_COOKIE, isLocale, pickLocale, translate, type MessageKey } from '@/lib/i18n'
import ServiceWorker from '@/components/ServiceWorker'
import SiteAnalytics from '@/components/SiteAnalytics'
import { travelpayoutsDriveScript } from '@/lib/affiliate'
import { BRAND, COMPANY } from '@/lib/brand'
import { siteUrl } from '@/lib/site'
import { SHARE_IMAGE } from '@/lib/share-image'
import { jsonLd, siteJsonLd } from '@/lib/ai-visibility'
import { destinationHubFor, seoHubFor } from '@/lib/seo-catalog'
import { exploreText } from '@/lib/i18n-explore'
import { weekendText } from '@/lib/i18n-weekend'
import { Bricolage_Grotesque, Geist, Geist_Mono, Noto_Sans_Tamil } from 'next/font/google'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })
// Display face for page and section headings only; running text stays in Geist.
const display = Bricolage_Grotesque({ variable: '--font-display', subsets: ['latin', 'latin-ext'], axes: ['opsz', 'wdth'] })
// Geist has no Tamil glyphs. The browser only downloads this font when Tamil text is on the page.
const notoTamil = Noto_Sans_Tamil({ variable: '--font-tamil', subsets: ['tamil'], weight: ['400', '500', '600'], preload: false })

// Title and description of the start page; pages without their own title use them too.
const HOME_TITLE = `${BRAND.name} – Flüge und Hotels vergleichen, Reise mit KI planen`
const HOME_DESCRIPTION = 'Flüge und Hotels ab der Schweiz aus mehreren Quellen vergleichen, darunter Google Flights und Booking.com. Mit KI-Reiseplaner und Tagesplan. Gebucht wird direkt beim Anbieter.'

export const metadata = {
  metadataBase: new URL(siteUrl()),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  keywords: ['Reise', 'Flugsuche', 'Hotelsuche', 'KI', 'AI', 'Travelplanner'],
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: siteUrl(),
    siteName: BRAND.name,
    locale: 'de_CH',
    images: [SHARE_IMAGE],
  } satisfies Partial<Metadata['openGraph']>,
  twitter: { card: 'summary_large_image', images: [SHARE_IMAGE.url] },
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: 'black-translucent' },
  icons: { icon: [{ url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' }], apple: '/icons/apple-touch-icon.png' }
} satisfies Metadata

export const viewport: Viewport = { themeColor: '#050c1c' }

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers()
  // Route landing pages (/fluege, /fr/vols, …) set their language in middleware.ts.
  const pageLocale = requestHeaders.get('x-page-locale')
  const locale = isLocale(pageLocale) ? pageLocale : pickLocale((await cookies()).get(LOCALE_COOKIE)?.value, requestHeaders.get('accept-language'))
  const t = (key: MessageKey) => translate(locale, key)
  const drive = travelpayoutsDriveScript()
  return (
    <html lang={locale}>
      {drive && <head><script async src={drive} data-cmp-ab="2"/></head>}
      <body className={`${geistSans.variable} ${geistMono.variable} ${display.variable} ${notoTamil.variable}`}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(siteJsonLd(siteUrl())) }}/>
        <ServiceWorker/>
        <noscript><p className="notice">{t('noscript')}</p></noscript>
        <I18nProvider locale={locale}><FlightExperience>
        <a href="#main-content" className="skip-link">{t('nav.skip')}</a>
        <header className="site-header">
          <Link href="/" className="wordmark" aria-label={t('nav.home')}><span className="brand-icon" aria-hidden="true">{BRAND.initial}</span>{BRAND.wordmark}<span className="brand-dot" aria-hidden="true">.</span></Link>
          <nav aria-label={t('nav.main')}>
            <Link href="/#reise-suche">{t('nav.plan')}</Link>
            <Link href="/#entdecken">{t('nav.discover')}</Link>
            <Link href="/meine-reise">{t('nav.myTrip')}</Link>
            <Link href="/hilfe" className="help-nav">{t('nav.help')}</Link>
          </nav>
          <div className="header-tools">
            <span className="beta-label">BETA</span>
            <LanguageSwitcher/>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <div><Link href="/" className="wordmark">{BRAND.wordmark}.</Link><p>{t('footer.tagline')}</p><p>{t('footer.claim')}</p></div>
          <nav aria-label={t('footer.nav')}>
            <Link href={seoHubFor(locale)}>{t('footer.routes')}</Link>
            <Link href={destinationHubFor(locale)}>{t('footer.destinations')}</Link>
            <Link href="/reiseziele">{exploreText(locale, 'footer')}</Link>
            <Link href="/wochenende">{weekendText(locale, 'footer')}</Link>
            <Link href="/hilfe">{t('footer.help')}</Link>
            <Link href="/impressum">{t('footer.imprint')}</Link>
            <Link href="/datenschutz">{t('footer.privacy')}</Link>
            <Link href="/datenschutz#settings">{t('footer.privacySettings')}</Link>
            <Link href="/agb#terms">{t('footer.terms')}</Link>
            <Link href="/kontakt">{t('footer.contact')}</Link>
          </nav>
          <p className="footer-note footer-disclosure" id="werbehinweis">{t('partner.disclosure')}</p>
          <p className="footer-note">© {new Date().getFullYear()} {BRAND.name} – {COMPANY.street}, {COMPANY.city}</p>
        </footer>
        </FlightExperience></I18nProvider>
        <SiteAnalytics/>
      </body>
    </html>
  )
}
