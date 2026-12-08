import type { NextApiRequest, NextApiResponse } from 'next'
import axios from 'axios'
import { providerFailure } from '../../src/lib/provider-errors'
import { allowRequest, pagesClient, RATE_LIMIT_MESSAGE } from '../../src/lib/rate-limit'
import { cacheKey, readCache, writeCache, PROVIDER_CACHE_HEADER } from '../../src/lib/provider-cache'
import { validAdults, validateTravelDates } from '../../src/lib/trip-search'
import { placeId } from '../../src/lib/booking-deeplinks'
import { normalizeCalendar, isCalendarDay, type CalendarDay } from '../../src/lib/flight-calendar'

// Price calendar (lowest price per day around the searched date). Only on request from the
// traveller ("Preise ±3 Tage"), so a normal search uses no extra quota.
const API_HOST = 'booking-com15.p.rapidapi.com'
const isDayList = (value: unknown): value is CalendarDay[] => Array.isArray(value) && value.every(isCalendarDay)

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Nur GET wird unterstützt.' }) }
  const { origin, destination, date, returnDate, adults = '1' } = req.query
  if (typeof origin !== 'string' || !/^[A-Z]{3}$/.test(origin) || typeof destination !== 'string' || !/^[A-Z]{3}$/.test(destination) || origin === destination || (returnDate !== undefined && typeof returnDate !== 'string') || !validAdults(adults)) return res.status(400).json({ error: 'Zwei unterschiedliche IATA-Flughafencodes und 1–9 Erwachsene sind erforderlich.' })
  const dateError = validateTravelDates(date, returnDate)
  if (dateError) return res.status(400).json({ error: dateError })
  if (!process.env.RAPIDAPI_KEY) return res.status(503).json({ error: 'Der Preiskalender ist noch nicht konfiguriert.' })
  if (!allowRequest('provider', pagesClient(req))) return res.status(429).json({ error: RATE_LIMIT_MESSAGE })
  const key = cacheKey('flight-prices', { origin, destination, date, returnDate, adults })
  const cached = readCache(key, isDayList)
  if (cached) { res.setHeader('Cache-Control', PROVIDER_CACHE_HEADER); return res.status(200).json(cached) }
  try {
    const response = await axios.get(`https://${API_HOST}/api/v1/flights/getMinPrice`, {
      timeout: 15000,
      headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': API_HOST },
      params: { fromId: placeId(origin), toId: placeId(destination), departDate: date, ...(returnDate ? { returnDate } : {}), cabinClass: 'ECONOMY', currency_code: 'CHF' },
    })
    const days = normalizeCalendar(response.data)
    if (days.length) { writeCache(key, days); res.setHeader('Cache-Control', PROVIDER_CACHE_HEADER) }
    return res.status(200).json(days)
  } catch (error) {
    const failure = providerFailure(error, 'Flug')
    console.warn(`[flight-prices] ${failure.code} (${failure.upstream})`)
    return res.status(failure.status).json({ error: failure.message })
  }
}
