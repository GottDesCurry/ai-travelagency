import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import LivePrice from '@/components/LivePrice'
import { notFound } from 'next/navigation'
import { BRAND } from '@/lib/brand'
import { SHARE_IMAGE } from '@/lib/share-image'
import { cityName, countryName, DEST_BASE, destinationBySlug, destinationPath, destinationSearchHref, destinationSlug, isLongHaul, relatedDestinations, routePath, routesTo, SEO_BASE, SEO_DESTINATIONS, type SeoCity, type SeoLang } from '@/lib/seo-catalog'
import { cityText } from '@/lib/seo-city-facts'
import { DESTINATION_TEXTS } from '@/lib/seo-destination-texts'
import { cheapestDays, cheapestPerMonth, weekendDepartures, weekendReturn, type RoutePrice } from '@/lib/seo-routes'
import { ROUTE_TEXTS } from '@/lib/seo-texts'
import { destinationTours, routePrices } from '@/lib/route-data'
import { siteUrl } from '@/lib/site'
import { dayLabel, languages, money, monthLabel, OtherLanguages } from './RoutePages'

// Destination pages («Reisen nach Barcelona») in German (/reisen), French (/fr/voyages), Italian
// (/it/viaggi) and English (/en/travel). They reuse the cached route prices (same cache as the
// route pages, so no extra partner calls) and the Viator activities; never RapidAPI or SerpApi.

export type DestinationParams = { params: Promise<{ ziel: string }> }
export const destinationParams = (lang: SeoLang) => SEO_DESTINATIONS.map(place => ({ ziel: destinationSlug(place, lang) }))

const originList = (place: SeoCity, lang: SeoLang) =>
  new Intl.ListFormat(ROUTE_TEXTS[lang].format, { type: 'conjunction' }).format(routesTo(place).map(route => cityName(route.origin, lang)))

interface OriginPrices { routeIndex: number; prices: RoutePrice[]; checkedAt: string | null }
async function destinationPrices(place: SeoCity): Promise<OriginPrices[]> {
  const routes = routesTo(place)
  const data = await Promise.all(routes.map(route => routePrices(route)))
  return data.map((entry, routeIndex) => ({ routeIndex, prices: entry?.prices ?? [], checkedAt: entry?.checkedAt ?? null }))
}

export async function destinationMetadata(lang: SeoLang, { params }: DestinationParams): Promise<Metadata> {
  const place = destinationBySlug((await params).ziel, lang)
  if (!place) return {}
  const text = DESTINATION_TEXTS[lang], to = cityName(place, lang)
  // No price in title or description: cached prices are not bookable (only live prices are shown).
  const title = text.metaTitle(to, null)
  const description = text.metaDescription(to, countryName(place, lang), originList(place, lang), null)
  const url = `${siteUrl()}${destinationPath(place, lang)}`
  return {
    title: `${title} | ${BRAND.name}`,
    description,
    alternates: { canonical: url, languages: languages(other => destinationPath(place, other)) },
    openGraph: { title, description, url, siteName: BRAND.name, locale: ROUTE_TEXTS[lang].ogLocale, type: 'website', images: [SHARE_IMAGE] },
  }
}

