const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const airlineNames=load('src/lib/airline-names.ts')
const offers=load('src/lib/flight-offers.ts'),aff=load('src/lib/affiliate.ts'),trip=load('src/lib/trip-search.ts')
const airportTime=load('src/lib/airport-time.ts',{'../data/airport-timezones.json':require('../src/data/airport-timezones.json')})
const tp=load('src/lib/travelpayouts.ts',{'./aviasales-itinerary':aviasalesItinerary,'./airline-names':airlineNames,'./flight-offers':offers,'./affiliate':aff,'./airport-time':airportTime})
const hotelOffers=load('src/lib/hotel-offers.ts',{'./flight-offers':offers})
const serp=load('src/lib/serpapi.ts',{'./flight-offers':offers,'./hotel-offers':hotelOffers})
const deeplinks=load('src/lib/booking-deeplinks.ts'),failures=load('src/lib/provider-errors.ts')
const json=(body,status=200)=>({ok:status>=200&&status<300,status,json:async()=>body})
const KEY='a'.repeat(64)

test('airport time zones give the local arrival time at the destination',()=>{
 assert.equal(airportTime.airportTimeZone('ZRH'),'Europe/Zurich');assert.equal(airportTime.airportTimeZone('JFK'),'America/New_York');assert.equal(airportTime.airportTimeZone('XXX'),null)
 // 10:25 in Zurich (09:25 UTC) + 9 h → 13:25 in New York (winter, UTC-5).
 assert.equal(airportTime.localAirportTime(Date.parse('2027-01-15T10:25:00+01:00')+9*3600000,'JFK'),'2027-01-15T13:25:00')
 assert.equal(airportTime.localAirportTime(Date.parse('2027-01-15T23:30:00+01:00')+120*60000,'LHR'),'2027-01-16T00:30:00')
})

const row=(extra={})=>({origin:'ZRH',destination:'JFK',origin_airport:'ZRH',destination_airport:'JFK',price:420,airline:'LX',flight_number:'14',departure_at:'2027-01-15T10:25:00+01:00',transfers:0,duration_to:540,link:'/search/ZRH1501JFK1?t=abc',...extra})
test('cached Aviasales prices become flight offers with real local times, marked as cached',()=>{
 const query={origin:'ZRH',destination:'JFK',date:'2027-01-15',adults:1}
 const list=tp.cachedFlightOffers({success:true,currency:'chf',data:[row(),row({price:390,transfers:1,duration_to:720,departure_at:'2027-01-15T07:00:00+01:00'}),row({departure_at:'2027-01-16T07:00:00+01:00'}),row({duration_to:undefined,duration:undefined}),row({destination_airport:'XYZ',destination:'XYZ'}),row({link:'https://evil.example/'})]},query,'819144')
 assert.equal(list.length,2);assert.ok(list.every(offers.isFlightOffer))
 const [cheap,direct]=list
 assert.equal(cheap.price,390);assert.equal(cheap.stops,1);assert.equal(cheap.arrival.at,'2027-01-15T13:00:00')
 assert.equal(direct.departure.at,'2027-01-15T10:25:00');assert.equal(direct.arrival.at,'2027-01-15T13:25:00');assert.equal(direct.duration,'PT9H')
 assert.equal(direct.provider,'aviasales');assert.equal(direct.cached,true);assert.equal(direct.currency,'CHF')
 assert.equal(new URL(direct.bookingLink).searchParams.get('marker'),'819144');assert.equal(new URL(direct.bookingLink).origin,'https://www.aviasales.com')
 assert.throws(()=>tp.cachedFlightOffers({success:false},query,'1'))
})
test('cached round trips need both directions and are skipped when a city code hides the return airport',()=>{
 const rt=row({return_at:'2027-01-22T18:00:00-05:00',duration_back:480,return_transfers:0})
 const ok=tp.cachedFlightOffers({success:true,data:[rt,{...rt,duration_back:undefined}]},{origin:'ZRH',destination:'JFK',date:'2027-01-15',returnDate:'2027-01-22',adults:1},'1')
 assert.equal(ok.length,1);assert.equal(ok[0].returnLeg.departure.at,'2027-01-22T18:00:00');assert.equal(ok[0].returnLeg.arrival.at,'2027-01-23T08:00:00');assert.equal(ok[0].returnLeg.departure.iataCode,'JFK')
 const metro=tp.cachedFlightOffers({success:true,data:[{...rt,destination:'NYC'}]},{origin:'ZRH',destination:'NYC',date:'2027-01-15',returnDate:'2027-01-22',adults:1},'1')
 assert.equal(metro.length,0)
 const oneWayMetro=tp.cachedFlightOffers({success:true,data:[row({destination:'NYC'})]},{origin:'ZRH',destination:'NYC',date:'2027-01-15',adults:1},'1')
 assert.equal(oneWayMetro.length,1);assert.equal(oneWayMetro[0].arrival.iataCode,'JFK')
})

