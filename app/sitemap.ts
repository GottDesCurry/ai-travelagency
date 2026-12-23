import type { MetadataRoute } from 'next'
import { DEST_BASE, destinationPath, routePath, SEO_BASE, SEO_DESTINATIONS, SEO_LANGS, SEO_ROUTES, type SeoLang } from '@/lib/seo-catalog'
import { siteUrl } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  // Each route page lists its versions in the other languages (hreflang), as Google recommends.
  const localized = (path: (lang: SeoLang) => string, changeFrequency: 'daily' | 'weekly', priority: number): MetadataRoute.Sitemap =>
    SEO_LANGS.map(lang => ({ url: `${base}${path(lang)}`, changeFrequency, priority, alternates: { languages: Object.fromEntries(SEO_LANGS.map(other => [other, `${base}${path(other)}`])) } }))
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/reiseziele`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${base}/wochenende`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${base}/hilfe`, changeFrequency: 'monthly', priority: 0.5 },
    ...localized(lang => SEO_BASE[lang], 'weekly', 0.8),
    ...localized(lang => DEST_BASE[lang], 'weekly', 0.8),
    ...SEO_DESTINATIONS.flatMap(place => localized(lang => destinationPath(place, lang), 'daily', 0.7)),
    ...SEO_ROUTES.flatMap(route => localized(lang => routePath(route, lang), 'daily', 0.7)),
  ]
  for (const path of ['/impressum', '/datenschutz', '/agb', '/kontakt']) pages.push({ url: `${base}${path}`, changeFrequency: 'yearly', priority: 0.2 })
  return pages
}
