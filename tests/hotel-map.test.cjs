const test = require('node:test'), assert = require('node:assert/strict'), ts = require('typescript'), fs = require('node:fs'), Module = require('node:module')
function load(path, dependencies = {}) {
 const m = new Module(path); m.require = name => dependencies[name] || require(name)
 m._compile(ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText, path)
 return m.exports
}
const offers = load('src/lib/flight-offers.ts')
const hotels = load('src/lib/hotel-offers.ts', { './flight-offers': offers })
const serp = load('src/lib/serpapi.ts', { './flight-offers': offers, './hotel-offers': hotels })
const lite = load('src/lib/liteapi.ts', { './flight-offers': offers, './hotel-offers': hotels })
const map = load('src/lib/hotel-map.ts')

test('provider positions are accepted only when they are real coordinates', () => {
 assert.deepEqual(hotels.hotelLocation(52.5163, 13.3777), { lat: 52.5163, lng: 13.3777 })
 assert.deepEqual(hotels.hotelLocation('52.51630001', '13.3777'), { lat: 52.5163, lng: 13.3777 })
 for (const [lat, lng] of [[0, 0], [91, 10], [10, 181], [null, 13], ['', ''], ['abc', 1], [undefined, undefined], [NaN, 1]]) assert.equal(hotels.hotelLocation(lat, lng), undefined)
 const base = { id: 'h', name: 'Hotel', address: '', rating: '', price: 100, currency: 'CHF' }
 assert.ok(hotels.isHotelOffer({ ...base, location: { lat: 47.37, lng: 8.54 } }))
 assert.ok(!hotels.isHotelOffer({ ...base, location: { lat: '47.37', lng: 8.54 } }))
 assert.ok(!hotels.isHotelOffer({ ...base, location: { lat: 0, lng: 0 } }))
})

test('Booking.com, Google Hotels and LiteAPI keep the position they deliver and invent none', () => {
 const booking = hotels.normalizeHotelOffers({ data: { hotels: [
  { hotel_id: 1, property: { name: 'Mit Ort', latitude: 52.52, longitude: 13.405, priceBreakdown: { grossPrice: { value: 200, currency: 'CHF' } } } },
  { hotel_id: 2, property: { name: 'Ohne Ort', priceBreakdown: { grossPrice: { value: 150, currency: 'CHF' } } } }] } })
 assert.deepEqual(booking[0].location, { lat: 52.52, lng: 13.405 }); assert.equal('location' in booking[1], false)
 const google = serp.readGoogleHotels({ search_metadata: { status: 'Success' }, properties: [
  { type: 'hotel', name: 'Adlon', gps_coordinates: { latitude: 52.5162, longitude: 13.3801 }, total_rate: { extracted_lowest: 800 } },
  { type: 'hotel', name: 'Irgendwo', gps_coordinates: { latitude: 0, longitude: 0 } }] })
 assert.deepEqual(google[0].location, { lat: 52.5162, lng: 13.3801 }); assert.equal(google[1].location, undefined)
 const sandbox = lite.normalizeLiteHotels({ data: [{ hotelId: 'l1', roomTypes: [] }], hotels: [{ id: 'l1', name: 'Lite', latitude: 38.71, longitude: -9.14 }] })
 assert.deepEqual(sandbox[0].location, { lat: 38.71, lng: -9.14 })
})

test('merged hotels keep a position even when only the more expensive source sent one', () => {
 const booking = { id: 'b', name: 'Hotel Adlon', address: '', rating: '', price: 900, currency: 'CHF', provider: 'booking', location: { lat: 52.5163, lng: 13.3777 } }
 const google = { id: 'g', name: 'Adlon', address: '', rating: '', price: 800, currency: 'CHF', provider: 'google' }
 const [merged] = hotels.mergeHotelOffers([[booking], [google]])
 assert.equal(merged.id, 'g'); assert.deepEqual(merged.location, booking.location); assert.ok(hotels.isHotelOffer(merged))
})

test('only hotels with a position go on the map; pins show the rounded total price', () => {
 const list = [{ id: 'a', price: 320.5, currency: 'CHF', location: { lat: 1, lng: 1 } }, { id: 'b', price: 100, currency: 'CHF' }]
 assert.deepEqual(map.mappableHotels(list).map(h => h.id), ['a'])
 assert.equal(map.pinLabel({ price: 1240.6, currency: 'CHF' }, 'en-GB'), 'CHF 1,241')
 assert.equal(map.pinLabel({ price: null, currency: 'CHF' }), null)
})
