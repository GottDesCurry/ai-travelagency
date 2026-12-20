const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),affiliate=load('src/lib/affiliate.ts')
const itinerary=load('src/lib/itinerary.ts',{'./flight-offers':offers,'./trip-search':trip})
const advisor=load('src/lib/advisor.ts',{'./flight-offers':offers})
const planner=load('src/lib/trip-planner.ts',{'./flight-offers':offers,'./advisor':advisor,'./itinerary':itinerary,'./trip-search':trip,'./affiliate':affiliate})
const compose=load('src/lib/trip-compose.ts',{'./flight-offers':offers})
const fallback=load('src/lib/trip-fallback.ts',{'./aviasales-itinerary':aviasalesItinerary,'./flight-offers':offers,'./affiliate':affiliate,'./trip-planner':planner})
const failures=load('src/lib/provider-errors.ts'),cache=load('src/lib/provider-cache.ts'),models=load('src/lib/ai-models.ts')
const i18n=load('src/lib/i18n.ts',{'./brand':load('src/lib/brand.ts'),'./i18n-site':load('src/lib/i18n-site.ts'),'./i18n-trip':load('src/lib/i18n-trip.ts'),'./i18n-tools':load('src/lib/i18n-tools.ts'),'./i18n-planner':load('src/lib/i18n-planner.ts'),'./locales/fr':load('src/lib/locales/fr.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}),'./locales/it':load('src/lib/locales/it.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}),'./locales/sq':load('src/lib/locales/sq.ts'),'./locales/ta':load('src/lib/locales/ta.ts'),'./locales/es':load('src/lib/locales/es.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')})})
const aiLanguage=load('src/lib/ai-language.ts',{'./i18n':i18n})
const destinations=[{code:'ZRH',city:'Zürich',country:'Schweiz'},{code:'LIS',city:'Lissabon',country:'Portugal'},{code:'MLA',city:'Malta',country:'Malta'}]

test('wish facts: only known airports, future dates, valid ranges and known interests',()=>{
 const facts=planner.readWishFacts({nights:3,people:2,origin:'zrh',date:'2099-03-12',interests:['Essen','Hacking','Strand']},destinations,'2026-12-09')
 assert.deepEqual(facts,{nights:3,people:2,origin:'ZRH',date:'2099-03-12',interests:['Essen','Strand']})
 assert.deepEqual(planner.readWishFacts({nights:40,people:0,origin:'XXX',date:'2020-01-01',interests:'Essen'},destinations,'2026-12-09'),{nights:null,people:null,origin:null,date:null,interests:[]})
 assert.equal(planner.validatePlannerRequest({wish:'x'}).ok,false)
 assert.deepEqual(planner.validatePlannerRequest({wish:' Sonne ',origin:'ZRH',people:2}),{ok:true,request:{wish:'Sonne',origin:'ZRH',people:2}})
 assert.deepEqual(planner.validatePlannerRequest({wish:'Sonne',origin:'Zürich',people:12}).request,{wish:'Sonne',origin:null,people:null})
})

test('target month and proposed dates stay in the future',()=>{
 assert.equal(planner.targetMonth(3,'2026-12-09'),'2027-03')
 assert.equal(planner.targetMonth(12,'2026-12-09'),'2026-12')
 assert.equal(planner.targetMonth(null,'2026-12-09'),'2027-01')
 assert.equal(planner.proposedDate('2027-03','2026-12-09'),'2027-03-10')
 assert.equal(planner.proposedDate('2026-12','2026-12-09'),'2026-12-23')
 assert.equal(planner.addDays('2027-02-27',3),'2027-03-02')
 assert.equal(planner.nightsBetween('2027-03-10','2027-03-14'),4)
 assert.ok(planner.monthPricesUrl('ZRH','LIS','2027-03').includes('departure_at=2027-03&return_at=2027-03&one_way=false'))
})

