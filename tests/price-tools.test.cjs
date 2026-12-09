const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts'),filters=load('src/lib/flight-filters.ts'),trip=load('src/lib/trip-search.ts')
const deeplinks=load('src/lib/booking-deeplinks.ts')
const insights=load('src/lib/price-insights.ts',{'./flight-filters':filters})
const nearby=load('src/lib/nearby-airports.ts')
const calendar=load('src/lib/flight-calendar.ts',{'./flight-offers':offers,'./trip-search':trip})
const failures=load('src/lib/provider-errors.ts')

const seg=(from,to,dep,arr,code='LX')=>({departure:{iataCode:from,at:dep},arrival:{iataCode:to,at:arr},airlineCode:code})
const leg=(segments,duration,airline='Swiss')=>({duration,stops:segments.length-1,departure:segments[0].departure,arrival:segments[segments.length-1].arrival,airline,airlineCode:segments[0].airlineCode,segments})
const flight=(id,price,outbound,extra={})=>({id,price,currency:'CHF',duration:outbound.duration,stops:outbound.stops,departure:outbound.departure,arrival:outbound.arrival,airline:outbound.airline,airlineCode:outbound.airlineCode,outboundLeg:outbound,...extra})
const direct=leg([seg('ZRH','BER','2099-01-01T10:00:00','2099-01-01T11:30:00')],'PT1H30M')
const viaFra=leg([seg('ZRH','FRA','2099-01-01T06:00:00','2099-01-01T07:00:00','EW'),seg('FRA','BER','2099-01-01T10:00:00','2099-01-01T11:10:00','EW')],'PT5H10M','Eurowings')

test('metropolitan codes are searched as whole cities, single airports as airports',()=>{
 assert.equal(deeplinks.placeId('LON'),'LON.CITY');assert.equal(deeplinks.placeId('ZRH'),'ZRH.AIRPORT')
 const allAirports=require('../src/data/iata-codes.json').filter(e=>e.airport==='All airports').map(e=>e.code)
 for(const code of allAirports) assert.ok(deeplinks.METRO_CODES.has(code),`${code} is a city code in the lookup table`)
 const url=new URL(deeplinks.bookingFlightLink('tok',{origin:'ZRH',destination:'PAR',date:'2099-01-01',adults:1}))
 assert.equal(url.pathname,'/flights/ZRH.AIRPORT-PAR.CITY/tok/');assert.equal(url.searchParams.get('to'),'PAR.CITY')
})

test('the same itinerary from two sources keeps the cheaper offer and shows the other price',()=>{
 const booking=flight('b1',150,direct,{provider:'booking'}),other=flight('b2',90,viaFra,{provider:'booking'})
 const duffel=flight('d1',130,direct,{provider:'duffel',testData:true}),duffelOnly=flight('d2',70,viaFra,{provider:'duffel',currency:'EUR',testData:true})
 const merged=offers.mergeFlightOffers([[booking,other],[duffel,duffelOnly]])
 assert.deepEqual(merged.map(o=>o.id),['d1','b2','d2'])
 assert.deepEqual(merged[0].alsoAt,[{provider:'booking',price:150,currency:'CHF'}])
 assert.ok(merged.every(offers.isFlightOffer))
 assert.equal(offers.isFlightOffer({...booking,alsoAt:[{provider:'kiwi',price:1,currency:'CHF'}]}),false,'only known providers')
 assert.equal(offers.isFlightOffer({...booking,provider:'other'}),false)
 // Same source twice and equal ids are not merged into price comparisons.
 assert.deepEqual(offers.mergeFlightOffers([[booking,flight('b3',140,direct,{provider:'booking'})],[booking]]).map(o=>o.id),['b1','b3'])
})

