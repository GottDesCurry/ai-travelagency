const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const airlineNames=load('src/lib/airline-names.ts')
const offers=load('src/lib/flight-offers.ts')
const aff=load('src/lib/affiliate.ts')
const airportTime=load('src/lib/airport-time.ts',{'../data/airport-timezones.json':require('../src/data/airport-timezones.json')})
const tp=load('src/lib/travelpayouts.ts',{'./aviasales-itinerary':aviasalesItinerary,'./airline-names':airlineNames,'./flight-offers':offers,'./affiliate':aff,'./airport-time':airportTime})
const viator=load('src/lib/viator.ts',{'./flight-offers':offers})
const json=(body,status=200)=>({ok:status>=200&&status<300,status,json:async()=>body})

test('partner config only accepts well-formed values and never needs keys for fallbacks',()=>{
 assert.equal(aff.travelpayoutsConfig({}),null)
 assert.equal(aff.travelpayoutsConfig({TRAVELPAYOUTS_MARKER:'abc'}),null)
 assert.deepEqual(aff.travelpayoutsConfig({TRAVELPAYOUTS_MARKER:' 123456 '}),{marker:'123456',token:null,trs:null})
 assert.deepEqual(aff.travelpayoutsConfig({TRAVELPAYOUTS_MARKER:'123456',TRAVELPAYOUTS_TOKEN:'0123456789abcdef0123456789abcdef',TRAVELPAYOUTS_TRS:'98765'}),{marker:'123456',token:'0123456789abcdef0123456789abcdef',trs:'98765'})
 assert.equal(aff.viatorApiKey({VIATOR_API_KEY:'short'}),null)
 assert.equal(aff.viatorApiKey({VIATOR_API_KEY:'a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6'}),'a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6')
 assert.deepEqual(aff.partnerStatus({}),{flightPrices:false,links:false,activities:false})
 assert.deepEqual(aff.partnerStatus({TRAVELPAYOUTS_MARKER:'123456',TRAVELPAYOUTS_TOKEN:'0123456789abcdef0123456789abcdef'}),{flightPrices:true,links:false,activities:false})
 assert.equal(aff.isPartnerStatus({flightPrices:true,links:false,activities:false}),true)
 assert.equal(aff.isPartnerStatus({links:true}),false)
})

test('partner redirect only forwards https links to approved partner sites',()=>{
 const extras=load('src/lib/trip-extras.ts')
 for(const extra of extras.TRIP_EXTRAS){const site=aff.partnerSite(extra.link);assert.ok(site,extra.link);assert.ok(aff.TRAVELPAYOUTS_BRANDS.includes(site))}
 assert.deepEqual(extras.TRIP_EXTRAS.map(extra=>extra.id),['car','transfer','esim','tickets','luggage','delay'])
 assert.equal(aff.partnerSite('https://airhelp.com.evil.example/'),null)
 assert.equal(aff.partnerSite('https://www.booking.com/searchresults.html?ss=Berlin'),'booking.com')
 assert.equal(aff.partnerSite('https://flights.booking.com/flights/ZRH.AIRPORT-BER.AIRPORT/x/'),'booking.com')
 assert.equal(aff.partnerSite('https://www.viator.com/tours/x'),'viator.com')
 for(const bad of ['http://www.booking.com/','https://booking.com.evil.example/','https://evilbooking.com/','https://user:pw@booking.com/','https://booking.com:8443/','javascript:alert(1)',42,null])assert.equal(aff.partnerSite(bad),null)
 assert.equal(aff.partnerRedirect('https://www.booking.com/a?b=1'),'/api/go?u=https%3A%2F%2Fwww.booking.com%2Fa%3Fb%3D1')
 assert.equal(aff.partnerRedirect('https://example.com/'),'https://example.com/')
})