test('cheapest stay uses exactly the wanted nights, else one night off, never past or foreign routes',()=>{
 const row=(price,dep,ret,extra={})=>({origin:'ZRH',destination:'LIS',price,departure_at:`${dep}T10:00:00+01:00`,return_at:`${ret}T18:00:00+00:00`,link:'/search/ZRH1003LIS14031',...extra})
 const payload={success:true,currency:'chf',data:[row(90,'2027-03-01','2027-03-08'),row(150,'2027-03-10','2027-03-13'),row(120,'2027-03-11','2027-03-14'),row(80,'2027-03-12','2027-03-16'),row(10,'2026-12-01','2026-12-04'),row(20,'2027-03-02','2027-03-05',{destination:'OPO'}),row(30,'2027-03-02','2027-03-05',{link:'https://evil.example/x'})]}
 const stay=planner.cheapestStay(payload,'ZRH','LIS',3,'2026-12-09','819144')
 assert.equal(stay.date,'2027-03-11');assert.equal(stay.returnDate,'2027-03-14');assert.equal(stay.flight.price,120);assert.equal(stay.flight.currency,'CHF')
 assert.match(stay.flight.link,/^https:\/\/www\.aviasales\.com\/search\/ZRH1003LIS14031.*marker=819144/)
 assert.equal(planner.cheapestStay({success:true,data:[row(80,'2027-03-12','2027-03-16')]},'ZRH','LIS',3,'2026-12-09','1').flight.price,80,'one night more is accepted when nothing exact exists')
 assert.equal(planner.cheapestStay({success:true,data:[row(90,'2027-03-01','2027-03-08')]},'ZRH','LIS',3,'2026-12-09','1'),null)
 assert.throws(()=>planner.cheapestStay({success:false},'ZRH','LIS',3,'2026-12-09','1'))
})

const flight=(id,price,stops=0,extra={})=>({id,price,currency:'CHF',duration:'PT2H',stops,departure:{iataCode:'ZRH',at:'2099-03-12T10:00:00'},arrival:{iataCode:'LIS',at:'2099-03-12T12:00:00'},airline:'TAP',airlineCode:'TP',...extra})
const hotel=(id,price,score,extra={})=>({id,name:'Hotel '+id,address:'',rating:'',price,currency:'CHF',...(score===undefined?{}:{reviewScore:score}),...extra})

test('choices drop sandbox offers and hotels without price, cheapest first',()=>{
 const flights=compose.flightChoices([flight('b',200),flight('a',100),flight('t',1,0,{testData:true})])
 assert.deepEqual(flights.map(f=>f.id),['a','b'])
 const legs=compose.flightChoices([flight('mixed',90,0,{outboundLeg:{duration:'PT3H',stops:0,departure:{iataCode:'ZRH',at:'2099-03-12T10:00:00'},arrival:{iataCode:'LIS',at:'2099-03-12T12:00:00'}},returnLeg:{duration:'PT12H55M',stops:1,departure:{iataCode:'LIS',at:'2099-03-15T19:00:00'},arrival:{iataCode:'ZRH',at:'2099-03-16T08:55:00'}}})])
 assert.equal(legs[0].stops,1,'a stop on the way back counts');assert.equal(legs[0].returnDuration,'PT12H55M')
 assert.deepEqual(compose.hotelChoices([hotel('x',null),hotel('y',300,8),hotel('z',100,undefined,{testData:true})]).map(h=>h.id),['y'])
})

test('rule-based package: best quality within budget, else best value near the cheapest',()=>{
 const flights=compose.flightChoices([flight('cheap',100,2),flight('direct',180,0)])
 const hotels=compose.hotelChoices([hotel('basic',200,6),hotel('good',300,9),hotel('lux',2000,9.8)])
 assert.deepEqual(compose.pickPackage(flights,hotels,1,600),{flightId:'direct',hotelId:'good'})
 assert.deepEqual(compose.pickPackage(flights,hotels,1,320),{flightId:'cheap',hotelId:'basic'})
 // No pair within 100 CHF: best score among packages at most 30 % above the cheapest (300).
 assert.deepEqual(compose.pickPackage(flights,hotels,1,100),{flightId:'direct',hotelId:'basic'})
 assert.equal(compose.perPerson({price:100,currency:'CHF'},{price:300,currency:'EUR'},2),null)
 // Without hotel offers: fewest stops, then cheapest; the budget is per person.
 assert.equal(compose.pickFlight(flights,1,null),'direct')
 assert.equal(compose.pickFlight(flights,2,60),'cheap')
 assert.equal(compose.pickFlight(flights,2,40),'direct')
 assert.equal(compose.pickFlight([],1,null),null)
 assert.equal(compose.fitsBudget(300,'EUR',500),null,'no conversion: other currencies are not compared')
 assert.deepEqual(compose.pickTours([{code:'a',title:'A',price:1,currency:'CHF',rating:5,reviews:2},{code:'b',title:'B',price:1,currency:'CHF',rating:4.7,reviews:900},{code:'c',title:'C',price:1,currency:'CHF'}]),['b','a'])
})

