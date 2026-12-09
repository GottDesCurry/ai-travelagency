// Which OpenAI model each AI feature uses. Prices per 1M tokens (input/output, OpenAI price
// list, December 2026): gpt-4o $2.50/$10, gpt-4o-mini $0.15/$0.60.
// Only correcting one misspelt city name runs on the small model (about 16 times cheaper,
// same answer for such a short task). Everything that shapes what the visitor sees keeps the
// larger model until a live comparison shows the small one is as good. Costs are saved by
// answering identical requests from the cache instead (provider-cache.ts).
export const AI_MODELS = {
  /** Travel wish → form fields (relative dates, «ich und drei Freunde»). */
  extract: 'gpt-4o',
  /** One misspelt city name → corrected name. */
  city: 'gpt-4o-mini',
  /** Picks offer IDs from real offers; the server keeps the provider data. */
  rank: 'gpt-4o',
  /** Day plan and destination advice shown as text. */
  write: 'gpt-4o',
} as const