test('aviasales search links use the documented route format and the marker',()=>{
 assert.equal(aff.aviasalesSearchLink({origin:'ZRH',destination:'BER',date:'2099-03-10',returnDate:'2099-03-14',adults:2},'123456'),'https://www.aviasales.com/search/ZRH1003BER14032?marker=123456')
 assert.equal(aff.aviasalesSearchLink({origin:'ZRH',destination:'BER',date:'2099-03-10',adults:1}),'https://www.aviasales.com/search/ZRH1003BER1')
 assert.equal(aff.aviasalesSearchLink({origin:'zrh',destination:'BER',date:'2099-03-10',adults:1}),undefined)
 assert.equal(aff.aviasalesSearchLink({origin:'ZRH',destination:'BER',date:'2099-03-10',adults:12}),undefined)
})

const query={origin:'ZRH',destination:'BER',date:'2099-03-10',returnDate:'2099-03-14',adults:1}
const row=(extra={})=>({origin:'ZRH',destination:'BER',origin_airport:'ZRH',destination_airport:'BER',price:129,airline:'LX',flight_number:'974',departure_at:'2099-03-10T07:05:00+01:00',return_at:'2099-03-14T18:40:00+01:00',transfers:0,return_transfers:0,link:'/search/ZRH1003BER14031?t=abc',...extra})

test('cached Aviasales prices keep only the searched days, valid links and add the marker',()=>{
 const payload={success:true,currency:'chf',data:[row({price:180}),row(),row({departure_at:'2099-03-11T07:05:00+01:00'}),row({link:'//evil.example/x'}),row({link:'https://evil.example/x'}),row({price:'99'}),row({destination:'TXL',destination_airport:'TXL'})]}
 const result=tp.normalizeCachedPrices(payload,query,'123456')
 assert.equal(result.length,2)
 assert.equal(result[0].price,129);assert.equal(result[0].currency,'CHF');assert.equal(result[0].airline,'LX');assert.equal(result[0].flightNumber,'974')
 assert.equal(result[0].link,'https://www.aviasales.com/search/ZRH1003BER14031?t=abc&marker=123456')
 assert.equal(tp.isCachedFlightPrice(result[0]),true)
 assert.equal(tp.isCachedFlightPrice({...result[0],link:'https://evil.example/'}),false)
 assert.throws(()=>tp.normalizeCachedPrices({success:false,error:'x'},query,'1'))
 const oneWay=tp.normalizeCachedPrices({success:true,data:[row({return_at:undefined}),row()]},{...query,returnDate:undefined},'1')
 assert.equal(oneWay.length,1);assert.equal(oneWay[0].returnAt,undefined)
})

test('price request sends the token in a header, never in the URL',async()=>{
 const url=tp.pricesForDatesUrl(query)
 assert.match(url,/^https:\/\/api\.travelpayouts\.com\/aviasales\/v3\/prices_for_dates\?/)
 assert.doesNotMatch(url,/token/)
 assert.match(url,/return_at=2099-03-14/);assert.match(url,/one_way=false/);assert.match(url,/currency=chf/)
 let seen
 const result=await tp.fetchCachedPrices(query,{marker:'123456',token:'0123456789abcdef0123456789abcdef',trs:null},async(u,init)=>{seen={u,init};return json({success:true,data:[row()]})})
 assert.equal(seen.init.headers['X-Access-Token'],'0123456789abcdef0123456789abcdef');assert.equal(result.length,1)
 assert.deepEqual(await tp.fetchCachedPrices(query,{marker:'1',token:null,trs:null},async()=>{throw new Error('no call')}),[])
 await assert.rejects(tp.fetchCachedPrices(query,{marker:'1',token:'0123456789abcdef0123456789abcdef',trs:null},async()=>json({},401)))
})