const seg=(from,to,dep,arr,code='LX')=>({departure:{iataCode:from,at:dep},arrival:{iataCode:to,at:arr},airlineCode:code})
const leg=(segments,duration)=>({duration,stops:segments.length-1,departure:segments[0].departure,arrival:segments[segments.length-1].arrival,airline:'Swiss',airlineCode:segments[0].airlineCode,segments})
const flight=(id,price,outbound,extra={})=>({id,price,currency:'CHF',duration:outbound.duration,stops:outbound.stops,departure:outbound.departure,arrival:outbound.arrival,airline:outbound.airline,airlineCode:outbound.airlineCode,outboundLeg:outbound,...extra})
test('one list: a live price stays in front of a cheaper cached price for the same flight',()=>{
 const via=leg([seg('ZRH','FRA','2027-01-15T07:00:00','2027-01-15T08:00:00'),seg('FRA','JFK','2027-01-15T10:00:00','2027-01-15T13:00:00')],'PT12H')
 const booking=flight('b1',450,via,{provider:'booking'})
 const cachedLeg=leg([seg('ZRH','JFK','2027-01-15T07:00:00','2027-01-15T13:00:00')],'PT12H');cachedLeg.stops=1
 const cached=flight('aviasales:1',390,cachedLeg,{provider:'aviasales',cached:true,stops:1,bookingLink:'https://www.aviasales.com/search/x?marker=1'})
 const other=flight('aviasales:2',300,leg([seg('ZRH','JFK','2027-01-15T12:00:00','2027-01-15T15:00:00','UA')],'PT9H'),{provider:'aviasales',cached:true,bookingLink:'https://www.aviasales.com/search/y?marker=1'})
 const google=flight('google:1',440,via,{provider:'google',bookingLink:'https://www.google.com/travel/flights?tfs=1'})
 const merged=offers.mergeFlightOffers([[booking],[google],[cached,other]])
 assert.deepEqual(merged.map(o=>o.id),['google:1','aviasales:2'])
 assert.deepEqual(merged[0].alsoAt,[{provider:'booking',price:450,currency:'CHF'},{provider:'aviasales',price:390,currency:'CHF',cached:true,link:'https://www.aviasales.com/search/x?marker=1'}])
 assert.ok(merged.every(offers.isFlightOffer))
 assert.equal(offers.isFlightOffer({...booking,alsoAt:[{provider:'aviasales',price:1,currency:'CHF',link:'https://evil.example/'}]}),false)
})
test('share links keep Google only for its flight pages',()=>{
 assert.equal(offers.trustedProviderLink('https://www.google.com/travel/flights?tfs=x'),'https://www.google.com/travel/flights?tfs=x')
 assert.equal(offers.trustedProviderLink('https://www.google.com/url?q=https://evil.example'),undefined)
 assert.equal(offers.trustedProviderLink('https://www.aviasales.com/search/x'),'https://www.aviasales.com/search/x')
 assert.equal(serp.googleFlightsLink('https://www.google.com/url?q=x'),undefined);assert.equal(serp.googleFlightsLink('https://google.com.evil.example/travel/flights'),undefined)
})

