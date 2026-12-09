const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const links=load('src/lib/booking-deeplinks.ts'),offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),failures=load('src/lib/provider-errors.ts')
test('flight link points to the provider offer by its token and carries the search',()=>{
 const url=new URL(links.bookingFlightLink('d6a1f_H0.x-1',{origin:'ZRH',destination:'BER',date:'2099-01-01',returnDate:'2099-01-05',adults:2}))
 assert.equal(url.origin,'https://flights.booking.com');assert.equal(url.pathname,'/flights/ZRH.AIRPORT-BER.AIRPORT/d6a1f_H0.x-1/')
 assert.equal(url.searchParams.get('type'),'ROUNDTRIP');assert.equal(url.searchParams.get('adults'),'2');assert.equal(url.searchParams.get('depart'),'2099-01-01');assert.equal(url.searchParams.get('return'),'2099-01-05')
 assert.equal(new URL(links.bookingFlightLink('t',{origin:'ZRH',destination:'BER',date:'2099-01-01',adults:1})).searchParams.get('type'),'ONEWAY')
 const long='d6a1f_H4sIAAAAAAAA_'+'Ab+/='.repeat(300),encoded=new URL(links.bookingFlightLink(long,{origin:'ZRH',destination:'BER',date:'2099-01-01',adults:1}))
 assert.equal(decodeURIComponent(encoded.pathname.split('/')[3]),long);assert.equal(encoded.pathname.split('/').length,5)
 for(const bad of ['','a b','x\ny','x'.repeat(4097)])assert.equal(links.bookingFlightLink(bad,{origin:'ZRH',destination:'BER',date:'2099-01-01',adults:1}),undefined)
})
test('hotel link searches Booking.com for that hotel with dates and guests',()=>{
 const url=new URL(links.bookingHotelLink('Hotel Adlon & Spa',{city:'Berlin',checkin:'2099-01-01',checkout:'2099-01-05',adults:3}))
 assert.equal(url.origin+url.pathname,'https://www.booking.com/searchresults.html');assert.equal(url.searchParams.get('ss'),'Hotel Adlon & Spa, Berlin')
 assert.equal(url.searchParams.get('checkin'),'2099-01-01');assert.equal(url.searchParams.get('checkout'),'2099-01-05');assert.equal(url.searchParams.get('group_adults'),'3')
 assert.equal(new URL(links.bookingHotelLink('Berlin Mitte Hotel',{city:'berlin',checkin:'a',checkout:'b',adults:1})).searchParams.get('ss'),'Berlin Mitte Hotel')
 assert.equal(links.bookingHotelLink('  ',{city:'Berlin',checkin:'a',checkout:'b',adults:1}),undefined)
})
test('Booking COM flight results get a provider link that passes the safe-link check',async()=>{
 const raw={token:'tok_1',priceBreakdown:{total:{currencyCode:'CHF',units:100,nanos:0}},segments:[{departureAirport:{code:'ZRH'},arrivalAirport:{code:'BER'},departureTime:'2099-01-01T10:00:00',arrivalTime:'2099-01-01T12:00:00',totalTime:7200,legs:[{departureAirport:{code:'ZRH'},arrivalAirport:{code:'BER'},departureTime:'2099-01-01T10:00:00',arrivalTime:'2099-01-01T12:00:00',carriersData:[{name:'Swiss',code:'LX'}]}]}]}
 const search=load('src/lib/flight-search.ts',{'./serpapi-budget':{serpApiAllowed:async()=>true,noteSerpApiSearches:()=>{}},'./booking-deeplinks':links,'./trip-search':trip,'./flight-offers':offers,'./provider-errors':failures,'./provider-cache':load('src/lib/provider-cache.ts'),'./affiliate':{travelpayoutsConfig:()=>null},'./travelpayouts':{},'./serpapi':{serpApiKey:()=>null},'./sandbox-providers':{duffelTestToken:()=>null},'./duffel':{},axios:{get:async()=>({data:{status:true,data:{flightOffers:[raw]}}})}}).searchFlights
 const old=process.env.RAPIDAPI_KEY;process.env.RAPIDAPI_KEY='test'
 try{const {status,body}=await search({origin:'ZRH',destination:'BER',date:'2099-01-01',adults:'1'});assert.equal(status,200);assert.match(body[0].bookingLink,/^https:\/\/flights\.booking\.com\/flights\/ZRH\.AIRPORT-BER\.AIRPORT\/tok_1\//);assert.equal(offers.httpsBookingLink(body[0].bookingLink),body[0].bookingLink)}
 finally{if(old===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=old}
})
