'use client'
import Link from 'next/link'
import { cityName, isSeoLang, routePath, SEO_BASE, SEO_ROUTES } from '@/lib/seo-catalog'
import { ROUTE_TEXTS } from '@/lib/seo-texts'
import { useI18n } from './I18nProvider'

const POPULAR = ['ZRH-BCN', 'ZRH-LON', 'ZRH-LIS', 'ZRH-PMI', 'ZRH-ROM', 'ZRH-BER', 'GVA-LON', 'GVA-PMI', 'BSL-BCN', 'ZRH-NYC']

/** Links to the route landing pages, so visitors and search engines find them from the start page. */
export default function PopularRoutes() {
  const { locale, t } = useI18n()
  const lang = isSeoLang(locale) ? locale : 'en'
  const routes = POPULAR.map(key => SEO_ROUTES.find(route => route.key === key)).filter(route => route !== undefined)
  return <section className="section-wrap" aria-labelledby="popular-routes-title">
    <div className="route-heading"><p className="eyebrow">{ROUTE_TEXTS[lang].hubEyebrow}</p><h2 id="popular-routes-title">{t('footer.routes')}</h2></div>
    <ul className="route-links">{routes.map(route => <li key={route.key}><Link href={routePath(route, lang)}>{cityName(route.origin, lang)}–{cityName(route.destination, lang)}</Link></li>)}</ul>
    <p><Link href={SEO_BASE[lang]} className="text-link">{ROUTE_TEXTS[lang].allRoutes}</Link></p>
  </section>
}