test('partner link conversion validates the answer and caches it',async()=>{
 tp.clearPartnerLinkCache()
 const config={marker:'123456',token:'0123456789abcdef0123456789abcdef',trs:'98765'}
 let calls=0,body
 const ok=async(u,init)=>{calls++;body=JSON.parse(init.body);return json({result:{links:[{url:'x',code:'success',partner_url:'https://tp.media/r?marker=123456&u=x'}]}})}
 assert.equal(await tp.convertPartnerLink('https://www.booking.com/a',config,ok),'https://tp.media/r?marker=123456&u=x')
 assert.deepEqual(body,{trs:98765,marker:123456,shorten:false,links:[{url:'https://www.booking.com/a'}]})
 assert.equal(await tp.convertPartnerLink('https://www.booking.com/a',config,ok),'https://tp.media/r?marker=123456&u=x');assert.equal(calls,1)
 assert.equal(await tp.convertPartnerLink('https://www.booking.com/b',config,async()=>json({result:{links:[{code:'failed',message:'not subscribed'}]}})),null)
 assert.equal(await tp.convertPartnerLink('https://www.booking.com/c',config,async()=>json({result:{links:[{code:'success',partner_url:'javascript:alert(1)'}]}})),null)
 assert.equal(await tp.convertPartnerLink('https://www.booking.com/d',{...config,trs:null},ok),null)
})

const destinations={destinations:[{destinationId:1,name:'Berlin',type:'COUNTRY'},{destinationId:488,name:'Berlin',type:'CITY',iataCodes:['TXL']},{destinationId:999,name:'Zurich',type:'CITY',iataCodes:['ZRH']},{destinationId:'x',name:'Bad',type:'CITY'}]}
const product=(extra={})=>({productCode:'5010P1',title:' Berlin Wall Tour ',productUrl:'https://www.viator.com/tours/Berlin/x/d488-5010P1?mcid=42383&pid=P0001&medium=api',pricing:{summary:{fromPrice:35.5},currency:'CHF'},reviews:{combinedAverageRating:4.7,totalReviews:1200},duration:{fixedDurationInMinutes:150},flags:['FREE_CANCELLATION'],images:[{isCover:false,variants:[{width:100,url:'https://img/1'}]},{isCover:true,variants:[{width:200,url:'https://img/s'},{width:480,url:'https://img/m'},{width:1000,url:'https://img/l'}]}],...extra})

test('viator destinations are matched by airport code first, then by city name',()=>{
 assert.equal(viator.findDestinationId(destinations,'Zürich','ZRH'),999)
 assert.equal(viator.findDestinationId(destinations,'Zürich'),999)
 assert.equal(viator.findDestinationId(destinations,'Berlin','BER'),488)
 assert.equal(viator.findDestinationId(destinations,'Atlantis'),null)
 assert.throws(()=>viator.findDestinationId({},'Berlin'))
})

test('viator products are validated; only viator.com links with their tracking are kept',()=>{
 const tours=viator.normalizeTours({products:[product(),product({productCode:'b',productUrl:'https://evil.example/x'}),product({productCode:'c',pricing:{summary:{},currency:'CHF'}}),product({productCode:'d',title:''}),product({productCode:'e',duration:{variableDurationFromMinutes:60,variableDurationToMinutes:120},reviews:{},flags:[],images:[]})]})
 assert.equal(tours.length,2)
 assert.deepEqual(tours[0],{code:'5010P1',title:'Berlin Wall Tour',price:35.5,currency:'CHF',link:'https://www.viator.com/tours/Berlin/x/d488-5010P1?mcid=42383&pid=P0001&medium=api',rating:4.7,reviews:1200,image:'https://img/m',durationMinutes:150,freeCancellation:true})
 assert.deepEqual({d:tours[1].durationMinutes,to:tours[1].durationToMinutes,r:tours[1].rating,i:tours[1].image,f:tours[1].freeCancellation},{d:60,to:120,r:undefined,i:undefined,f:false})
 assert.equal(viator.isTour(tours[0]),true);assert.equal(viator.isTour({...tours[0],link:'https://evil.example/'}),false)
 assert.throws(()=>viator.normalizeTours({}))
})

