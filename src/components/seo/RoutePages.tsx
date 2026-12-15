import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { aviasalesFoundDay, foundDayLabel } from '@/lib/affiliate'
import { BRAND } from '@/lib/brand'
import { cityName, countryName, DEST_BASE, destinationPath, relatedRoutes, routeBySlug, routePath, searchHref, SEO_BASE, SEO_LANGS, SEO_ORIGINS, SEO_ROUTES, slugify, type SeoLang, type SeoRoute } from '@/lib/seo-catalog'
import { cheapestDays, cheapestPerMonth, type RoutePrice } from '@/lib/seo-routes'
import { DESTINATION_TEXTS } from '@/lib/seo-destination-texts'
import { ROUTE_TEXTS } from '@/lib/seo-texts'
import { routePrices, routeTours } from '@/lib/route-data'
import { siteUrl } from '@/lib/site'
import type { Tour } from '@/lib/viator'

// Route landing pages in German (/fluege), French (/fr/vols), Italian (/it/voli) and English
// (/en/flights). The page files in app/ only pass the language.

export type RouteParams = { params: Promise<{ route: string }> }
export const routeParams = (lang: SeoLang) => SEO_ROUTES.map(route => ({ route: routeSlugFor(route, lang) }))
const routeSlugFor = (route: SeoRoute, lang: SeoLang) => routePath(route, lang).slice(SEO_BASE[lang].length + 1)

/** hreflang links: the same page in every language, German as the default. */
export function languages(path: (lang: SeoLang) => string): Record<string, string> {
  const base = siteUrl()
  return { ...Object.fromEntries(SEO_LANGS.map(lang => [lang, `${base}${path(lang)}`])), 'x-default': `${base}${path('de')}` }
}

/** Day a traveller found the price (from the Aviasales link), «–» when the link does not say. */
export const foundCell = (link: string, format: string) => { const day = aviasalesFoundDay(link); return day ? foundDayLabel(day, format) : '–' }
export const money = (price: RoutePrice | Tour, format: string) => `${price.currency} ${price.price.toLocaleString(format, { maximumFractionDigits: 0 })}`
export const dayLabel = (date: string, format: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString(format, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const monthLabel = (month: string, format: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString(format, { month: 'long', year: 'numeric', timeZone: 'UTC' })

export async function routeMetadata(lang: SeoLang, { params }: RouteParams): Promise<Metadata> {
  const route = routeBySlug((await params).route, lang)
  if (!route) return {}
  const text = ROUTE_TEXTS[lang], from = cityName(route.origin, lang), to = cityName(route.destination, lang)
  const data = await routePrices(route)
  const lowest = data?.prices.length ? money(cheapestDays(data.prices, 1)[0], text.format) : null
  const heading = `${text.title(from, to)}${lowest ? ` ${text.from(lowest)}` : ''}`
  const description = text.metaDescription(from, route.origin.code, to, route.destination.code, lowest)
  const url = `${siteUrl()}${routePath(route, lang)}`
  return {
    title: `${heading} | ${BRAND.wordmark}`,
    description,
    alternates: { canonical: url, languages: languages(other => routePath(route, other)) },
    openGraph: { title: heading, description, url, siteName: BRAND.wordmark, locale: text.ogLocale, type: 'website' },
  }
}

// Plain links: a full page load renders the menu and <html lang> in the new language.
export function OtherLanguages({ lang, path }: { lang: SeoLang; path: (lang: SeoLang) => string }) {
  return <p className="route-languages">{ROUTE_TEXTS[lang].otherLanguages}: {SEO_LANGS.filter(other => other !== lang).map((other, index) => <span key={other}>{index > 0 && ' · '}<a href={path(other)} hrefLang={other} lang={other}>{ROUTE_TEXTS[other].languageName}</a></span>)}</p>
}

export async function RouteLanding({ lang, params }: { lang: SeoLang } & RouteParams) {
  const route = routeBySlug((await params).route, lang)
  if (!route) notFound()
  const text = ROUTE_TEXTS[lang], format = text.format
  const from = cityName(route.origin, lang), to = cityName(route.destination, lang)
  const [data, tours] = await Promise.all([routePrices(route), routeTours(route, lang)])
  const prices = data?.prices ?? []
  const months = cheapestPerMonth(prices), days = cheapestDays(prices, 8)
  const base = siteUrl()
  const breadcrumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: text.home, item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: text.routes, item: `${base}${SEO_BASE[lang]}` },
      { '@type': 'ListItem', position: 3, name: `${from}–${to}`, item: `${base}${routePath(route, lang)}` },
    ],
  }
  const checkedAt = data ? new Date(data.checkedAt).toLocaleString(format, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Zurich' }) : null
  return <div className="route-page" lang={lang}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replace(/</g, '\\u003c') }}/>
    <section className="section-wrap">
      <nav aria-label={text.breadcrumbs} className="breadcrumbs"><Link href="/">{text.home}</Link> › <Link href={SEO_BASE[lang]}>{text.routes}</Link> › <span>{from}–{to}</span></nav>
      <p className="eyebrow">{route.origin.code} → {route.destination.code}</p>
      <h1>{text.title(from, to)}</h1>
      <p className="route-intro">{text.intro(from, route.origin.code, to, countryName(route.destination, lang), route.destination.code, prices.length > 0, BRAND.wordmark)}</p>
      <p><Link href={searchHref(route)} className="primary-button">{text.searchButton(from, to)}</Link></p>
      <p className="route-destination-link"><Link href={destinationPath(route.destination, lang)} className="text-link">{DESTINATION_TEXTS[lang].routePageLink(to)}</Link></p>
      <OtherLanguages lang={lang} path={other => routePath(route, other)}/>
    </section>

    <section className="section-wrap" aria-labelledby="route-months">
      <div className="route-heading"><p className="eyebrow">{text.monthsEyebrow}</p><h2 id="route-months">{text.monthsTitle(to)}</h2></div>
      {months.length > 0 ? <>
        <ul className="route-months">{months.map(({ month, cheapest }) => <li key={month} className="offer-card">
          <p className="price-note">{monthLabel(month, format)}</p>
          <p className="offer-price">{text.from(money(cheapest, format))}</p>
          <p className="price-note">{dayLabel(cheapest.date, format)} · {text.stops(cheapest.transfers)}</p>
        </li>)}</ul>
        <h3 className="route-subtitle">{text.daysTitle}</h3>
        <table className="route-table">
          <thead><tr><th scope="col">{text.thDeparture}</th><th scope="col">{text.thPrice}</th><th scope="col">{text.thStops}</th><th scope="col">{text.thAirline}</th><th scope="col">{text.thFound}</th><th scope="col"><span className="sr-only">{text.thLink}</span></th></tr></thead>
          <tbody>{days.map(price => <tr key={price.date}>
            <td>{dayLabel(price.date, format)}</td><td>{text.from(money(price, format))}</td><td>{text.stops(price.transfers)}</td><td>{price.airline || '–'}</td><td>{foundCell(price.link, format)}</td>
            <td><a href={price.link} target="_blank" rel="sponsored noopener noreferrer" className="text-link">{text.viewAviasales}</a></td>
          </tr>)}</tbody>
        </table>
        <p className="subtle-note">{text.note(checkedAt)} <a href="#werbehinweis" className="text-link">{text.disclosure}</a></p>
      </> : <p className="subtle-note">{text.noPrices}</p>}
    </section>

    <section className="section-wrap" aria-labelledby="route-tips">
      <div className="route-heading"><p className="eyebrow">{text.tipsEyebrow}</p><h2 id="route-tips">{text.tipsTitle(to)}</h2></div>
      <ul className="route-tips">{text.tips(to).map(([label, body]) => <li key={label}><strong>{label}</strong> {body}</li>)}</ul>
    </section>

    {tours.length > 0 && <section className="section-wrap" aria-labelledby="route-tours">
      <div className="route-heading"><p className="eyebrow">{text.toursEyebrow}</p><h2 id="route-tours">{text.toursTitle(to)}</h2><p>{text.toursNote}</p></div>
      <div className="offer-grid">{tours.map(tour => <article key={tour.code} className="offer-card hotel-card tour-card">
        <div className="hotel-photo">{tour.image ? <Image src={tour.image} alt="" fill unoptimized className="object-cover"/> : <span className="hotel-photo-empty" aria-hidden="true">🎟️</span>}</div>
        <h3>{tour.title}</h3>
        {tour.rating !== undefined && tour.reviews !== undefined && <p className="review-line">{text.reviews(tour.rating.toLocaleString(format, { maximumFractionDigits: 1 }), tour.reviews.toLocaleString(format))}</p>}
        <div className="flight-footer">
          <p className="offer-price">{text.from(money(tour, format))}</p>
          <a href={tour.link} target="_blank" rel="sponsored noopener noreferrer" className="secondary-button">{text.viewViator}</a>
        </div>
      </article>)}</div>
    </section>}

    <section className="section-wrap" aria-labelledby="route-more">
      <div className="route-heading"><p className="eyebrow">{text.moreEyebrow}</p><h2 id="route-more">{text.moreTitle}</h2></div>
      <ul className="route-links">{relatedRoutes(route).map(other => <li key={other.key}><Link href={routePath(other, lang)}>{text.flightsLink(cityName(other.origin, lang), cityName(other.destination, lang))}</Link></li>)}</ul>
      <p><Link href={SEO_BASE[lang]} className="text-link">{text.allRoutes}</Link> · <Link href={DEST_BASE[lang]} className="text-link">{DESTINATION_TEXTS[lang].allDestinations}</Link></p>
    </section>
  </div>
}

