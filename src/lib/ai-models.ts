// Which OpenAI model each AI feature uses. OpenAI shuts down gpt-4o and gpt-4o-mini on
// 14.01.2027 and names gpt-6-luna as the replacement (developers.openai.com/api/docs/deprecations).
// Prices per 1M tokens (input/output, OpenAI price list, December 2026): gpt-6-luna $0.10/$0.50,
// the old gpt-4o was $2.50/$10, so every feature now costs about a 25th.
// gpt-6-luna is a reasoning model. With reasoning switched off ('none') it answers like the
// old chat models: fast, accepts temperature, and hidden reasoning tokens cannot use up the
// answer length (max_completion_tokens) and leave an empty reply.
// Before the switch, every feature was compared live against gpt-4o (docs/COSTS.md).
export const AI_MODELS = {
  /** Travel wish → form fields (relative dates, «ich und drei Freunde»). */
  extract: 'gpt-6-luna',
  /** One misspelt city name → corrected name. */
  city: 'gpt-6-luna',
  /** Picks offer IDs from real offers; the server keeps the provider data. */
  rank: 'gpt-6-luna',
  /** Day plan and destination advice shown as text. */
  write: 'gpt-6-luna',
} as const

/** Reasoning effort sent with every request (see above). */
export const AI_REASONING = 'none' as const
