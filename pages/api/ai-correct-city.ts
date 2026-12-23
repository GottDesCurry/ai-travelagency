import { NextApiRequest, NextApiResponse } from 'next'
import OpenAI from 'openai'
import { allowRequest, pagesClient, RATE_LIMIT_MESSAGE } from '../../src/lib/rate-limit'
import { AI_MODELS, AI_REASONING } from '../../src/lib/ai-models'

// Typisierung für die Anfrage und Antwort
type CorrectCityResponse = { corrected?: string; error?: string }

// In-memory cache of earlier corrections (per serverless instance) to avoid repeated AI calls.
const correctionCache = new Map<string, string>()
const MAX_CACHE_ENTRIES = 1000

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CorrectCityResponse>
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Methode nicht erlaubt. Nur POST wird unterstützt.' })
  }

  const input = req.body?.input

  if (typeof input !== 'string' || !input.trim() || input.length > 120) {
    return res.status(400).json({ error: 'Ungültige Eingabe. Erwartet wird ein Textstring.' })
  }

  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'Die KI-Ortskorrektur ist noch nicht konfiguriert.' })

  const cacheKey = input.trim().toLowerCase()
  const cached = correctionCache.get(cacheKey)
  if (cached) return res.status(200).json({ corrected: cached })

  if (!allowRequest('ai', pagesClient(req))) return res.status(429).json({ error: RATE_LIMIT_MESSAGE })

  try {
    const completion = await new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 15000, maxRetries: 0 }).chat.completions.create({
      model: AI_MODELS.city, reasoning_effort: AI_REASONING.city, max_completion_tokens: 20, temperature: 0,
      messages: [
        {
          role: 'system',
          content: 'Korrigiere den Städtenamen oder gib den korrekten Namen einer Stadt mit bekanntem Flughafen zurück. Nur ein einziges Wort zurückgeben – keine Zusatzinfos.',
        },
        {
          role: 'user',
          content: input,
        },
      ],
    })

    const corrected = completion.choices?.[0]?.message?.content?.trim()
    if (!corrected || corrected.length > 120) throw new Error('Invalid city response')
    if (correctionCache.size >= MAX_CACHE_ENTRIES) correctionCache.clear()
    correctionCache.set(cacheKey, corrected)
    return res.status(200).json({ corrected })
  } catch {
    return res.status(502).json({ error: 'Interner Fehler bei der GPT-Verarbeitung.' })
  }
}