export function hubMetadata(lang: SeoLang): Metadata {
  const text = ROUTE_TEXTS[lang], url = `${siteUrl()}${SEO_BASE[lang]}`
  return {
    title: `${text.hubTitle} | ${BRAND.wordmark}`, description: text.hubDescription,
    alternates: { canonical: url, languages: languages(other => SEO_BASE[other]) },
    openGraph: { title: text.hubTitle, description: text.hubDescription, url, siteName: BRAND.wordmark, locale: text.ogLocale, type: 'website' },
  }
}

export function RoutesHub({ lang }: { lang: SeoLang }) {
  const text = ROUTE_TEXTS[lang]
  return <div className="route-page" lang={lang}>
    <section className="section-wrap">
      <p className="eyebrow">{text.hubEyebrow}</p>
      <h1>{text.hubTitle}</h1>
      <p className="route-intro">{text.hubIntro} <Link href="/#reise-suche" className="text-link">{text.hubSearch}</Link>.</p>
      <p><Link href={DEST_BASE[lang]} className="text-link">{DESTINATION_TEXTS[lang].hubTitle}</Link></p>
      <OtherLanguages lang={lang} path={other => SEO_BASE[other]}/>
    </section>
    {SEO_ORIGINS.map(origin => {
      const id = `from-${slugify(cityName(origin, lang))}`
      return <section key={origin.code} className="section-wrap" aria-labelledby={id}>
        <h2 id={id}>{text.hubFrom(cityName(origin, lang), origin.code)}</h2>
        <ul className="route-links">{SEO_ROUTES.filter(route => route.origin.code === origin.code).map(route => <li key={route.key}><Link href={routePath(route, lang)}>{cityName(route.origin, lang)}–{cityName(route.destination, lang)}</Link></li>)}</ul>
      </section>
    })}
  </div>
}
