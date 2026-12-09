import type { MetadataRoute } from 'next'
import { SEO_ROUTES } from '@/lib/seo-routes'
import { siteUrl } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/fluege`, changeFrequency: 'weekly', priority: 0.8 },
    ...SEO_ROUTES.map(route => ({ url: `${base}/fluege/${route.slug}`, changeFrequency: 'daily' as const, priority: 0.7 })),
  ]
  for (const path of ['/hilfe', '/impressum', '/datenschutz', '/agb', '/kontakt']) pages.push({ url: `${base}${path}`, changeFrequency: 'yearly', priority: 0.2 })
  return pages
}
