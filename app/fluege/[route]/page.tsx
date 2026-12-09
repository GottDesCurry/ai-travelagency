import { BRAND } from '@/lib/brand'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cheapestDays, cheapestPerMonth, relatedRoutes, routeBySlug, searchHref, SEO_ROUTES, type RoutePrice, type SeoRoute } from '@/lib/seo-routes'
import { routePrices, routeTours } from '@/lib/route-data'
import { siteUrl } from '@/lib/site'
import type { Tour } from '@/lib/viator'

type Props = { params: Promise<{ route: string }> }

export const dynamicParams = false
export function generateStaticParams() { return SEO_ROUTES.map(route => ({ route: route.slug })) }

const money = (price: RoutePrice | Tour) => `${price.currency} ${price.price.toLocaleString('de-CH', { maximumFractionDigits: 0 })}`
const dayLabel = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const monthLabel = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString('de-CH', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const stops = (price: RoutePrice) => price.transfers === 0 ? 'Direktflug' : price.transfers === 1 ? '1 Umstieg' : `${price.transfers} Umstiege`
const title = (route: SeoRoute) => `Günstige Flüge ${route.origin.name}–${route.destination.name}`

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route = routeBySlug((await params).route)
  if (!route) return {}
  const data = await routePrices(route)
  const lowest = data?.prices.length ? cheapestDays(data.prices, 1)[0] : null
  const heading = `${title(route)}${lowest ? ` ab ${money(lowest)}` : ''}`
  const description = `Flüge von ${route.origin.name} (${route.origin.code}) nach ${route.destination.name} (${route.destination.code}): ${lowest ? `zuletzt gefundene Preise ab ${money(lowest)} pro Person, nach Monat und Abflugtag` : 'Flugpreise mehrerer Anbieter'} vergleichen, dazu Hotels und Aktivitäten in ${route.destination.name}.`
  const url = `${siteUrl()}/fluege/${route.slug}`
  return {
    title: `${heading} | ${BRAND.wordmark}`,
    description,
    alternates: { canonical: url },
    openGraph: { title: heading, description, url, siteName: BRAND.wordmark, locale: 'de_CH', type: 'website' },
  }
}

