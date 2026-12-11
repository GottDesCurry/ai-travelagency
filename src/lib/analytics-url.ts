// Reduces a page URL to origin + path for Vercel Analytics / Speed Insights.
// Query strings (search details) and hashes (#reise= shared trips) never leave the browser.
export function analyticsUrl(raw: string): string {
  try {
    const url = new URL(raw)
    return `${url.origin}${url.pathname}`
  } catch {
    return raw.split(/[?#]/, 1)[0] ?? ''
  }
}