test('AI composition is accepted only with offered IDs, no amounts or links and within budget when possible',()=>{
 const request={wish:'Sonne',budget:400,people:1,nights:3,flights:compose.flightChoices([flight('f1',100),flight('f2',300)]),hotels:compose.hotelChoices([hotel('h1',200,8),hotel('h2',500,9)]),tours:[{code:'T1',title:'Fado',price:40,currency:'CHF'}]}
 assert.deepEqual(compose.readComposition({flightId:'f1',hotelId:'h1',tourCodes:['T1','T1','XX'],why:'Passt gut.'},request),{flightId:'f1',hotelId:'h1',tourCodes:['T1'],why:'Passt gut.'})
 assert.equal(compose.readComposition({flightId:'f2',hotelId:'h2',tourCodes:[],why:'Luxus.'},request),null,'over budget while a fitting package exists')
 assert.equal(compose.readComposition({flightId:'zz',hotelId:'h1',why:'x'},request),null)
 assert.equal(compose.readComposition({flightId:'f1',hotelId:'h1',why:'Nur 300 CHF.'},request),null)
 assert.equal(compose.readComposition({flightId:'f1',hotelId:'h1',why:'Siehe www.x.ch'},request),null)
 const valid=compose.validateComposeRequest({...request,language:'de'})
 assert.equal(valid.ok,true)
 assert.equal(compose.validateComposeRequest({...request,flights:[]}).ok,false)
 assert.equal(compose.validateComposeRequest({...request,hotels:[{id:'h',name:'H',price:'1',currency:'CHF'}]}).ok,false)
 assert.equal(compose.validateComposeRequest({...request,budget:-1}).ok,false)
})

const server={'next/server':{NextResponse:{json:(body,options={})=>Response.json(body,options)}}}
const rate={allowRequest:()=>true,routeClient:()=>'t',RATE_LIMIT_MESSAGE:'limit'}
const city={airports:[...destinations,{code:'GVA',city:'Genf',country:'Schweiz'}].map(d=>({...d,airport:''})),resolveCity:text=>text==='Genf'?{kind:'found',code:'GVA'}:{kind:'none'},airportCode:r=>r.kind==='found'?r.code:null}
function client(answer,box){return class{constructor(){this.chat={completions:{create:async request=>{box.sent=request;return {choices:[{message:{content:JSON.stringify(answer)}}]}}}}}}}

