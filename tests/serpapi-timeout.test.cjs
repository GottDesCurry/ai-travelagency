const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const failures=load('src/lib/provider-errors.ts'),offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts')
const hotelOffers=load('src/lib/hotel-offers.ts',{'./flight-offers':offers})
const serp=load('src/lib/serpapi.ts',{'./flight-offers':offers,'./hotel-offers':hotelOffers})

test('a fetch cut off by AbortSignal.timeout counts as «too slow», not as an invalid answer',async()=>{
 const error=await fetch('http://127.0.0.1:9',{signal:AbortSignal.timeout(1)}).catch(e=>e)
 const timeout=new DOMException('The operation was aborted due to timeout','TimeoutError')
 for(const value of [timeout, ...(error&&error.name==='TimeoutError'?[error]:[])]){
  const failure=failures.providerFailure(value,'Flug')
  assert.equal(failure.code,'PROVIDER_TIMEOUT');assert.equal(failure.status,504);assert.equal(failure.upstream,'TimeoutError')
 }
 assert.equal(failures.providerFailure(new Error('SerpApi error'),'Flug').code,'PROVIDER_INVALID_RESPONSE')
})

test('SerpApi gets enough time for a new search, and the search endpoints and browser wait longer',()=>{
 assert.ok(serp.SERPAPI_TIMEOUT_MS>=20000,'a new Google Flights search took over 15 s live')
 // Round trip = outbound search, then the return searches in parallel: two waits in a row.
 assert.ok(serp.SERPAPI_TIMEOUT_MS*2<60000)
 for(const file of ['pages/api/flights.ts','pages/api/flights-aggregated.ts','pages/api/hotels.ts']) assert.match(fs.readFileSync(file,'utf8'),/export const config = \{ maxDuration: 60 \}/,file)
 const client=fs.readFileSync('src/lib/search-client.ts','utf8')
 assert.match(client,/FLIGHT_SEARCH_TIMEOUT_MS = 65000/);assert.match(client,/HOTEL_SEARCH_TIMEOUT_MS = 65000/)
 for(const file of ['src/components/TripPlanner.tsx','src/components/PriceCheck.tsx','src/components/PriceWatchList.tsx']) assert.match(fs.readFileSync(file,'utf8'),/flights-aggregated[^\n]*FLIGHT_SEARCH_TIMEOUT_MS/,file)
 assert.doesNotMatch(fs.readFileSync('src/lib/serpapi.ts','utf8')+fs.readFileSync('src/lib/live-price.ts','utf8'),/AbortSignal\.timeout\(15000\)/)
})