test('price check: position against the median and what a direct or faster flight costs extra',()=>{
 const cheap=flight('cheap',100,viaFra,{provider:'booking'}),mid=flight('mid',160,viaFra,{provider:'booking'}),fast=flight('fast',135,direct,{provider:'booking'})
 const result=insights.priceInsights([mid,fast,cheap])
 assert.equal(result.cheapest.id,'cheap');assert.equal(result.median,135);assert.equal(result.belowMedianPercent,26);assert.equal(result.spread,60)
 assert.deepEqual(result.tradeOffs.map(t=>[t.kind,t.offer.id,t.extra,t.savedMinutes,t.savedStops]),[['direct','fast',35,220,1]])
 assert.deepEqual(result.sources,['booking'])
 assert.equal(insights.priceInsights([]),null)
 assert.deepEqual(insights.priceInsights([fast]).tradeOffs,[],'cheapest is already direct')
 assert.equal(insights.readableMinutes(220),'3 Std. 40 Min.');assert.equal(insights.readableMinutes(45),'45 Min.')
 const eur=flight('eur',10,direct,{currency:'EUR'})
 assert.equal(insights.priceInsights([cheap,eur]).count,1,'other currencies are not compared')
})

test('nearby airports exist only where curated',()=>{
 assert.deepEqual(nearby.nearbyAirports('ZRH').map(a=>a.code),['BSL'])
 assert.deepEqual(nearby.nearbyAirports('BER'),[])
})

test('price calendar keeps only valid days with a provider price, cheapest per day',()=>{
 const money=(units,nanos=0,currencyCode='CHF')=>({units,nanos,currencyCode})
 const days=calendar.normalizeCalendar({data:[
  {departureDate:'2099-01-03',price:money(120)},{departureDate:'2099-01-02',price:money(99,500000000)},
  {departureDate:'2099-01-03',price:money(110)},{departureDate:'2099-02-30',price:money(1)},{departureDate:'2099-01-04'},
  {departureDate:'2099-01-05',returnDate:'2099-01-09',price:money(80)},{departureDate:'2099-01-06',price:money(-1)},
 ]})
 assert.deepEqual(days,[{date:'2099-01-02',price:99.5,currency:'CHF'},{date:'2099-01-03',price:110,currency:'CHF'},{date:'2099-01-05',returnDate:'2099-01-09',price:80,currency:'CHF'}])
 assert.ok(days.every(calendar.isCalendarDay))
 assert.deepEqual(calendar.normalizeCalendar({data:[]}),[])
 assert.throws(()=>calendar.normalizeCalendar({data:{}}),/Unexpected calendar response/)
 assert.throws(()=>calendar.normalizeCalendar({data:[{foo:1}]}),/No valid days/)
 assert.deepEqual(calendar.moveTrip('2099-01-30','2099-02-03',{date:'2099-02-01',price:1,currency:'CHF'}),{date:'2099-02-01',returnDate:'2099-02-05'})
 assert.deepEqual(calendar.moveTrip('2099-01-30','',{date:'2099-01-28',price:1,currency:'CHF'}),{date:'2099-01-28',returnDate:''})
 assert.deepEqual(calendar.moveTrip('2099-01-30','2099-02-03',{date:'2099-01-31',returnDate:'2099-02-02',price:1,currency:'CHF'}),{date:'2099-01-31',returnDate:'2099-02-02'})
})