test('viator search uses the API key header, caches destinations and asks for the trip dates',async()=>{
 viator.clearViatorCache()
 const calls=[]
 const fake=async(u,init)=>{calls.push({u,init});if(u.endsWith('/search/freetext'))return json({code:'NOT_FOUND'},404);return u.endsWith('/destinations')?json(destinations):json({products:[product()],totalCount:1})}
 const tours=await viator.searchTours('a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6',{city:'Berlin',iata:'BER',startDate:'2099-03-10',endDate:'2099-03-14',locale:'de'},fake)
 assert.equal(tours.length,1)
 assert.equal(calls[0].init.headers['exp-api-key'],'a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6')
 assert.equal(calls[2].u,'https://api.viator.com/partner/products/search');assert.equal(calls[2].init.headers['Accept-Language'],'de')
 assert.deepEqual(JSON.parse(calls[2].init.body).filtering,{destination:'488',startDate:'2099-03-10',endDate:'2099-03-14'})
 await viator.searchTours('a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6',{city:'Berlin',locale:'en'},fake)
 assert.equal(calls.filter(c=>c.u.endsWith('/destinations')).length,1)
 assert.deepEqual(await viator.searchTours('a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6',{city:'Atlantis',locale:'de'},fake),[])
})

test('the Travelpayouts Drive script is only loaded when switched on and built from the project id',()=>{
 assert.equal(aff.travelpayoutsDriveScript({TRAVELPAYOUTS_TRS:'613971'}),null)
 assert.equal(aff.travelpayoutsDriveScript({TRAVELPAYOUTS_DRIVE:'on',TRAVELPAYOUTS_MARKER:'819144'}),null)
 assert.equal(aff.travelpayoutsDriveScript({TRAVELPAYOUTS_DRIVE:'on',TRAVELPAYOUTS_TRS:'61<script>'}),null)
 assert.equal(aff.travelpayoutsDriveScript({TRAVELPAYOUTS_DRIVE:' ON ',TRAVELPAYOUTS_MARKER:'819144',TRAVELPAYOUTS_TRS:'613971'}),'https://tpembars.com/NjEzOTcx.js?t=613971')
})

test('partner failure reasons in logs are short and never carry query strings',()=>{
 const errors=load('src/lib/provider-errors.ts')
 assert.equal(errors.safeReason(new Error('Viator products HTTP 400')),'Viator products HTTP 400')
 assert.equal(errors.safeReason(new Error('bad https://api.example/x?token=secret')),'bad https://api.example/x?…')
 assert.equal(errors.safeReason('x'),'unknown')
 const timeout=new Error('timed out');timeout.name='TimeoutError'
 assert.equal(errors.safeReason(timeout),'TimeoutError: timed out')
})

test('viator errors carry the status and Viator\'s own error code for the logs',async()=>{
 viator.clearViatorCache()
 await assert.rejects(viator.searchTours('a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6',{city:'Berlin',locale:'de'},async u=>u.includes('sandbox')?json({},401):json({code:'UNAUTHORIZED',message:'Invalid API key'},401)),/Viator freetext 401, destinations HTTP 401 UNAUTHORIZED Invalid API key/)
})

test('viator falls back to the taxonomy destination list for basic-access keys',async()=>{
 viator.clearViatorCache()
 const v1={data:[{destinationId:488,destinationName:'Berlin',destinationType:'CITY',iataCode:'BER'},{destinationId:5,destinationName:'Germany',destinationType:'COUNTRY'}]}
 assert.equal(viator.findDestinationId(v1,'Berlin','BER'),488)
 assert.equal(viator.findDestinationId(v1,'Berlin'),488)
 const seen=[]
 const fake=async u=>{seen.push(u);if(u.endsWith('/search/freetext'))return json({},404);if(u.endsWith('/partner/destinations'))return json({code:'FORBIDDEN'},403);if(u.endsWith('/v1/taxonomy/destinations'))return json(v1);return json({products:[product()]})}
 const tours=await viator.searchTours('a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6',{city:'Berlin',iata:'BER',locale:'de'},fake)
 assert.equal(tours.length,1)
 assert.deepEqual(seen,['https://api.viator.com/partner/search/freetext','https://api.viator.com/partner/destinations','https://api.viator.com/partner/v1/taxonomy/destinations','https://api.viator.com/partner/products/search'])
})

