import type { NextApiRequest, NextApiResponse } from 'next'
import { searchFlights } from '../../src/lib/flight-search'
import { PROVIDER_CACHE_HEADER } from '../../src/lib/provider-cache'
import { allowRequest, pagesClient, RATE_LIMIT_MESSAGE } from '../../src/lib/rate-limit'
// Google Flights/Hotels via SerpApi can need up to 25 s per search (round trip: two in a row).
export const config = { maxDuration: 60 }
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Nur GET wird unterstützt.' }) }
  if (!allowRequest('provider', pagesClient(req))) return res.status(429).json({ error: RATE_LIMIT_MESSAGE })
  const result = await searchFlights(req.query)
  if (result.status === 200 && Array.isArray(result.body) && result.body.length && !result.body.some(offer => offer.testData)) res.setHeader('Cache-Control', PROVIDER_CACHE_HEADER)
  return res.status(result.status).json(result.body)
}