test('trip-ideas route: AI picks destinations, free cached prices give dates, missing facts are flagged',async()=>{
 const env={...process.env},realFetch=global.fetch
 try{
  delete process.env.OPENAI_API_KEY
  const deps=openai=>({...server,openai,'@/lib/advisor':advisor,'@/lib/trip-planner':planner,'@/lib/itinerary':itinerary,'@/lib/city-lookup':city,'@/lib/affiliate':affiliate,'@/lib/provider-errors':failures,'@/lib/ai-language':aiLanguage,'@/lib/provider-cache':cache,'@/lib/rate-limit':rate,'@/lib/ai-models':models,'@/lib/trip-fallback':fallback})
  assert.equal((await load('app/api/trip-ideas/route.ts',deps(class{})).POST({json:async()=>({wish:'Sonne'})})).status,503,'no AI and no price source: clear 503')
  process.env.OPENAI_API_KEY='test';process.env.TRAVELPAYOUTS_MARKER='819144';process.env.TRAVELPAYOUTS_TOKEN='a'.repeat(32)
  const box={},urls=[]
  global.fetch=async url=>{urls.push(String(url));return Response.json({success:true,currency:'chf',data:String(url).includes('destination=LIS')?[{origin:'ZRH',destination:'LIS',price:180,departure_at:'2099-03-10T10:00:00+01:00',return_at:'2099-03-13T10:00:00+00:00',link:'/search/x'}]:[]})}
  const route=load('app/api/trip-ideas/route.ts',deps(client({intro:'Zwei Ziele.',budget:600,month:3,nights:3,people:null,origin:null,date:null,interests:['Essen'],suggestions:[{code:'LIS',reason:'Mild.'},{code:'MLA',reason:'Warm.'},{code:'ZRH',reason:'Heimat.'}]},box)))
  const res=await route.POST({json:async()=>({wish:'4 Tage Sonne im März unter 600',origin:'ZRH',language:'de'})})
  assert.equal(res.status,200)
  const body=await res.json()
  assert.deepEqual(body.ideas.map(i=>i.code),['LIS','MLA'],'origin is never a destination')
  assert.equal(body.origin,'ZRH');assert.equal(body.nights,3);assert.equal(body.people,1);assert.deepEqual(body.assumed,['people'])
  assert.equal(body.ideas[0].datesFrom,'prices');assert.equal(body.ideas[0].flight.price,180);assert.equal(body.ideas[0].date,'2099-03-10')
  assert.equal(body.ideas[1].datesFrom,'proposal');assert.equal(body.ideas[1].flight,null)
  assert.equal(planner.nightsBetween(body.ideas[1].date,body.ideas[1].returnDate),3)
  assert.ok(urls.every(u=>u.startsWith('https://api.travelpayouts.com/aviasales/v3/prices_for_dates?')),'only the free Aviasales cache is used')
  assert.ok(!JSON.stringify(box.sent.messages[1].content).includes(process.env.TRAVELPAYOUTS_TOKEN))
  assert.ok(planner.isTripIdeas(body))
  // A departure place in the wish wins over the form's airport, even when the AI leaves origin empty.
  const fromGeneva=await route.POST({json:async()=>({wish:'Eine Woche ans Meer im März, zu zweit ab Genf',origin:'ZRH',language:'de'})})
  const geneva=await fromGeneva.json()
  assert.equal(geneva.origin,'GVA');assert.deepEqual(geneva.assumed,[])
  assert.match(box.sent.messages[0].content,/auch wenn abflug_formular etwas anderes sagt/)
  class Failing{constructor(){this.chat={completions:{create:async()=>{throw {status:429,code:'insufficient_quota',message:'private billing detail'}}}}}}
  const denied=await load('app/api/trip-ideas/route.ts',deps(Failing)).POST({json:async()=>({wish:'Sonne'})})
  assert.equal(denied.status,503);assert.ok(!JSON.stringify(await denied.json()).includes('private'))
 } finally { global.fetch=realFetch; for(const k of ['OPENAI_API_KEY','TRAVELPAYOUTS_MARKER','TRAVELPAYOUTS_TOKEN']){ if(env[k]===undefined) delete process.env[k]; else process.env[k]=env[k] } }
})

