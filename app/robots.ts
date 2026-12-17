import type { MetadataRoute } from 'next'
import { AI_CRAWLERS, PRIVATE_PATHS } from '@/lib/ai-visibility'
import { siteUrl } from '@/lib/site'

// Everyone may read the content pages. AI assistant crawlers are named on purpose, so a later
// blanket rule cannot shut them out by accident; they get exactly the same rules as everyone else.
// API routes cost provider quota and hold no content for search engines; «Meine Reise» is personal.
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl()
  const disallow = [...PRIVATE_PATHS]
  return {
    rules: [{ userAgent: '*', allow: '/', disallow }, { userAgent: [...AI_CRAWLERS], allow: '/', disallow }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