const gFlight=(from,to,dep,arr,number='LX 1234',airline='Swiss')=>({departure_airport:{name:from,id:from,time:dep},arrival_airport:{name:to,id:to,time:arr},duration:90,airline,airline_logo:'https://www.gstatic.com/flights/airline_logos/70px/LX.png',flight_number:number})
const gPage=(items,extra={})=>({search_metadata:{status:'Success',google_flights_url:'https://www.google.com/travel/flights?hl=de&tfs=abc'},best_flights:items,...extra})
test('Google Flights answers become offers with every connecting flight',()=>{
 const page=serp.readGoogleFlights(gPage([{flights:[gFlight('ZRH','FRA','2027-01-15 7:00','2027-01-15 8:00','LH 1187','Lufthansa'),gFlight('FRA','BER','2027-01-15 9:30','2027-01-15 10:40','LH 190','Lufthansa')],total_duration:220,price:180,departure_token:'tok'},{flights:[gFlight('ZRH','BER','2027-01-15 10:00','2027-01-15 11:30')],total_duration:90,price:'x'}],{other_flights:[{flights:[gFlight('ZRH','BER','2027-01-15 12:00','2027-01-15 13:30')],total_duration:90,price:150}]}))
 assert.equal(page.options.length,2);assert.equal(page.link,'https://www.google.com/travel/flights?hl=de&tfs=abc')
 const first=page.options[0]
 assert.equal(first.leg.stops,1);assert.equal(first.leg.departure.at,'2027-01-15T07:00:00');assert.equal(first.leg.segments[1].airlineCode,'LH');assert.equal(first.leg.duration,'PT3H40M');assert.equal(first.departureToken,'tok')
 assert.throws(()=>serp.readGoogleFlights({error:'Invalid API key.'}));assert.throws(()=>serp.readGoogleFlights({search_metadata:{status:'Processing'}}))
 assert.equal(serp.serpApiKey({SERPAPI_KEY:' '+KEY+' '}),KEY);assert.equal(serp.serpApiKey({SERPAPI_KEY:'x y'}),null);assert.equal(serp.serpApiKey({}),null)
})
test('Google Flights round trip: return flights for the cheapest outbound flights, key never leaks',async()=>{
 const urls=[]
 const fetchImpl=async url=>{urls.push(url);const u=new URL(url)
  if(u.searchParams.get('departure_token')==='bad') return json({},500)
  if(u.searchParams.get('departure_token')) return json(gPage([{flights:[gFlight('BER','ZRH','2027-01-22 18:00','2027-01-22 19:30')],total_duration:90,price:u.searchParams.get('departure_token')==='t1'?260:300}]))
  return json(gPage([{flights:[gFlight('ZRH','BER','2027-01-15 7:00','2027-01-15 8:30')],total_duration:90,price:200,departure_token:'t1'},{flights:[gFlight('ZRH','BER','2027-01-15 9:00','2027-01-15 10:30')],total_duration:90,price:210,departure_token:'t2'},{flights:[gFlight('ZRH','BER','2027-01-15 11:00','2027-01-15 12:30')],total_duration:90,price:400,departure_token:'bad'}]))}
 const list=await serp.searchGoogleFlights(KEY,{origin:'ZRH',destination:'BER',date:'2027-01-15',returnDate:'2027-01-22',adults:1},fetchImpl)
 assert.equal(urls.length,1+serp.ROUND_TRIP_OUTBOUNDS)
 const first=new URL(urls[0]);assert.equal(first.searchParams.get('type'),'1');assert.equal(first.searchParams.get('currency'),'CHF');assert.equal(first.searchParams.get('return_date'),'2027-01-22')
 assert.deepEqual(list.map(o=>o.price),[260,300]);assert.ok(list.every(offers.isFlightOffer));assert.equal(list[0].returnLeg.departure.iataCode,'BER');assert.equal(list[0].provider,'google')
 assert.equal(new Set(list.map(o=>o.id)).size,2)
 const oneWay=await serp.searchGoogleFlights(KEY,{origin:'ZRH',destination:'BER',date:'2027-01-15',adults:1},fetchImpl)
 assert.equal(oneWay.length,3);assert.equal(new URL(urls.at(-1)).searchParams.get('type'),'2')
 await assert.rejects(serp.searchGoogleFlights(KEY,{origin:'ZRH',destination:'BER',date:'2027-01-15',adults:1},async()=>json({error:'x'},401)),error=>!String(error.message).includes(KEY)&&error.response.status===401)
})