test('when Booking.com is out of quota and Google Flights was only too slow, the traveller is told to try again',async()=>{
 const old=process.env.RAPIDAPI_KEY;process.env.RAPIDAPI_KEY='test'
 try{
  const search=load('src/lib/flight-search.ts',{'./serpapi-budget':{serpApiAllowed:async()=>true,noteSerpApiSearches:()=>{}},'./booking-deeplinks':load('src/lib/booking-deeplinks.ts'),'./trip-search':trip,'./flight-offers':offers,'./provider-errors':failures,'./provider-cache':load('src/lib/provider-cache.ts'),'./serpapi':{serpApiKey:()=>'k',ROUND_TRIP_OUTBOUNDS:2,searchGoogleFlights:async()=>{throw new DOMException('timeout','TimeoutError')}},'./sandbox-providers':{duffelTestToken:()=>null},'./duffel':{},axios:{get:async()=>{throw Object.assign(new Error('x'),{response:{status:429}})}}}).searchFlights
  const result=await search({origin:'ZRH',destination:'LIS',date:'2099-01-29',adults:'1'})
  assert.equal(result.status,504);assert.match(result.body.error,/zu langsam/)
 }finally{if(old===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=old}
})

test('Google Flights gets the airports of a city code (London, Rome …), single airports stay as they are',()=>{
 const deeplinks=load('src/lib/booking-deeplinks.ts')
 const params=(o,d)=>new URL(serp.googleFlightsUrl({origin:o,destination:d,date:'2099-01-01',adults:1},'k')).searchParams
 assert.equal(params('ZRH','LON').get('arrival_id'),'LHR,LGW,STN,LTN,LCY,SEN');assert.equal(params('ZRH','LON').get('departure_id'),'ZRH')
 assert.equal(params('ROM','IST').get('departure_id'),'FCO,CIA');assert.equal(params('ROM','IST').get('arrival_id'),'IST')
 // Every city code the site uses has a list of real airport codes.
 for(const code of deeplinks.METRO_CODES){const ids=serp.googleAirportIds(code);assert.notEqual(ids,code,code);assert.match(ids,/^[A-Z]{3}(,[A-Z]{3})*$/,code)}
})

test('a live price inside a line of text keeps spaces between price, airline and link',()=>{
 const source=fs.readFileSync('src/components/LivePrice.tsx','utf8')
 assert.match(source,/<\/strong>\{' '\}/);assert.match(source,/\{state\.link && <>\{' '\}<a /)
})

test('a SerpApi error answer: «no results» is an empty list, any other error is logged with its short text, never a key',()=>{
 assert.deepEqual(serp.readGoogleFlights({error:"Google Flights hasn't returned any results for this query."}),{options:[]})
 assert.throws(()=>serp.readGoogleFlights({error:'Your account has run out of searches.'}),/SerpApi error: Your account has run out of searches\./)
 const text=serp.serpApiErrorText('Invalid API key '+'a'.repeat(64)+' see https://serpapi.com/manage-api-key?x=1')
 assert.doesNotMatch(text,/aaaaaaaa|https?:/);assert.match(text,/^Invalid API key/)
})

test('without live flights the traveller gets plain search links to Google Flights and Aviasales, without a price',()=>{
 const affiliate=load('src/lib/affiliate.ts')
 const links=load('src/lib/flight-search-links.ts',{'./affiliate':affiliate})
 const round=links.flightSearchLinks({origin:'ZRH',destination:'LON',date:'2027-02-05',returnDate:'2027-02-08',adults:2},'de')
 const google=new URL(round.google);assert.equal(google.origin+google.pathname,'https://www.google.com/travel/flights')
 assert.equal(google.searchParams.get('q'),'Flights from ZRH to LON on 2027-02-05 through 2027-02-08');assert.equal(google.searchParams.get('hl'),'de');assert.equal(google.searchParams.get('curr'),'CHF')
 assert.equal(round.aviasales,'https://www.aviasales.com/search/ZRH0502LON08022')
 assert.equal(affiliate.partnerRedirect(round.aviasales),`/api/go?u=${encodeURIComponent(round.aviasales)}`)
 const one=links.flightSearchLinks({origin:'ZRH',destination:'BCN',date:'2027-01-22',adults:1},'ta')
 assert.match(new URL(one.google).searchParams.get('q'),/one way$/);assert.equal(one.aviasales,'https://www.aviasales.com/search/ZRH2201BCN1')
 assert.deepEqual(links.flightSearchLinks({origin:'zrh',destination:'BCN',date:'2027-01-22',adults:1},'de'),{})
 for(const file of ['app/page.tsx','src/components/TripPlanner.tsx']) assert.match(fs.readFileSync(file,'utf8'),/<FlightSearchLinks /,file)
})

test('when Google answers «no results» for the price-sorted search, it is asked once more unsorted',async()=>{
 const urls=[];let extra=0
 const flight=(dep,arr,at,arrAt)=>({departure_airport:{id:dep,time:at},arrival_airport:{id:arr,time:arrAt},airline:'Vueling',flight_number:'VY 6201'})
 const ok={search_metadata:{status:'Success'},best_flights:[{price:94,total_duration:115,flights:[flight('ZRH','BCN','2099-01-22 21:20','2099-01-22 23:15')]}]}
 const none={search_metadata:{status:'Success'},error:"Google Flights hasn't returned any results for this query."}
 const fetchImpl=async url=>{urls.push(new URL(url));return {ok:true,status:200,json:async()=>urls.length===1?none:ok}}
 const offers=await serp.searchGoogleFlights('k',{origin:'ZRH',destination:'BCN',date:'2099-01-22',adults:2},fetchImpl,()=>extra++)
 assert.equal(offers.length,1);assert.equal(offers[0].price,94);assert.equal(extra,1)
 assert.equal(urls[0].searchParams.get('sort_by'),'2');assert.equal(urls[1].searchParams.has('sort_by'),false)
 // A search that finds flights at once costs no extra search.
 urls.length=0;extra=0
 const direct=async url=>{urls.push(new URL(url));return {ok:true,status:200,json:async()=>ok}}
 assert.equal((await serp.searchGoogleFlights('k',{origin:'ZRH',destination:'BCN',date:'2099-01-22',adults:1},direct,()=>extra++)).length,1);assert.equal(urls.length,1);assert.equal(extra,0)
})
