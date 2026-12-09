// Public address of the site for canonical links, the sitemap and Open Graph. Vercel sets
// VERCEL_PROJECT_PRODUCTION_URL to the production domain (today ai-travelagency.vercel.app; a
// custom domain once one is connected), so no setting is needed here.
type Env = Record<string, string | undefined>
export const FALLBACK_SITE_URL = 'https://ai-travelagency.vercel.app'

export function siteUrl(env: Env = process.env): string {
  const host = (env.VERCEL_PROJECT_PRODUCTION_URL ?? '').trim().toLowerCase()
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? `https://${host}` : FALLBACK_SITE_URL
}