test('shared search: only live sources, a cached Aviasales price never enters the list',async()=>{
 const previous={...process.env};process.env.RAPIDAPI_KEY='k'
 let cachedCalls=0
 const make=get=>load('src/lib/flight-search.ts',{'./serpapi-budget':{serpApiAllowed:async()=>true,noteSerpApiSearches:()=>{}},'./booking-deeplinks':deeplinks,'./trip-search':trip,'./flight-offers':offers,'./provider-errors':failures,'./provider-cache':load('src/lib/provider-cache.ts'),'./affiliate':{travelpayoutsConfig:()=>({marker:'1',token:'t'.repeat(32),trs:null})},'./travelpayouts':{searchCachedOffers:async()=>{cachedCalls++;return []}},'./serpapi':{serpApiKey:()=>null},'./sandbox-providers':{duffelTestToken:()=>null},'./duffel':{},axios:{get}}).searchFlights
 const quota=async()=>{throw Object.assign(Error('y'),{response:{status:429}})}
 try{
  const failed=await make(quota)({origin:'ZRH',destination:'BER',date:'2099-01-01',adults:'1'})
  assert.equal(failed.status,429,'a live error is reported, not filled with cached prices')
  const empty=await make(async()=>({data:{data:{flightOffers:[]}}}))({origin:'ZRH',destination:'BER',date:'2099-01-03',adults:'1'})
  assert.equal(empty.status,200);assert.deepEqual(empty.body,[])
  assert.equal(cachedCalls,0)
 } finally { process.env=previous }
})

test('the Google Flights log summary shows the answer shape but no values or key',()=>{
 const text=serp.describeGoogleFlights({search_metadata:{status:'Success',id:'x'},best_flights:[{flights:[{departure_airport:{id:'ZRH',time:'2027-01-15 10:25'},flight_number:'LX 1234'}],price:180,total_duration:90}],other_flights:[]})
 assert.match(text,/status=Success/);assert.match(text,/best_flights=array\(1\)/);assert.match(text,/price:number/);assert.match(text,/time:"9999-99-99 99:99"/)
 assert.ok(!text.includes('180')&&!text.includes('ZRH')&&!text.includes('1234'))
})