export async function DestinationLanding({ lang, params }: { lang: SeoLang } & DestinationParams) {
  const place = destinationBySlug((await params).ziel, lang)
  if (!place) notFound()
  const text = DESTINATION_TEXTS[lang], shared = ROUTE_TEXTS[lang], format = shared.format
  const to = cityName(place, lang), country = countryName(place, lang)
  const about = cityText(place.code, lang, to)
  const routes = routesTo(place)
  const [origins, tours] = await Promise.all([destinationPrices(place), destinationTours(place, lang)])
  const hasPrices = origins.some(entry => entry.prices.length > 0)
  const weekend = isLongHaul(place) ? [] : origins.flatMap(entry => weekendDepartures(entry.prices, 2).map(price => ({ price, route: routes[entry.routeIndex] })))
    .sort((a, b) => a.price.price - b.price.price || a.price.date.localeCompare(b.price.date)).slice(0, 4)
  const base = siteUrl()
  const breadcrumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: shared.home, item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: text.destinations, item: `${base}${DEST_BASE[lang]}` },
      { '@type': 'ListItem', position: 3, name: to, item: `${base}${destinationPath(place, lang)}` },
    ],
  }
  return <div className="route-page" lang={lang}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replace(/</g, '\\u003c') }}/>
    <section className="section-wrap">
      <nav aria-label={shared.breadcrumbs} className="breadcrumbs"><Link href="/">{shared.home}</Link> › <Link href={DEST_BASE[lang]}>{text.destinations}</Link> › <span>{to}</span></nav>
      <p className="eyebrow">{country === to ? place.code : `${country} · ${place.code}`}</p>
      <h1>{text.title(to)}</h1>
      <p className="route-intro">{text.intro(to, country, place.code, originList(place, lang), hasPrices, BRAND.name)}</p>
      <p><Link href={destinationSearchHref(place)} className="primary-button">{text.searchButton(to)}</Link></p>
      <OtherLanguages lang={lang} path={other => destinationPath(place, other)}/>
    </section>

    {about && <section className="section-wrap" aria-labelledby="destination-about">
      <div className="route-heading"><p className="eyebrow">{about.eyebrow}</p><h2 id="destination-about">{about.title}</h2></div>
      <p className="route-intro">{about.body} {about.currency}</p>
    </section>}

    <section className="section-wrap" aria-labelledby="destination-flights">
      <div className="route-heading"><p className="eyebrow">{text.flightsEyebrow}</p><h2 id="destination-flights">{text.flightsTitle(to)}</h2></div>
      <table className="route-table destination-table">
        <thead><tr><th scope="col">{text.thOrigin}</th><th scope="col">{text.thCheapest}</th><th scope="col">{text.thMonth}</th><th scope="col"><span className="sr-only">{text.thMore}</span></th></tr></thead>
        <tbody>{origins.map(entry => {
          const route = routes[entry.routeIndex], from = cityName(route.origin, lang)
          const lowest = cheapestDays(entry.prices, 1)[0]
          const month = cheapestPerMonth(entry.prices).sort((a, b) => a.cheapest.price - b.cheapest.price)[0]
          return <tr key={route.key}>
            <th scope="row">{from} ({route.origin.code})</th>
            <td>{lowest ? <>{dayLabel(lowest.date, format)}<br/><span className="price-note">{shared.stops(lowest.transfers)}</span><br/><LivePrice compact origin={route.origin.code} destination={route.destination.code} date={lowest.date}/></> : text.noPrice}</td>
            <td>{month ? monthLabel(month.month, format) : '–'}</td>
            <td><Link href={routePath(route, lang)} className="text-link">{text.routeLink(from, to)}</Link></td>
          </tr>
        })}</tbody>
      </table>
      <p className="subtle-note">{hasPrices ? <>{text.flightsNote()} <a href="#werbehinweis" className="text-link">{shared.disclosure}</a></> : text.noPrices}</p>
    </section>

    {weekend.length > 0 && <section className="section-wrap" aria-labelledby="destination-weekend">
      <div className="route-heading"><p className="eyebrow">{text.weekendEyebrow}</p><h2 id="destination-weekend">{text.weekendTitle(to)}</h2><p>{text.weekendIntro}</p></div>
      <ul className="route-tips">{weekend.map(({ price, route }) => <li key={`${route.key}-${price.date}`}>
        {text.weekendItem(dayLabel(price.date, format), dayLabel(weekendReturn(price.date), format), cityName(route.origin, lang))} · <LivePrice compact origin={route.origin.code} destination={route.destination.code} date={price.date} returnDate={weekendReturn(price.date)}/>
      </li>)}</ul>
      <p><Link href="/wochenende" className="text-link">{text.weekendMore}</Link></p>
    </section>}

    {tours.length > 0 && <section className="section-wrap" aria-labelledby="destination-tours">
      <div className="route-heading"><p className="eyebrow">{shared.toursEyebrow}</p><h2 id="destination-tours">{shared.toursTitle(to)}</h2><p>{shared.toursNote}</p></div>
      <div className="offer-grid">{tours.map(tour => <article key={tour.code} className="offer-card hotel-card tour-card">
        <div className="hotel-photo">{tour.image ? <Image src={tour.image} alt="" fill unoptimized className="object-cover"/> : <span className="hotel-photo-empty" aria-hidden="true">🎟️</span>}</div>
        <h3>{tour.title}</h3>
        {tour.rating !== undefined && tour.reviews !== undefined && <p className="review-line">{shared.reviews(tour.rating.toLocaleString(format, { maximumFractionDigits: 1 }), tour.reviews.toLocaleString(format))}</p>}
        <div className="flight-footer">
          <p className="offer-price">{shared.from(money(tour, format))}</p>
          <a href={tour.link} target="_blank" rel="sponsored noopener noreferrer" className="secondary-button">{shared.viewViator}</a>
        </div>
      </article>)}</div>
    </section>}

    <section className="section-wrap" aria-labelledby="destination-hotels">
      <div className="route-heading"><p className="eyebrow">{text.hotelsEyebrow}</p><h2 id="destination-hotels">{text.hotelsTitle(to)}</h2></div>
      <p className="route-intro">{text.hotelsBody(to)}</p>
      <p><Link href={destinationSearchHref(place)} className="secondary-button">{text.hotelsButton(to)}</Link></p>
    </section>

    <section className="section-wrap" aria-labelledby="destination-tips">
      <div className="route-heading"><p className="eyebrow">{text.tipsEyebrow}</p><h2 id="destination-tips">{text.tipsTitle(to)}</h2></div>
      <ul className="route-tips">{text.tips(to).map(([label, body]) => <li key={label}><strong>{label}</strong> {body}</li>)}</ul>
    </section>

    <section className="section-wrap" aria-labelledby="destination-more">
      <div className="route-heading"><p className="eyebrow">{text.moreEyebrow}</p><h2 id="destination-more">{text.moreTitle}</h2></div>
      <ul className="route-links">{relatedDestinations(place).map(other => <li key={other.code}><Link href={destinationPath(other, lang)}>{text.travelLink(cityName(other, lang))}</Link></li>)}</ul>
      <p><Link href={DEST_BASE[lang]} className="text-link">{text.allDestinations}</Link> · <Link href={SEO_BASE[lang]} className="text-link">{shared.allRoutes}</Link></p>
    </section>
  </div>
}