const rate={allowRequest:()=>true,pagesClient:()=>'t',RATE_LIMIT_MESSAGE:'limit'}
const response=()=>{const r={statusCode:0,body:null,headers:{},status(c){r.statusCode=c;return r},json(b){r.body=b;return r},setHeader(k,v){r.headers[k]=v}};return r}
async function withKey(key,fn){const old=process.env.RAPIDAPI_KEY;if(key===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=key;try{return await fn()}finally{if(old===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=old}}
function pricesHandler(axios){return load('pages/api/flight-prices.ts',{'../../src/lib/provider-errors':failures,'../../src/lib/rate-limit':rate,'../../src/lib/provider-cache':load('src/lib/provider-cache.ts'),'../../src/lib/trip-search':trip,'../../src/lib/booking-deeplinks':deeplinks,'../../src/lib/flight-calendar':calendar,axios}).default}

test('price calendar endpoint validates input, asks getMinPrice once and hides upstream details',async()=>{
 const calls=[]
 const handler=pricesHandler({get:async(url,options)=>{calls.push({url,options});return {data:{data:[{departureDate:'2099-01-02',price:{units:88,nanos:0,currencyCode:'CHF'}}]}}}})
 await withKey(undefined,async()=>{const r=response();await handler({method:'GET',query:{origin:'ZRH',destination:'LON',date:'2099-01-01',adults:'1'},headers:{}},r);assert.equal(r.statusCode,503)})
 await withKey('k',async()=>{
  const bad=response();await handler({method:'GET',query:{origin:'ZRH',destination:'ZRH',date:'2099-01-01'},headers:{}},bad);assert.equal(bad.statusCode,400)
  const ok=response();await handler({method:'GET',query:{origin:'ZRH',destination:'LON',date:'2099-01-01',returnDate:'2099-01-05',adults:'2'},headers:{}},ok)
  assert.equal(ok.statusCode,200);assert.deepEqual(ok.body,[{date:'2099-01-02',price:88,currency:'CHF'}])
  assert.equal(calls[0].url,'https://booking-com15.p.rapidapi.com/api/v1/flights/getMinPrice');assert.equal(calls[0].options.params.toId,'LON.CITY');assert.equal(calls[0].options.params.returnDate,'2099-01-05')
  const again=response();await handler({method:'GET',query:{origin:'ZRH',destination:'LON',date:'2099-01-01',returnDate:'2099-01-05',adults:'2'},headers:{}},again)
  assert.equal(calls.length,1,'second identical request comes from the cache')
  const failing=pricesHandler({get:async()=>{const e=Error('key k leaked');e.response={status:429};throw e}})
  const limited=response();await failing({method:'GET',query:{origin:'ZRH',destination:'BER',date:'2099-01-01'},headers:{}},limited)
  assert.equal(limited.statusCode,429);assert.ok(!JSON.stringify(limited.body).includes('leaked'))
 })
})

test('flight search compares all configured sources and survives one failing source',async()=>{
 const bookingPayload={data:{flightOffers:[{token:'tok_1',priceBreakdown:{total:{units:150,nanos:0,currencyCode:'CHF'}},segments:[{departureAirport:{code:'ZRH'},arrivalAirport:{code:'BER'},departureTime:'2099-01-01T10:00:00',arrivalTime:'2099-01-01T11:30:00',totalTime:5400,legs:[{departureAirport:{code:'ZRH'},arrivalAirport:{code:'BER'},departureTime:'2099-01-01T10:00:00',arrivalTime:'2099-01-01T11:30:00',carriersData:[{name:'Swiss',code:'LX'}]}]}]}]}}
 const duffelOffer=flight('off_1',120,direct,{testData:true})
 const make=(duffel,get)=>load('src/lib/flight-search.ts',{'./serpapi-budget':{serpApiAllowed:async()=>true,noteSerpApiSearches:()=>{}},'./booking-deeplinks':deeplinks,'./trip-search':trip,'./flight-offers':offers,'./provider-errors':failures,'./provider-cache':load('src/lib/provider-cache.ts'),'./affiliate':{travelpayoutsConfig:()=>null},'./travelpayouts':{},'./serpapi':{serpApiKey:()=>null},'./sandbox-providers':{duffelTestToken:()=>'duffel_test_x'},'./duffel':duffel,axios:{get}}).searchFlights
 await withKey('k',async()=>{
  const both=await make({searchDuffel:async()=>[duffelOffer]},async()=>({data:bookingPayload}))({origin:'ZRH',destination:'BER',date:'2099-01-01',adults:'1'})
  assert.equal(both.status,200);assert.equal(both.body.length,1)
  assert.equal(both.body[0].provider,'duffel');assert.deepEqual(both.body[0].alsoAt,[{provider:'booking',price:150,currency:'CHF'}])
  const duffelDown=await make({searchDuffel:async()=>{throw Object.assign(Error('x'),{response:{status:500}})}},async()=>({data:bookingPayload}))({origin:'ZRH',destination:'BER',date:'2099-01-02',adults:'1'})
  assert.equal(duffelDown.status,200);assert.equal(duffelDown.body[0].provider,'booking');assert.match(duffelDown.body[0].bookingLink,/ZRH\.AIRPORT-BER\.AIRPORT/)
  const allDown=await make({searchDuffel:async()=>{throw Object.assign(Error('x'),{response:{status:401}})}},async()=>{throw Object.assign(Error('y'),{response:{status:429}})})({origin:'ZRH',destination:'BER',date:'2099-01-03',adults:'1'})
  assert.equal(allDown.status,429)
 })
})