test('Google Hotels answers become hotel offers with total price, Google score and the hotel website',()=>{
 const payload={search_metadata:{status:'Success'},properties:[
  {type:'hotel',name:'Hotel Adlon Kempinski Berlin',property_token:'p1',link:'https://www.kempinski.com/adlon',total_rate:{extracted_lowest:812.4},overall_rating:4.6,reviews:9123,extracted_hotel_class:5,images:[{thumbnail:'https://lh3.googleusercontent.com/a',original_image:'http://insecure.example/a.jpg'}]},
  {type:'vacation rental',name:'Flat',total_rate:{extracted_lowest:100}},
  {type:'hotel',name:'Motel One',link:'http://motel-one.example',overall_rating:9}]}
 const list=serp.readGoogleHotels(payload)
 assert.equal(list.length,2);assert.ok(list.every(hotelOffers.isHotelOffer))
 assert.deepEqual(list[0],{id:'google:p1',name:'Hotel Adlon Kempinski Berlin',address:'',rating:'Google 4.6/5',price:812.4,currency:'CHF',photo:'https://lh3.googleusercontent.com/a',bookingLink:'https://www.kempinski.com/adlon',stars:5,reviewCount:9123,provider:'google'})
 assert.equal(list[1].price,null);assert.equal(list[1].bookingLink,undefined);assert.equal(list[1].rating,'')
 assert.deepEqual(serp.readGoogleHotels({error:"Google hasn't returned any results for this query."}),[])
 assert.throws(()=>serp.readGoogleHotels({error:'Invalid API key.'}))
 const url=new URL(serp.googleHotelsUrl({city:'Berlin',checkin:'2027-01-15',checkout:'2027-01-17',adults:2},KEY))
 assert.equal(url.searchParams.get('engine'),'google_hotels');assert.equal(url.searchParams.get('q'),'Hotels Berlin');assert.equal(url.searchParams.get('adults'),'2');assert.equal(url.searchParams.get('currency'),'CHF')
})
test('the same hotel from Booking.com and Google appears once with the lower price',()=>{
 const booking={id:'1',name:'Adlon Kempinski',address:'Mitte',rating:'Hervorragend (9.2/10)',price:850,currency:'CHF',provider:'booking',bookingLink:'https://www.booking.com/x'}
 const google={id:'google:p1',name:'Hotel Adlon Kempinski',address:'',rating:'Google 4.6/5',price:812.4,currency:'CHF',provider:'google'}
 const other={id:'2',name:'Motel One',address:'',rating:'',price:120,currency:'CHF',provider:'booking'}
 const merged=hotelOffers.mergeHotelOffers([[booking,other],[google]])
 assert.deepEqual(merged.map(h=>h.id),['google:p1','2']);assert.deepEqual(merged[0].alsoAt,[{provider:'booking',price:850,currency:'CHF'}])
 assert.ok(merged.every(hotelOffers.isHotelOffer))
 assert.equal(hotelOffers.isHotelOffer({...other,alsoAt:[{provider:'kiwi',price:1,currency:'CHF'}]}),false)
 assert.equal(hotelOffers.hotelNameKey('Hôtel  The Ritz & Co.'),'ritz and co')
})

test('Google Flights is asked with the number of travellers',async()=>{
 const previous={...process.env};delete process.env.RAPIDAPI_KEY
 const seen=[]
 const search=load('src/lib/flight-search.ts',{'./serpapi-budget':{serpApiAllowed:async()=>true,noteSerpApiSearches:()=>{}},'./booking-deeplinks':deeplinks,'./trip-search':trip,'./flight-offers':offers,'./provider-errors':failures,'./provider-cache':load('src/lib/provider-cache.ts'),'./affiliate':{travelpayoutsConfig:()=>null},'./travelpayouts':{},'./serpapi':{serpApiKey:()=>KEY,searchGoogleFlights:async(key,q)=>{seen.push(q.adults);return []}},'./sandbox-providers':{duffelTestToken:()=>null},'./duffel':{},axios:{}}).searchFlights
 try{const r=await search({origin:'ZRH',destination:'BER',date:'2099-03-01',adults:'3'});assert.equal(r.status,200);assert.deepEqual(seen,[3])}finally{process.env=previous}
})
test('Google Flights baggage notes: only clear statements count, the rest stays unknown',()=>{
 assert.deepEqual(serp.googleBaggage(['Checked baggage for a fee']),{checked:{included:false}})
 assert.deepEqual(serp.googleBaggage(['Carry-on bag not included','Checked baggage for a fee']),{cabin:{included:false},checked:{included:false}})
 assert.deepEqual(serp.googleBaggage(['1 free carry-on bag, 1 free checked bag']),{cabin:{included:true,pieces:1},checked:{included:true,pieces:1}})
 assert.deepEqual(serp.googleBaggage(['No overhead bin access']),{cabin:{included:false}})
 assert.equal(serp.googleBaggage(['Bag and fare conditions depend on the return flight']),undefined)
 assert.equal(serp.googleBaggage(['Average legroom (30 in)']),undefined);assert.equal(serp.googleBaggage(undefined),undefined)
 assert.deepEqual(serp.unreadBaggageNotes(['Checked baggage for a fee','Bag rules vary','Bag and fare conditions depend on the return flight','Wi-Fi']),['Bag rules vary'])
 const page=serp.readGoogleFlights(gPage([{flights:[gFlight('ZRH','BER','2027-01-15 10:00','2027-01-15 11:30')],total_duration:90,price:99,extensions:['Checked baggage for a fee']}]))
 assert.deepEqual(page.options[0].baggage,{checked:{included:false}})
 assert.equal(serp.googleFlightsLink('https://www.google.com/travel/flights?hl=en&tfs=abc'),'https://www.google.com/travel/flights?hl=de&tfs=abc','travellers get the German page')
 assert.equal(new URL(serp.googleFlightsUrl({origin:'ZRH',destination:'BER',date:'2027-01-15',adults:1},KEY)).searchParams.get('hl'),'en')
})