test('trip-compose route returns only offered IDs and hides AI errors',async()=>{
 const previous=process.env.OPENAI_API_KEY
 try{
  process.env.OPENAI_API_KEY='test'
  const deps=openai=>({...server,openai,'@/lib/trip-compose':compose,'@/lib/provider-errors':failures,'@/lib/ai-language':aiLanguage,'@/lib/rate-limit':rate,'@/lib/ai-models':models,'@/lib/flight-offers':offers})
  const request={wish:'Sonne',budget:null,people:2,nights:3,flights:compose.flightChoices([flight('f1',100)]),hotels:compose.hotelChoices([hotel('h1',200,8)]),tours:[]}
  const box={}
  const ok=await load('app/api/trip-compose/route.ts',deps(client({flightId:'F1',hotelId:'H1',tourCodes:[],why:'Passt. F1 ist direkt, H1 gut bewertet.'},box))).POST({json:async()=>request})
  assert.equal(ok.status,200);assert.deepEqual(await ok.json(),{flightId:'f1',hotelId:'h1',tourCodes:[],why:'Passt. TAP ist direkt, Hotel h1 gut bewertet.'})
  assert.equal(JSON.parse(box.sent.messages[1].content).fluege[0].id,'F1','the model sees short references, never the long provider IDs')
  assert.equal(JSON.parse(box.sent.messages[1].content).hotels[0].id,'H1')
  const bad=await load('app/api/trip-compose/route.ts',deps(client({flightId:'f1',hotelId:'H1',why:'x'},{}))).POST({json:async()=>request})
  assert.equal(bad.status,502)
  assert.equal((await load('app/api/trip-compose/route.ts',deps(class{})).POST({json:async()=>({...request,flights:[]})})).status,400)
 } finally { if(previous===undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY=previous }
})

test('without AI the wish is read by rules in several languages',()=>{
 assert.deepEqual(fallback.readWishLocally('4 Tage Sonne im März, unter 600 CHF ab Zürich'),{budget:600,month:3,nights:3,people:null,originText:'Zürich'})
 assert.deepEqual(fallback.readWishLocally('Zu zweit eine Woche im Juli von Basel, max. 1’200 Franken'),{budget:1200,month:7,nights:7,people:2,originText:'Basel'})
 assert.deepEqual(fallback.readWishLocally('5 nights in May from Geneva for 3 people, EUR 800'),{budget:800,month:5,nights:5,people:3,originText:'Geneva'})
 assert.deepEqual(fallback.readWishLocally('Ab Zürich, 2 Personen, 4 Nächte im März ans Meer, Budget 900 CHF'),{budget:900,month:3,nights:4,people:2,originText:'Zürich'})
 assert.deepEqual(fallback.readWishLocally('Irgendwo warm'),{budget:null,month:null,nights:null,people:null,originText:null})
 assert.ok(fallback.originPricesUrl('ZRH','2027-03').includes('origin=ZRH&departure_at=2027-03&return_at=2027-03&one_way=false'))
 assert.ok(!fallback.originPricesUrl('ZRH','2027-03').includes('destination='))
 assert.ok(fallback.originPricesUrl('ZRH','2027-03','chf','2027-04').includes('departure_at=2027-03&return_at=2027-04&'))
})

test('without AI the cheapest real round trips per known destination are proposed, budget first',()=>{
 const row=(destination,price,dep,ret,extra={})=>({origin:'ZRH',destination,price,departure_at:`${dep}T10:00:00+01:00`,return_at:`${ret}T18:00:00+00:00`,link:'/search/x',...extra})
 const payload={success:true,currency:'chf',data:[row('LIS',180,'2027-03-10','2027-03-13'),row('LIS',120,'2027-03-11','2027-03-15'),row('MLA',90,'2027-03-12','2027-03-15'),row('MLA',40,'2027-03-01','2027-03-20'),row('XXX',10,'2027-03-02','2027-03-05'),row('ZRH',10,'2027-03-02','2027-03-05')]}
 const list=fallback.cheapestDestinations(payload,'ZRH',3,'2026-12-09','819144',destinations,100)
 assert.deepEqual(list.map(d=>d.code),['MLA','LIS'],'within budget first, unknown codes and the origin dropped')
 assert.equal(list[1].flight.price,180,'an exact stay wins over a cheaper one night longer');assert.match(list[0].flight.link,/marker=819144/)
 assert.throws(()=>fallback.cheapestDestinations({success:false},'ZRH',3,'2026-12-09','1',destinations,null))
})

test('trip-ideas falls back to the cheapest real trips when the AI has no credit',async()=>{
 const env={...process.env},realFetch=global.fetch
 try{
  process.env.OPENAI_API_KEY='test';process.env.TRAVELPAYOUTS_MARKER='819144';process.env.TRAVELPAYOUTS_TOKEN='b'.repeat(32)
  const urls=[]
  global.fetch=async url=>{urls.push(String(url));return Response.json({success:true,currency:'chf',data:[{origin:'ZRH',destination:'LIS',price:150,departure_at:'2099-03-10T10:00:00+01:00',return_at:'2099-03-13T10:00:00+00:00',link:'/search/y'}]})}
  class Failing{constructor(){this.chat={completions:{create:async()=>{throw {status:429,code:'insufficient_quota',message:'private billing detail'}}}}}}
  cache.clearProviderCache()
  const route=load('app/api/trip-ideas/route.ts',{...server,openai:Failing,'@/lib/advisor':advisor,'@/lib/trip-planner':planner,'@/lib/itinerary':itinerary,'@/lib/city-lookup':{...city,resolveCity:()=>({kind:'found',code:'ZRH',city:'Zürich'}),airportCode:r=>r.code??null},'@/lib/affiliate':affiliate,'@/lib/provider-errors':failures,'@/lib/ai-language':aiLanguage,'@/lib/provider-cache':cache,'@/lib/rate-limit':rate,'@/lib/ai-models':models,'@/lib/trip-fallback':fallback})
  const res=await route.POST({json:async()=>({wish:'4 Tage Sonne im März, unter 600 CHF ab Zürich',origin:null})})
  assert.equal(res.status,200)
  const body=await res.json()
  assert.equal(body.aiDown,true);assert.equal(body.origin,'ZRH');assert.equal(body.budget,600);assert.equal(body.nights,3)
  assert.deepEqual(body.ideas.map(i=>i.code),['LIS']);assert.equal(body.ideas[0].flight.price,150);assert.equal(body.ideas[0].reason,'')
  assert.ok(planner.isTripIdeas(body));assert.ok(!JSON.stringify(body).includes('private'))
  assert.ok(urls[0].includes('origin=ZRH')&&!urls[0].includes('destination='))
 } finally { global.fetch=realFetch; for(const k of ['OPENAI_API_KEY','TRAVELPAYOUTS_MARKER','TRAVELPAYOUTS_TOKEN']){ if(env[k]===undefined) delete process.env[k]; else process.env[k]=env[k] } }
})

test('part of the month: «Ende Februar» picks late departures and proposals',()=>{
 assert.equal(planner.monthPart('Eine Woche ans Meer Ende Februar'),'late')
 assert.equal(planner.monthPart('early May, 4 nights'),'early')
 assert.equal(planner.monthPart('Anfang März nach Lissabon'),'early')
 assert.equal(planner.monthPart('mi-mars à Rome'),'mid')
 assert.equal(planner.monthPart('a finales de abril'),'late')
 assert.equal(planner.monthPart('4 Tage Sonne im März'),null)
 assert.equal(planner.monthPart('Wochenende in Rom'),null)
 assert.equal(planner.proposedDate('2027-02','2026-12-18','late'),'2027-02-22')
 assert.equal(planner.proposedDate('2027-02','2026-12-18'),'2027-02-10')
 const row=(date,price)=>({origin:'ZRH',destination:'LIS',price,departure_at:`${date}T10:00:00+01:00`,return_at:`${planner.addDays(date,7)}T10:00:00+00:00`,link:'/search/x'})
 const payload={success:true,currency:'chf',data:[row('2027-02-12',90),row('2027-02-20',140)]}
 assert.equal(planner.cheapestStay(payload,'ZRH','LIS',7,'2026-12-18','m').date,'2027-02-12')
 assert.equal(planner.cheapestStay(payload,'ZRH','LIS',7,'2026-12-18','m','late').date,'2027-02-20')
 assert.equal(planner.cheapestStay(payload,'ZRH','LIS',7,'2026-12-18','m','early'),null)
})
test('part of the month: weekend words are not «end of month»',()=>{
 assert.equal(planner.monthPart('fine settimana a Roma'),null)
 assert.equal(planner.monthPart('un fin de semaine à Paris'),null)
 assert.equal(planner.monthPart('fine aprile al mare'),'late')
 assert.equal(planner.monthPart('Nächstes Wochenende nach Rom'),null)
})
test('budget for several travellers counts for all of them unless it says per person',()=>{
 assert.equal(fallback.budgetPerPerson('zu zweit ab Genf, höchstens 1400 CHF',2),700)
 assert.equal(fallback.budgetPerPerson('zu zweit, 800 CHF pro Person',2),800)
 assert.equal(fallback.budgetPerPerson('two of us, EUR 600 each',2),600)
 assert.equal(fallback.budgetPerPerson('unter 600 CHF ab Zürich',1),600)
 assert.equal(fallback.budgetPerPerson('Sonne im März',2),null)
})
