'use client'
import Link from 'next/link'
import { cityName, DEST_BASE, destinationPath, isSeoLang, routePath, SEO_BASE, SEO_DESTINATIONS, SEO_ROUTES } from '@/lib/seo-catalog'
import { DESTINATION_TEXTS } from '@/lib/seo-destination-texts'
import { ROUTE_TEXTS } from '@/lib/seo-texts'
import { useI18n } from './I18nProvider'

const POPULAR_PLACES = ['BCN', 'LIS', 'ROM', 'LON', 'PMI', 'PAR', 'AMS', 'NYC', 'ATH', 'DXB']
const POPULAR = ['ZRH-BCN', 'ZRH-LON', 'ZRH-LIS', 'ZRH-PMI', 'ZRH-ROM', 'ZRH-BER', 'GVA-LON', 'GVA-PMI', 'BSL-BCN', 'ZRH-NYC']

/** Links to the destination and route pages, so visitors and search engines find them from the start page. */
export default function PopularRoutes() {
  const { locale, t } = useI18n()
  const lang = isSeoLang(locale) ? locale : 'en'
  const routes = POPULAR.map(key => SEO_ROUTES.find(route => route.key === key)).filter(route => route !== undefined)
  const places = POPULAR_PLACES.map(code => SEO_DESTINATIONS.find(place => place.code === code)).filter(place => place !== undefined)
  return <section className="section-wrap" aria-labelledby="popular-routes-title">
    <div className="route-heading"><p className="eyebrow">{ROUTE_TEXTS[lang].hubEyebrow}</p><h2 id="popular-routes-title">{t('footer.routes')}</h2></div>
    <ul className="route-links">{routes.map(route => <li key={route.key}><Link href={routePath(route, lang)}>{cityName(route.origin, lang)}–{cityName(route.destination, lang)}</Link></li>)}</ul>
    <p><Link href={SEO_BASE[lang]} className="text-link">{ROUTE_TEXTS[lang].allRoutes}</Link></p>
    <h3 className="route-subtitle">{DESTINATION_TEXTS[lang].popularTitle}</h3>
    <ul className="route-links">{places.map(place => <li key={place.code}><Link href={destinationPath(place, lang)}>{DESTINATION_TEXTS[lang].travelLink(cityName(place, lang))}</Link></li>)}</ul>
    <p><Link href={DEST_BASE[lang]} className="text-link">{DESTINATION_TEXTS[lang].allDestinations}</Link></p>
  </section>
}
