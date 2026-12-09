import { BRAND } from '@/lib/brand'
import type { Metadata } from 'next'
import Link from 'next/link'
import { SEO_ORIGINS, SEO_ROUTES } from '@/lib/seo-routes'
import { siteUrl } from '@/lib/site'

export function generateMetadata(): Metadata {
  const url = `${siteUrl()}/fluege`
  const description = 'Beliebte Flugrouten ab Zürich, Genf und Basel: zuletzt gefundene Preise nach Monat und Abflugtag, dazu Hotels und Aktivitäten am Ziel.'
  return { title: `Günstige Flüge ab der Schweiz | ${BRAND.wordmark}`, description, alternates: { canonical: url }, openGraph: { title: 'Günstige Flüge ab der Schweiz', description, url, siteName: BRAND.wordmark, locale: 'de_CH', type: 'website' } }
}

export default function RoutesPage() {
  return <div className="route-page">
    <section className="section-wrap">
      <p className="eyebrow">Flugrouten</p>
      <h1>Günstige Flüge ab der Schweiz</h1>
      <p className="route-intro">Wähle eine Strecke, um die zuletzt gefundenen Preise nach Monat und Abflugtag zu sehen. Für deine eigenen Daten nutzt du die <Link href="/#reise-suche" className="text-link">Reisesuche</Link>.</p>
    </section>
    {SEO_ORIGINS.map(origin => <section key={origin.code} className="section-wrap" aria-labelledby={`ab-${origin.slug}`}>
      <h2 id={`ab-${origin.slug}`}>Flüge ab {origin.name} ({origin.code})</h2>
      <ul className="route-links">{SEO_ROUTES.filter(route => route.origin.code === origin.code).map(route => <li key={route.slug}><Link href={`/fluege/${route.slug}`}>{route.origin.name}–{route.destination.name}</Link></li>)}</ul>
    </section>)}
  </div>
}