test('cached offers that need an airport change on your own (London Gatwick → Stansted) are left out',()=>{
 const query={origin:'ZRH',destination:'BGY',date:'2027-01-15',adults:1}
 const self=row({destination:'BGY',destination_airport:'BGY',price:80,transfers:1,duration_to:600,link:'/search/ZRH1501BGY1?t=U217993895001799395800000600ZRHLGWSTNBGY_abc_80'})
 const fair=row({destination:'BGY',destination_airport:'BGY',price:120,transfers:1,duration_to:300,link:'/search/ZRH1501BGY1?t=U217993895001799395800000300ZRHLTNBGY_abc_120'})
 assert.deepEqual(tp.cachedFlightOffers({success:true,data:[self,fair]},query,'1').map(o=>o.price),[120])
 assert.deepEqual(tp.normalizeCachedPrices({success:true,data:[self,fair]},query,'1').map(o=>o.price),[120])
})

test('cached offers name the connecting airport from the Aviasales link, only when it fits the leg',()=>{
 const query={origin:'ZRH',destination:'ATH',date:'2027-01-15',returnDate:'2027-01-18',adults:1}
 const rt=row({destination:'ATH',destination_airport:'ATH',transfers:1,return_transfers:0,duration_to:300,return_at:'2027-01-18T20:00:00+02:00',duration_back:200,link:'/search/ZRH1501ATH18011?t=LX17993895001799395800000300ZRHMUCATH17996694001799675400000200ATHZRH_abc_420'})
 const [offer]=tp.cachedFlightOffers({success:true,data:[rt]},query,'1')
 assert.deepEqual(offer.outboundLeg.stopovers,['MUC']);assert.equal(offer.returnLeg.stopovers,undefined);assert.ok(offers.isFlightOffer(offer))
 const [noChain]=tp.cachedFlightOffers({success:true,data:[{...rt,link:'/search/ZRH1501ATH18011'}]},query,'1')
 assert.equal(noChain.outboundLeg.stopovers,undefined)
 assert.equal(offers.isFlightOffer({...offer,outboundLeg:{...offer.outboundLeg,stopovers:['<b>']}}),false)
})

test('cached Aviasales offers show the airline name, keep the code',()=>{
  assert.equal(airlineNames.airlineName('U2'),'easyJet')
  assert.equal(airlineNames.airlineName('ZZ'),'ZZ')
  const [offer]=tp.cachedFlightOffers({success:true,data:[row()]},{origin:'ZRH',destination:'JFK',date:'2027-01-15',adults:1},'1')
  assert.equal(offer.airline,'Swiss');assert.equal(offer.airlineCode,'LX');assert.equal(offer.outboundLeg.airline,'Swiss')
})