export default async function RoutePage({ params }: Props) {
  const route = routeBySlug((await params).route)
  if (!route) notFound()
  const [data, tours] = await Promise.all([routePrices(route), routeTours(route)])
  const prices = data?.prices ?? []
  const months = cheapestPerMonth(prices), days = cheapestDays(prices, 8)
  const base = siteUrl()
  const breadcrumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Startseite', item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: 'Flugrouten', item: `${base}/fluege` },
      { '@type': 'ListItem', position: 3, name: `${route.origin.name}–${route.destination.name}`, item: `${base}/fluege/${route.slug}` },
    ],
  }
  return <div className="route-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replace(/</g, '\\u003c') }}/>
    <section className="section-wrap">
      <nav aria-label="Brotkrumen" className="breadcrumbs"><Link href="/">Startseite</Link> › <Link href="/fluege">Flugrouten</Link> › <span>{route.origin.name}–{route.destination.name}</span></nav>
      <p className="eyebrow">{route.origin.code} → {route.destination.code}</p>
      <h1>{title(route)}</h1>
      <p className="route-intro">Flüge von {route.origin.name} ({route.origin.code}) nach {route.destination.name}, {route.destination.country} ({route.destination.code}). {prices.length > 0 ? 'Unten siehst du die günstigsten Preise, die Reisende in letzter Zeit bei Aviasales gefunden haben. ' : ''}Für deine Daten vergleicht die Suche von {BRAND.wordmark} die Preise mehrerer Anbieter in einer Liste.</p>
      <p><Link href={searchHref(route)} className="primary-button">Flüge {route.origin.name}–{route.destination.name} suchen</Link></p>
    </section>

    <section className="section-wrap" aria-labelledby="route-months">
      <div className="route-heading"><p className="eyebrow">Preise nach Monat</p><h2 id="route-months">Wann ist der Flug nach {route.destination.name} günstig?</h2></div>
      {months.length > 0 ? <>
        <ul className="route-months">{months.map(({ month, cheapest }) => <li key={month} className="offer-card">
          <p className="price-note">{monthLabel(month)}</p>
          <p className="offer-price">ab {money(cheapest)}</p>
          <p className="price-note">{dayLabel(cheapest.date)} · {stops(cheapest)}</p>
        </li>)}</ul>
        <h3 className="route-subtitle">Günstigste Abflugtage (einfache Strecke)</h3>
        <table className="route-table">
          <thead><tr><th scope="col">Abflug</th><th scope="col">Preis pro Person</th><th scope="col">Umstiege</th><th scope="col">Airline</th><th scope="col"><span className="sr-only">Link</span></th></tr></thead>
          <tbody>{days.map(price => <tr key={price.date}>
            <td>{dayLabel(price.date)}</td><td>ab {money(price)}</td><td>{stops(price)}</td><td>{price.airline || '–'}</td>
            <td><a href={price.link} target="_blank" rel="sponsored noopener noreferrer" className="text-link">Bei Aviasales ansehen</a></td>
          </tr>)}</tbody>
        </table>
        <p className="subtle-note">Zwischengespeicherte Preise von Aviasales für eine erwachsene Person, einfache Strecke{data ? `, abgefragt am ${new Date(data.checkedAt).toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Zurich' })}` : ''}. Preise ändern sich laufend; der aktuelle Preis steht beim Anbieter. <a href="#werbehinweis" className="text-link">Werbehinweis</a></p>
      </> : <p className="subtle-note">Für diese Strecke liegen gerade keine zwischengespeicherten Preise vor. Die Suche zeigt dir aktuelle Angebote für deine Reisedaten.</p>}
    </section>

    <section className="section-wrap" aria-labelledby="route-tips">
      <div className="route-heading"><p className="eyebrow">Tipps</p><h2 id="route-tips">Günstig nach {route.destination.name} fliegen</h2></div>
      <ul className="route-tips">
        <li><strong>Mehrere Quellen in einer Liste:</strong> Die Suche zeigt Flüge verschiedener Anbieter zusammen, sortierbar nach Preis, Dauer und Umstiegen.</li>
        <li><strong>Flexibel bleiben:</strong> Der Preiskalender und der Preis-Check zeigen, ob ein anderer Tag oder ein Flughafen in der Nähe günstiger ist.</li>
        <li><strong>Alles für die Reise:</strong> Hotels, Aktivitäten und ein KI-Tagesplan für {route.destination.name} findest du auf derselben Seite.</li>
        <li><strong>Gebucht wird beim Anbieter:</strong> Prüfe dort Gesamtpreis, Gepäck und Bedingungen, bevor du bezahlst.</li>
      </ul>
    </section>

    {tours.length > 0 && <section className="section-wrap" aria-labelledby="route-tours">
      <div className="route-heading"><p className="eyebrow">Erlebnisse vor Ort</p><h2 id="route-tours">Beliebte Aktivitäten in {route.destination.name}</h2><p>Angebote, Preise und Bewertungen von Viator. Gebucht und bezahlt wird bei Viator.</p></div>
      <div className="offer-grid">{tours.map(tour => <article key={tour.code} className="offer-card hotel-card tour-card">
        <div className="hotel-photo">{tour.image ? <Image src={tour.image} alt="" fill unoptimized className="object-cover"/> : <span className="hotel-photo-empty" aria-hidden="true">🎟️</span>}</div>
        <h3>{tour.title}</h3>
        {tour.rating !== undefined && tour.reviews !== undefined && <p className="review-line">{tour.rating.toLocaleString('de-CH', { maximumFractionDigits: 1 })} ★ · {tour.reviews.toLocaleString('de-CH')} Bewertungen</p>}
        <div className="flight-footer">
          <p className="offer-price">ab {money(tour)}</p>
          <a href={tour.link} target="_blank" rel="sponsored noopener noreferrer" className="secondary-button">Bei Viator ansehen</a>
        </div>
      </article>)}</div>
    </section>}

    <section className="section-wrap" aria-labelledby="route-more">
      <div className="route-heading"><p className="eyebrow">Weitere Strecken</p><h2 id="route-more">Ähnliche Flugrouten</h2></div>
      <ul className="route-links">{relatedRoutes(route).map(other => <li key={other.slug}><Link href={`/fluege/${other.slug}`}>Flüge {other.origin.name}–{other.destination.name}</Link></li>)}</ul>
      <p><Link href="/fluege" className="text-link">Alle Flugrouten</Link></p>
    </section>
  </div>
}
