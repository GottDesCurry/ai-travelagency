const test = require('node:test'), assert = require('node:assert/strict'), ts = require('typescript'), fs = require('node:fs'), Module = require('node:module')
function load(path, dependencies = {}) {
 const m = new Module(path); m.require = name => dependencies[name] || (name.endsWith('/rate-limit') ? require('./helpers/rate-limit.cjs') : require(name))
 m._compile(ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText, path)
 return m.exports
}
const deeplinks=load('src/lib/booking-deeplinks.ts')
const noSandbox={'../../src/lib/sandbox-providers':{liteApiSandboxKey:()=>null},'../../src/lib/liteapi':{},'../../src/lib/city-lookup':{},'../../src/lib/country-codes':{}}
const failures = load('src/lib/provider-errors.ts')
const flights = load('src/lib/flight-offers.ts')
const trip = load('src/lib/trip-search.ts')
const hotels = load('src/lib/hotel-offers.ts', { './flight-offers': flights })
test('all selected travel parameters are forwarded and encoded', () => {
 const f = new URLSearchParams(trip.flightQuery('ZRH','BER','2099-01-01','2099-01-05',4))
 assert.equal(f.get('adults'),'4'); assert.equal(f.get('returnDate'),'2099-01-05')
 const h = new URLSearchParams(trip.hotelQuery('A & B','2099-01-01','2099-01-05',4))
 assert.equal(h.get('city'),'A & B'); assert.equal(h.get('checkout'),'2099-01-05'); assert.equal(h.get('adults'),'4')
})
test('invalid calendar dates, past dates and stays without checkout are rejected', () => {
 for (const d of ['2026-02-30','2025-07-01','bad']) assert.ok(trip.validateTravelDates(d,''))
 assert.ok(trip.validateTravelDates('2099-01-01','',true)); assert.ok(trip.validateTravelDates('2099-01-01','2099-01-01',true))
 assert.equal(trip.validateTravelDates('2099-01-01','2099-01-05',true),null)
})
test('hotel adapter emits the format used by HotelCard with actual currency and safe links', () => {
 const [h] = hotels.normalizeHotelOffers({status:true,data:{hotels:[{hotel_id:1,property:{name:'Test',wishlistName:'Berlin',reviewScore:8.4,reviewScoreWord:'Sehr gut',photoUrls:['https://cf.bstatic.com/x.jpg','javascript:alert(1)'],priceBreakdown:{grossPrice:{value:250.456,currency:'EUR'}}}}]}})
 assert.equal(h.id,'1'); assert.equal(h.name,'Test'); assert.equal(h.address,'Berlin'); assert.equal(h.rating,'Sehr gut (8.4/10)'); assert.equal(h.price,250.46); assert.equal(h.currency,'EUR'); assert.equal(h.photo,'https://cf.bstatic.com/x.jpg'); assert.equal(h.bookingLink,undefined); assert.ok(hotels.isHotelOffer(h))
 const [unrated] = hotels.normalizeHotelOffers({data:{hotels:[{hotel_id:2,property:{name:'Ohne',photoUrls:['http://insecure/x.jpg'],priceBreakdown:{grossPrice:{currency:'CHF'}}}}]}})
 assert.equal(unrated.rating,''); assert.equal(unrated.price,null); assert.equal(unrated.photo,undefined)
 assert.deepEqual(hotels.normalizeHotelOffers({data:{hotels:[]}}),[])
 assert.throws(()=>hotels.normalizeHotelOffers({error:'fail'}))
})
test('hotel handler forwards dates and adults to the provider', async () => {
 const previous = process.env.RAPIDAPI_KEY; process.env.RAPIDAPI_KEY = 'test'
 const calls=[]
 const handler=load('pages/api/hotels.ts',{'../../src/lib/booking-deeplinks':deeplinks,'../../src/lib/hotel-offers':hotels,'../../src/lib/flight-offers':flights,'../../src/lib/trip-search':trip,'../../src/lib/provider-cache':load('src/lib/provider-cache.ts'),'../../src/lib/provider-errors':failures,...noSandbox,axios:{get:async(url,options)=>{calls.push({url,options});return {data:calls.length===1?{status:true,data:[{dest_id:'-1',search_type:'district'},{dest_id:-1746443,search_type:'city'}]}:{status:true,data:{hotels:[]}}}}}}).default
 let status,payload; const res={setHeader(){},status(s){status=s;return this},json(p){payload=p;return this}}
 try { await handler({method:'GET',query:{city:'Berlin',checkin:'2099-01-01',checkout:'2099-01-05',adults:'4'}},res)
 assert.equal(status,200);assert.deepEqual(payload.results,[]);const p=calls[1].options.params;assert.equal(p.adults,'4');assert.equal(p.arrival_date,'2099-01-01');assert.equal(p.departure_date,'2099-01-05');assert.equal(p.dest_id,'-1746443');assert.equal(p.search_type,'city');assert.equal(p.currency_code,'CHF')
 assert.match(calls[0].url,/^https:\/\/booking-com15\.p\.rapidapi\.com\/api\/v1\/hotels\/searchDestination$/);assert.equal(calls[0].options.params.query,'Berlin');assert.equal(calls[0].options.headers['X-RapidAPI-Host'],'booking-com15.p.rapidapi.com')
 }finally{if(previous===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=previous}
})

test('hotel access, quota and timeout failures retain distinct HTTP statuses',async()=>{
 const previous=process.env.RAPIDAPI_KEY;process.env.RAPIDAPI_KEY='test'
 try {
  for(const [error,expected] of [[{response:{status:403,data:{secret:'private'}}},503],[{response:{status:429}},429],[{code:'ETIMEDOUT'},504]]) {
   const handler=load('pages/api/hotels.ts',{'../../src/lib/booking-deeplinks':deeplinks,'../../src/lib/hotel-offers':hotels,'../../src/lib/flight-offers':flights,'../../src/lib/trip-search':trip,'../../src/lib/provider-cache':load('src/lib/provider-cache.ts'),'../../src/lib/provider-errors':failures,...noSandbox,axios:{get:async()=>{throw error}}}).default
   let status,payload;const res={setHeader(){},status(s){status=s;return this},json(p){payload=p;return this}}
   await handler({method:'GET',query:{city:'Berlin',checkin:'2099-01-01',checkout:'2099-01-05',adults:'1'}},res)
   assert.equal(status,expected);assert.ok(!JSON.stringify(payload).includes('private'))
  }
 } finally {if(previous===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=previous}
})
test('hotel adapter keeps up to 20 hotels with provider stars, review score, count and a larger photo', () => {
 const one = i => ({hotel_id:i,property:{name:`Hotel ${i}`,propertyClass:4,accuratePropertyClass:i===0?0:4,reviewScore:8.4,reviewCount:1234,photoUrls:['https://cf.bstatic.com/xdata/images/hotel/square60/1.jpg?k=a'],priceBreakdown:{grossPrice:{value:100+i,currency:'CHF'}}}})
 const offers = hotels.normalizeHotelOffers({data:{hotels:Array.from({length:25},(_,i)=>one(i))}})
 assert.equal(offers.length,20); const [h]=offers
 assert.equal(h.stars,4); assert.equal(h.reviewScore,8.4); assert.equal(h.reviewCount,1234)
 assert.equal(h.photo,'https://cf.bstatic.com/xdata/images/hotel/max500/1.jpg?k=a')
 const [bare] = hotels.normalizeHotelOffers({data:{hotels:[{hotel_id:1,property:{name:'X',propertyClass:7,reviewScore:11,reviewCount:-1,priceBreakdown:{grossPrice:{value:1,currency:'CHF'}}}}]}})
 assert.equal(bare.stars,undefined); assert.equal(bare.reviewScore,undefined); assert.equal(bare.reviewCount,undefined); assert.ok(hotels.isHotelOffer(bare))
 assert.equal(hotels.largerPhoto('https://example.com/square60/a.jpg'),'https://example.com/square60/a.jpg')
 assert.equal(hotels.isHotelOffer({...bare,stars:2.5}),false)
})
