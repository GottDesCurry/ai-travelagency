const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts')
const hotelOffers=load('src/lib/hotel-offers.ts',{'./flight-offers':offers})
const serp=load('src/lib/serpapi.ts',{'./flight-offers':offers,'./hotel-offers':hotelOffers})
const live=load('src/lib/live-price.ts',{'./flight-offers':offers,'./serpapi':serp})
const KEY='a'.repeat(64)
const json=(body,status=200)=>({ok:status<300,status,json:async()=>body})
const gFlight=(from,to,dep,arr,airline='Vueling')=>({departure_airport:{name:from,id:from,time:dep},arrival_airport:{name:to,id:to,time:arr},duration:110,airline,airline_logo:'https://www.gstatic.com/flights/airline_logos/70px/VY.png',flight_number:'VY 6261'})
const gPage=items=>({search_metadata:{status:'Success',google_flights_url:'https://www.google.com/travel/flights?hl=en&tfs=abc'},best_flights:items})

test('live price: one SerpApi search, cheapest option on the asked day, key never in the answer',async()=>{
 const urls=[]
 const fetchImpl=async url=>{urls.push(url);return json(gPage([
  {flights:[gFlight('ZRH','BCN','2027-01-11 7:00','2027-01-11 8:50')],total_duration:110,price:64},
  {flights:[gFlight('ZRH','BCN','2027-01-11 13:00','2027-01-11 14:50','Swiss')],total_duration:110,price:58},
  {flights:[gFlight('ZRH','BCN','2027-01-12 0:30','2027-01-12 2:20')],total_duration:110,price:20}]))}
 const now=new Date('2026-12-15T16:00:00Z')
 const answer=await live.fetchLivePrice(KEY,{origin:'ZRH',destination:'BCN',date:'2027-01-11',adults:1},fetchImpl,now)
 assert.equal(urls.length,1)
 assert.equal(answer.status,'live');assert.equal(answer.price,58);assert.equal(answer.currency,'CHF');assert.equal(answer.roundTrip,false);assert.equal(answer.stops,0)
 assert.equal(answer.checkedAt,'2026-12-15T16:00:00.000Z');assert.equal(answer.link,'https://www.google.com/travel/flights?hl=de&tfs=abc')
 assert.ok(!JSON.stringify(answer).includes(KEY));assert.ok(live.isLivePrice(answer))
 const round=await live.fetchLivePrice(KEY,{origin:'ZRH',destination:'BCN',date:'2027-01-11',returnDate:'2027-01-15',adults:1},fetchImpl,now)
 assert.equal(urls.length,2,'a round trip also costs one search');assert.equal(new URL(urls[1]).searchParams.get('type'),'1');assert.equal(round.roundTrip,true)
 const none=await live.fetchLivePrice(KEY,{origin:'ZRH',destination:'BCN',date:'2027-01-13',adults:1},fetchImpl,now)
 assert.deepEqual(none,{status:'none',checkedAt:'2026-12-15T16:00:00.000Z'})
 await assert.rejects(live.fetchLivePrice(KEY,{origin:'ZRH',destination:'BCN',date:'2027-01-11',adults:1},async()=>json({},429)),error=>!String(error.message).includes(KEY))
})

test('live price answers are checked before they are shown',()=>{
 const ok={status:'live',price:58,currency:'CHF',roundTrip:false,airline:'Swiss',stops:0,checkedAt:'2026-12-15T16:00:00.000Z'}
 assert.ok(live.isLivePriceAnswer(ok));assert.ok(live.isLivePriceAnswer({status:'unavailable',fallback:'https://www.aviasales.com/search/ZRH1101BCN1?marker=1'}))
 assert.ok(!live.isLivePriceAnswer({...ok,price:-1}));assert.ok(!live.isLivePriceAnswer({...ok,link:'https://evil.example/travel/flights'}))
 assert.ok(!live.isLivePriceAnswer({status:'unavailable',fallback:'https://evil.example/'}));assert.ok(!live.isLivePriceAnswer({status:'live'}))
})

test('live price: «no results» from the price-sorted search gets one unsorted retry',async()=>{
 const urls=[];let extra=0
 const fetchImpl=async url=>{urls.push(url);return urls.length===1?json({search_metadata:{status:'Success'},error:"Google Flights hasn't returned any results for this query."}):json(gPage([{flights:[gFlight('ZRH','LIS','2027-02-19 7:00','2027-02-19 9:40','TAP')],total_duration:160,price:180}]))}
 const answer=await live.fetchLivePrice(KEY,{origin:'ZRH',destination:'LIS',date:'2027-02-19',returnDate:'2027-02-21',adults:1},fetchImpl,new Date('2026-12-16T17:00:00Z'),()=>{extra++})
 assert.equal(urls.length,2);assert.equal(extra,1)
 assert.equal(new URL(urls[0]).searchParams.get('sort_by'),'2');assert.equal(new URL(urls[1]).searchParams.has('sort_by'),false)
 assert.equal(answer.status,'live');assert.equal(answer.price,180)
})
