import { llmsText } from '@/lib/ai-visibility'
import { siteUrl } from '@/lib/site'

// /llms.txt: plain-text overview of the site for AI assistants (llmstxt.org). Built at deploy time.
export const dynamic = 'force-static'

export function GET(): Response {
  return new Response(llmsText(siteUrl()), { headers: { 'content-type': 'text/plain; charset=utf-8' } })
}
