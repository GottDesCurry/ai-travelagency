const test = require('node:test')
const assert = require('node:assert/strict')
const ts = require('typescript')
const fs = require('node:fs')
const Module = require('node:module')
const source = ts.transpileModule(fs.readFileSync('src/lib/flight-offers.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
const compiled = new Module('flight-offers'); compiled._compile(source, 'flight-offers.cjs')
const { normalizeFlightOffers, selectFlightIds, httpsBookingLink } = compiled.exports
const leg = (from, to, dep, arr, code = 'LX', name = 'Swiss') => ({ departureAirport: { code: from }, arrivalAirport: { code: to }, departureTime: dep, arrivalTime: arr, carriersData: [{ name, code }] })
const direction = (legs, totalTime) => ({ departureAirport: legs[0].departureAirport, arrivalAirport: legs[legs.length - 1].arrivalAirport, departureTime: legs[0].departureTime, arrivalTime: legs[legs.length - 1].arrivalTime, totalTime, legs })
const money = value => { const n = Number(value); return Number.isFinite(n) ? { currencyCode: 'CHF', units: Math.trunc(n), nanos: Math.round((n - Math.trunc(n)) * 1e9) } : { currencyCode: 'CHF', units: value } }
const raw = (token, price) => ({ token, priceBreakdown: { total: money(price) }, segments: [direction([leg('ZRH', 'BER', '2026-12-01T10:00:00', '2026-12-01T12:00:00')], 7200)] })
const envelope = flightOffers => ({ status: true, message: 'Success', data: { flightOffers } })
test('normalization preserves price, airline and duration and invents no booking link', () => {
 const [f] = normalizeFlightOffers(envelope([raw('1', '123.45')]))
 assert.equal(f.price, 123.45); assert.equal(f.currency, 'CHF'); assert.equal(f.airlineCode, 'LX'); assert.equal(f.airline, 'Swiss'); assert.equal(f.duration, 'PT2H'); assert.equal(f.departure.iataCode, 'ZRH'); assert.equal(f.bookingLink, undefined)
})
test('AI-selected IDs return original offer objects', () => {
 const offers = normalizeFlightOffers(envelope([raw('1', 100), raw('2', 200)]))
 const result = selectFlightIds(offers, ['2', '1']); assert.equal(result[0], offers[1]); assert.equal(result[1], offers[0])
})
test('invented, duplicate and malformed selections fall back without losing offers', () => {
 const offers = normalizeFlightOffers(envelope([raw('2', 200), raw('1', 100)]))
 for (const ids of [['fake', '1'], ['1', '1'], {}, []]) assert.deepEqual(selectFlightIds(offers, ids).map(f => f.id), ['1', '2'])
})
test('bad provider envelope and unusable offers are errors; empty data is valid', () => {
 assert.throws(() => normalizeFlightOffers({ error: 'unauthorized' })); assert.throws(() => normalizeFlightOffers({ status: false, message: 'x', data: [] })); assert.throws(() => normalizeFlightOffers(envelope([raw('1', 'bad')]))); assert.deepEqual(normalizeFlightOffers(envelope([])), [])
})
test('unsafe links are removed', () => {
 for (const url of ['javascript:alert(1)', 'http://example.com', 'https://user:pass@example.com']) assert.equal(httpsBookingLink(url), undefined)
})
const handlerSource = ts.transpileModule(fs.readFileSync('pages/api/ai.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText
const handlerModule = new Module('ai-handler')
handlerModule.require = name => name.includes('flight-offers') ? compiled.exports : name.endsWith('/rate-limit') ? require('./helpers/rate-limit.cjs') : name.endsWith('/provider-cache') ? { cacheKey: () => 'k', readCache: () => undefined, writeCache: () => {} } : name.endsWith('/ai-models') ? { AI_MODELS: { extract: 'large', city: 'small', rank: 'small', write: 'large' }, AI_REASONING: { extract: 'none', city: 'none', rank: 'low', write: 'none' }, REASONING_HEADROOM: 2000 } : name === 'openai' ? class { constructor() { throw new Error('No live AI calls in tests') } } : require(name)
handlerModule._compile(handlerSource, 'ai-handler.cjs')
async function invoke(method, body) {
 let status, payload
 const res = { setHeader() {}, status(value) { status = value; return this }, json(value) { payload = value; return this } }
 await handlerModule.exports.default({ method, body }, res)
 return { status, payload }
}
test('AI route accepts the search array and survives AI failure', async () => {
 const offers = normalizeFlightOffers(envelope([raw('2', 200), raw('1', 100)]))
 const result = await invoke('POST', offers)
 assert.equal(result.status, 200); assert.equal(result.payload[0], offers[1]); assert.equal(result.payload[1], offers[0])
})
test('AI route rejects the former incompatible envelope and wrong method', async () => {
 assert.equal((await invoke('POST', { data: [] })).status, 400)
 assert.equal((await invoke('GET', [])).status, 405)
})
test('empty search skips AI and returns a valid empty array', async () => {
 assert.deepEqual(await invoke('POST', []), { status: 200, payload: [] })
})
test('round trips preserve both directions and connecting segments without changing total price', () => {
 const value=raw('rt','450')
 value.segments.push(direction([leg('BER','FRA','2026-12-05T10:00:00','2026-12-05T11:00:00'),leg('FRA','ZRH','2026-12-05T12:00:00','2026-12-05T14:00:00','LH','Lufthansa')],14400))
 const [offer]=normalizeFlightOffers(envelope([value]),true)
 assert.equal(offer.price,450);assert.equal(offer.returnLeg.departure.iataCode,'BER');assert.equal(offer.returnLeg.arrival.iataCode,'ZRH');assert.equal(offer.returnLeg.stops,1);assert.equal(offer.returnLeg.segments.length,2)
 assert.equal(selectFlightIds([offer],['rt'])[0].returnLeg,offer.returnLeg)
})
test('a requested return trip never silently becomes a one-way offer',()=>{
 assert.throws(()=>normalizeFlightOffers(envelope([raw('oneway',100)]),true))
 const invalid=raw('bad',100);invalid.segments.push({legs:[]})
 assert.throws(()=>normalizeFlightOffers(envelope([invalid]),true))
})
test('normalization retains valid offers beyond the former fifteen-offer limit', () => {
 const data=Array.from({length:20},(_,i)=>raw(String(i+1),100+i))
 const offers=normalizeFlightOffers(envelope(data))
 assert.equal(offers.length,20);assert.equal(offers[19].id,'20')
})
test('Booking COM prices in units and nanos and durations in seconds are converted exactly', () => {
 const value = raw('n', 0); value.priceBreakdown.total = { currencyCode: 'EUR', units: 199, nanos: 990000000 }; value.segments[0].totalTime = 7500
 const [offer] = normalizeFlightOffers(envelope([value]))
 assert.equal(offer.price, 199.99); assert.equal(offer.currency, 'EUR'); assert.equal(offer.duration, 'PT2H5M')
 const noPrice = raw('x', 0); delete noPrice.priceBreakdown
 assert.throws(() => normalizeFlightOffers(envelope([noPrice])))
})
test('airline logos from the provider are kept only when they are safe https links', () => {
 const ok = raw('logo', 100); ok.segments[0].legs[0].carriersData[0].logo = 'https://r-xx.bstatic.com/data/airlines_logo/LX.png'
 const bad = raw('nologo', 100); bad.segments[0].legs[0].carriersData[0].logo = 'javascript:alert(1)'
 const [a, b] = normalizeFlightOffers(envelope([ok, bad]))
 assert.equal(a.outboundLeg.airlineLogo, 'https://r-xx.bstatic.com/data/airlines_logo/LX.png'); assert.equal(b.outboundLeg.airlineLogo, undefined)
})

test('Booking baggage: per traveller and direction, fare flags win, unknown stays unknown', () => {
  const { bookingBaggage, combineBags, isFlightOffer } = compiled.exports
  const cabin = (maxPiece, extra = {}) => ({ travellerReference: '1', luggageAllowance: { luggageType: 'HAND', maxPiece, ...extra }, personalItem: true })
  const checked = (maxPiece, extra = {}) => ({ travellerReference: '1', luggageAllowance: { luggageType: 'CHECKED_IN', ruleType: 'PIECE_BASED', maxPiece, ...extra } })
  assert.deepEqual(bookingBaggage({ travellerCabinLuggage: [cabin(0)], travellerCheckedLuggage: [] }, {}), { cabin: { included: false }, checked: { included: false }, personalItem: true })
  assert.deepEqual(bookingBaggage({ travellerCabinLuggage: [cabin(1, { maxWeightPerPiece: 8, massUnit: 'KG' })], travellerCheckedLuggage: [checked(1, { maxWeightPerPiece: 50.7, massUnit: 'LB' })] }, {}), { cabin: { included: true, pieces: 1, weightKg: 8 }, checked: { included: true, pieces: 1, weightKg: 23 }, personalItem: true })
  assert.deepEqual(bookingBaggage({ travellerCabinLuggage: [cabin(1)], travellerCheckedLuggage: [checked(1)] }, { checkinBaggageExcluded: true }).checked, { included: false })
  assert.equal(bookingBaggage({}, {}), undefined, 'no luggage fields: unknown, not «none»')
  assert.equal(bookingBaggage({ travellerCabinLuggage: [] }, {}), undefined, 'empty cabin list is not read as «no carry-on»')
  assert.deepEqual(combineBags([{ included: true, pieces: 2, weightKg: 23 }, { included: true, pieces: 1, weightKg: 20 }]), { included: true, pieces: 1, weightKg: 20 })
  assert.deepEqual(combineBags([{ included: true }, undefined]), undefined)
  assert.deepEqual(combineBags([{ included: false }, undefined]), { included: false })
  const offer = { ...raw('bags', 99), segments: [{ ...raw('x', 1).segments[0], travellerCabinLuggage: [cabin(1)], travellerCheckedLuggage: [checked(1, { maxWeightPerPiece: 23, massUnit: 'KG' })] }] }
  const [normalized] = normalizeFlightOffers({ data: { flightOffers: [offer] } })
  assert.deepEqual(normalized.baggage, { cabin: { included: true, pieces: 1 }, checked: { included: true, pieces: 1, weightKg: 23 }, personalItem: true })
  assert.equal(normalizeFlightOffers({ data: { flightOffers: [raw('none', 50)] } })[0].baggage, undefined)
  assert.equal(isFlightOffer({ ...normalized, baggage: { cabin: { included: 'yes' } } }), false)
  assert.equal(isFlightOffer({ ...normalized, baggage: { checked: { included: true, weightKg: 999 } } }), false)
})
