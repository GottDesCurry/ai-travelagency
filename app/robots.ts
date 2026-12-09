import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

// API routes cost provider quota and hold no content for search engines; «Meine Reise» is personal.
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl()
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/meine-reise'] }], sitemap: `${base}/sitemap.xml`, host: base }
}