export function destinationHubMetadata(lang: SeoLang): Metadata {
  const text = DESTINATION_TEXTS[lang], url = `${siteUrl()}${DEST_BASE[lang]}`
  return {
    title: `${text.hubTitle} | ${BRAND.name}`, description: text.hubDescription,
    alternates: { canonical: url, languages: languages(other => DEST_BASE[other]) },
    openGraph: { title: text.hubTitle, description: text.hubDescription, url, siteName: BRAND.name, locale: ROUTE_TEXTS[lang].ogLocale, type: 'website', images: [SHARE_IMAGE] },
  }
}

/** All destinations grouped by country, countries and cities in alphabetical order. */
export function DestinationsHub({ lang }: { lang: SeoLang }) {
  const text = DESTINATION_TEXTS[lang], format = ROUTE_TEXTS[lang].format
  const compare = new Intl.Collator(format).compare
  const countries = new Map<string, SeoCity[]>()
  for (const place of SEO_DESTINATIONS) countries.set(countryName(place, lang), [...countries.get(countryName(place, lang)) ?? [], place])
  return <div className="route-page" lang={lang}>
    <section className="section-wrap">
      <p className="eyebrow">{text.hubEyebrow}</p>
      <h1>{text.hubTitle}</h1>
      <p className="route-intro">{text.hubIntro}</p>
      <p><Link href={SEO_BASE[lang]} className="text-link">{ROUTE_TEXTS[lang].hubTitle}</Link></p>
      <OtherLanguages lang={lang} path={other => DEST_BASE[other]}/>
    </section>
    <section className="section-wrap">
      {Array.from(countries.entries()).sort(([a], [b]) => compare(a, b)).map(([country, places]) => <div key={country} className="destination-country">
        <h2>{country}</h2>
        <ul className="route-links">{places.sort((a, b) => compare(cityName(a, lang), cityName(b, lang))).map(place => <li key={place.code}><Link href={destinationPath(place, lang)}>{cityName(place, lang)}</Link></li>)}</ul>
      </div>)}
    </section>
  </div>
}