test('viator uses the free-text destination search first and spots a sandbox key',async()=>{
 viator.clearViatorCache()
 assert.equal(viator.freetextDestinationId({destinations:{results:[{id:'5',name:'Berlin Brandenburg'},{id:488,name:'Berlin'}]}},'Berlin'),488)
 assert.equal(viator.freetextDestinationId({destinations:{results:[{id:'77',name:'Zurich'}]}},'Zürich'),77)
 const seen=[]
 const ok=async(u,init)=>{seen.push({u,body:init.body});return u.endsWith('/search/freetext')?json({destinations:{results:[{id:'488',name:'Berlin'}]}}):json({products:[product()]})}
 assert.equal((await viator.searchTours('a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6',{city:'Berlin',locale:'de'},ok)).length,1)
 assert.deepEqual(JSON.parse(seen[0].body).searchTypes,[{searchType:'DESTINATIONS',pagination:{start:1,count:5}}])
 assert.equal(JSON.parse(seen[1].body).filtering.destination,'488')
 viator.clearViatorCache()
 await assert.rejects(viator.searchTours('a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6',{city:'Berlin',locale:'de'},async u=>u.includes('sandbox')?json({destinations:[]}):json({},404)),/only works on the sandbox/)
})

test('eSIM card opens the Airalo page of the destination country, else the start page',()=>{
 const extras=load('src/lib/trip-extras.ts')
 assert.equal(extras.airaloLink('Germany'),'https://www.airalo.com/germany-esim')
 assert.equal(extras.airaloLink('Czech Republic'),'https://www.airalo.com/czech-republic-esim')
 assert.equal(extras.airaloLink('USA'),'https://www.airalo.com/united-states-esim')
 for(const bad of [null,undefined,'','Côte d’Ivoire','../x'])assert.equal(extras.airaloLink(bad),'https://www.airalo.com/')
 const list=extras.tripExtras('Germany')
 assert.equal(list.find(extra=>extra.id==='esim').link,'https://www.airalo.com/germany-esim')
 assert.equal(list.length,extras.TRIP_EXTRAS.length)
 for(const extra of list)assert.ok(aff.partnerSite(extra.link))
})

test('city pass card appears only where Go City sells a pass, right after the tickets card',()=>{
 const extras=load('src/lib/trip-extras.ts')
 assert.equal(extras.goCityLink('Rome'),'https://gocity.com/en/rome')
 assert.equal(extras.goCityLink('new york'),'https://gocity.com/en/new-york')
 assert.equal(extras.goCityLink('Honolulu'),'https://gocity.com/en/oahu')
 for(const none of [null,undefined,'','Berlin','Zurich','constructor','__proto__','Romeo'])assert.equal(extras.goCityLink(none),null)
 const rome=extras.tripExtras('Italy','Rome')
 assert.deepEqual(rome.map(extra=>extra.id),['car','transfer','esim','tickets','citypass','luggage','delay'])
 const pass=rome.find(extra=>extra.id==='citypass')
 assert.equal(pass.link,'https://gocity.com/en/rome');assert.equal(pass.brand,'Go City')
 assert.equal(aff.partnerSite(pass.link),'gocity.com');assert.ok(aff.TRAVELPAYOUTS_BRANDS.includes('gocity.com'))
 assert.equal(extras.tripExtras('Germany','Berlin').some(extra=>extra.id==='citypass'),false)
 assert.equal(extras.tripExtras(null).some(extra=>extra.id==='citypass'),false)
})
