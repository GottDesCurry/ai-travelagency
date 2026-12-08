// Manual live check after a key change. Sends at most 3 RapidAPI requests (location, hotels,
// flights), 1 Duffel test-mode and 1 Nuitée sandbox request when those keys are set, and, only with --openai, 1 tiny OpenAI request. Prints status codes, the response
// shape (field names, no values) and how many offers our normalizers accept. Never prints keys.
// With --activities, 2 more RapidAPI requests check the activity search.
// Usage: RAPIDAPI_KEY=... [OPENAI_API_KEY=...] npm run live-check [-- --openai] [--activities]
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript')
const root = path.join(__dirname, '..')
function load(file, deps = {}) {
  const full = path.join(root, file), m = new Module(full)
  m.require = name => deps[name] || require(name)
  m._compile(ts.transpileModule(fs.readFileSync(full, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, full)
  return m.exports
}
const activities = load('src/lib/activities.ts', { './flight-offers': load('src/lib/flight-offers.ts') }), deeplinks = load('src/lib/booking-deeplinks.ts'), flights = load('src/lib/flight-offers.ts'), hotels = load('src/lib/hotel-offers.ts', { './flight-offers': flights })
const duffel = load('src/lib/duffel.ts', { './flight-offers': flights }), lite = load('src/lib/liteapi.ts', { './flight-offers': flights })
const HOST = 'booking-com15.p.rapidapi.com' // RapidAPI «Booking COM» by DataCrawler
const secrets = [process.env.RAPIDAPI_KEY, process.env.OPENAI_API_KEY, process.env.DUFFEL_ACCESS_TOKEN, process.env.LITEAPI_KEY].filter(Boolean)
const redact = text => secrets.reduce((out, secret) => out.split(secret).join('[redacted]'), String(text))

function shape(value, depth = 0) {
  if (Array.isArray(value)) return value.length ? [`Array(${value.length})`, shape(value[0], depth + 1)] : 'Array(0)'
  if (value && typeof value === 'object') {
    if (depth >= 3) return `{${Object.keys(value).slice(0, 12).join(', ')}}`
    return Object.fromEntries(Object.keys(value).slice(0, 20).map(key => [key, shape(value[key], depth + 1)]))
  }
  return typeof value
}
function normalized(fn) {
  try { return ` · ${fn().length} Angebote nach Normalisierung` } catch (error) { return ` · SCHEMA PASST NICHT: ${error instanceof Error ? error.message : 'unbekannt'} (Adapter anpassen)` }
}
function isoDate(daysAhead) { const d = new Date(Date.now() + daysAhead * 86400000); return d.toISOString().slice(0, 10) }

async function rapid(endpoint, params) {
  const url = `https://${HOST}${endpoint}?${new URLSearchParams(params)}`
  const response = await fetch(url, { headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': HOST }, signal: AbortSignal.timeout(20000) })
  let body = null; try { body = await response.json() } catch { /* not JSON */ }
  return { status: response.status, body }
}
function report(title, result, extra = '') {
  console.log(`\n## ${title}: HTTP ${result.status}${extra}`)
  if (result.status !== 200 && result.status !== 201) console.log(redact(JSON.stringify(result.body)).slice(0, 300))
  else console.log(JSON.stringify(shape(result.body), null, 1).slice(0, 2500))
}

async function main() {
  const duffelToken = process.env.DUFFEL_ACCESS_TOKEN?.startsWith('duffel_test_') ? process.env.DUFFEL_ACCESS_TOKEN : null
  const liteKey = process.env.LITEAPI_KEY?.startsWith('sand_') ? process.env.LITEAPI_KEY : null
  if (!process.env.RAPIDAPI_KEY && !duffelToken && !liteKey) { console.error('Kein Schlüssel gesetzt (RAPIDAPI_KEY, DUFFEL_ACCESS_TOKEN=duffel_test_…, LITEAPI_KEY=sand_…). Abbruch, es wurde nichts gesendet.'); process.exitCode = 1; return }
  const checkin = isoDate(30), checkout = isoDate(33)
  if (duffelToken) {
    const response = await fetch('https://api.duffel.com/air/offer_requests?return_offers=true&supplier_timeout=15000', { method: 'POST', signal: AbortSignal.timeout(25000), headers: { Authorization: `Bearer ${duffelToken}`, 'Duffel-Version': 'v2', Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(duffel.duffelRequestBody({ origin: 'ZRH', destination: 'BER', date: checkin, returnDate: checkout, adults: 1 })) })
    let body = null; try { body = await response.json() } catch { /* not JSON */ }
    report('Duffel Testmodus: Flüge ZRH ⇄ BER', { status: response.status, body }, response.status === 200 || response.status === 201 ? normalized(() => duffel.normalizeDuffelOffers(body, true)) : '')
  }
  if (liteKey) {
    const response = await fetch('https://api.liteapi.travel/v3.0/hotels/rates', { method: 'POST', signal: AbortSignal.timeout(25000), headers: { 'X-API-Key': liteKey, Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(lite.liteRequestBody({ cityName: 'Berlin', countryCode: 'DE', checkin, checkout, adults: 2 })) })
    let body = null; try { body = await response.json() } catch { /* not JSON */ }
    report('Nuitée Sandbox: Hotels Berlin', { status: response.status, body }, response.status === 200 ? normalized(() => lite.normalizeLiteHotels(body)) : '')
  }
  if (!process.env.RAPIDAPI_KEY) return
  const location = await rapid('/api/v1/hotels/searchDestination', { query: 'Berlin' })
  report('Hotel-Ort (Berlin)', location)
  const places = location.status === 200 && Array.isArray(location.body?.data) ? location.body.data : []
  const place = places.find(p => p?.search_type === 'city') ?? places[0]
  if (place?.dest_id && place?.search_type) {
    const stays = await rapid('/api/v1/hotels/searchHotels', { dest_id: String(place.dest_id), search_type: place.search_type, arrival_date: checkin, departure_date: checkout, adults: '2', room_qty: '1', page_number: '1', languagecode: 'de', currency_code: 'CHF' })
    report('Hotels Berlin', stays, stays.status === 200 ? normalized(() => hotels.normalizeHotelOffers(stays.body)) : '')
  } else console.log('\nHotelsuche übersprungen: kein Ort gefunden.')
  const flight = await rapid('/api/v1/flights/searchFlights', { fromId: 'ZRH.AIRPORT', toId: 'BER.AIRPORT', departDate: checkin, returnDate: checkout, adults: '1', cabinClass: 'ECONOMY', currency_code: 'CHF' })
  report('Flüge ZRH ⇄ BER', flight, flight.status === 200 ? normalized(() => flights.normalizeFlightOffers(flight.body, true)) : '')
  if (flight.status === 200) {
    try {
      const offers = flights.normalizeFlightOffers(flight.body, true)
      const linked = offers.filter(o => flights.httpsBookingLink(deeplinks.bookingFlightLink(o.id, { origin: 'ZRH', destination: 'BER', date: checkin, returnDate: checkout, adults: 1 })))
      const lengths = offers.map(o => o.id.length)
      console.log(`Buchungslinks Flüge: ${linked.length}/${offers.length} · Token-Länge ${Math.min(...lengths)}–${Math.max(...lengths)}`)
    } catch { /* schema problem already reported */ }
  }
  if (process.argv.includes('--activities')) {
    const location = await rapid('/api/v1/attraction/searchLocation', { query: 'Berlin', languagecode: 'de' })
    report('Aktivitäten-Ort (Berlin)', location)
    let id = null; try { id = activities.activityDestinationId(location.body) } catch { /* reported above */ }
    if (id) {
      const list = await rapid('/api/v1/attraction/searchAttractions', { id, sortBy: 'trending', page: '1', currency_code: 'CHF', languagecode: 'de' })
      report('Aktivitäten Berlin', list, list.status === 200 ? normalized(() => activities.normalizeActivities(list.body)) : '')
      if (list.status === 200) { try { const items = activities.normalizeActivities(list.body); console.log(`Aktivitäten mit Link: ${items.filter(a => a.bookingLink).length}/${items.length} · mit Preis: ${items.filter(a => a.price !== null).length} · mit Bewertung: ${items.filter(a => a.rating !== undefined).length} · Bewertungen max ${Math.max(0, ...items.map(a => a.rating ?? 0))}`) } catch { /* reported */ } }
    } else console.log('\nAktivitätensuche übersprungen: kein Ort gefunden.')
  }
  if (process.argv.includes('--openai')) {
    if (!process.env.OPENAI_API_KEY) console.log('\nOPENAI_API_KEY fehlt, OpenAI-Test übersprungen.')
    else {
      const response = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4o', max_tokens: 1, messages: [{ role: 'user', content: 'ok' }] }) })
      let body = null; try { body = await response.json() } catch { /* not JSON */ }
      console.log(`\n## OpenAI: HTTP ${response.status}${response.status === 200 ? '' : ' ' + redact(JSON.stringify(body?.error?.code ?? body)).slice(0, 200)}`)
    }
  }
}
main().catch(error => { console.error(redact(error instanceof Error ? error.message : error)); process.exitCode = 1 })
