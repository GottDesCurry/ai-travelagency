const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts')
const split=load('src/lib/split-tickets.ts')
const watch=load('src/lib/price-watch.ts',{'./flight-offers':offers,'./trip-search':trip})
const advisor=load('src/lib/advisor.ts',{'./flight-offers':offers})
const failures=load('src/lib/provider-errors.ts')
const i18n=load('src/lib/i18n.ts',{'./brand':load('src/lib/brand.ts'),'./i18n-site':load('src/lib/i18n-site.ts'),'./i18n-trip':load('src/lib/i18n-trip.ts'),'./i18n-tools':load('src/lib/i18n-tools.ts'),'./i18n-planner':load('src/lib/i18n-planner.ts'),'./locales/fr':load('src/lib/locales/fr.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}),'./locales/it':load('src/lib/locales/it.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}),'./locales/sq':load('src/lib/locales/sq.ts'),'./locales/ta':load('src/lib/locales/ta.ts'),'./locales/es':load('src/lib/locales/es.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')})}),aiLanguage=load('src/lib/ai-language.ts',{'./i18n':i18n})

const leg=(from,to,dep,arr)=>({duration:'PT2H',stops:0,departure:{iataCode:from,at:dep},arrival:{iataCode:to,at:arr},airline:'LX',airlineCode:'LX',segments:[{departure:{iataCode:from,at:dep},arrival:{iataCode:to,at:arr},airlineCode:'LX'}]})
const flight=(id,price,from,to,dep,arr,extra={})=>({id,price,currency:'CHF',duration:'PT2H',stops:0,departure:{iataCode:from,at:dep},arrival:{iataCode:to,at:arr},airline:'LX',airlineCode:'LX',outboundLeg:leg(from,to,dep,arr),...extra})

test('two one-way tickets are compared with the cheapest round trip, only from real offers',()=>{
 const out=[flight('o1',90,'ZRH','BER','2099-01-01T10:00:00','2099-01-01T12:00:00'),flight('o2',70,'ZRH','BER','2099-01-01T06:00:00','2099-01-01T08:00:00'),flight('rt-in-list',10,'ZRH','BER','2099-01-01T06:00:00','2099-01-01T08:00:00',{returnLeg:leg('BER','ZRH','2099-01-05T10:00:00','2099-01-05T12:00:00')})]
 const back=[flight('b1',60,'BER','ZRH','2099-01-05T18:00:00','2099-01-05T20:00:00'),flight('b2',20,'BER','ZRH','2099-01-01T07:00:00','2099-01-01T09:00:00'),flight('b3',5,'BER','ZRH','2099-01-05T18:00:00','2099-01-05T20:00:00',{currency:'EUR'})]
 const best=split.bestSplit(out,back)
 assert.equal(best.outbound.id,'o2');assert.equal(best.inbound.id,'b1',"return before the outbound arrives and other currencies are skipped");assert.equal(best.total,130)
 const roundTrips=[flight('rt',180,'ZRH','BER','2099-01-01T10:00:00','2099-01-01T12:00:00',{returnLeg:leg('BER','ZRH','2099-01-05T10:00:00','2099-01-05T12:00:00')})]
 assert.equal(split.compareSplit(best,roundTrips).saving,50)
 assert.equal(split.compareSplit(best,[]).saving,null)
 assert.equal(split.bestSplit([],back),null);assert.equal(split.bestSplit(out,[]),null)
})

test('price watch: local list, price trend and strict decoding',()=>{
 const search={origin:'ZRH',destination:'BER',date:'2099-01-01',returnDate:'2099-01-05',people:2,currency:'CHF'}
 assert.equal(watch.watchId(search),'ZRH-BER-2099-01-01-2099-01-05-2')
 assert.equal(watch.watchId({...search,returnDate:''}),'ZRH-BER-2099-01-01-2')
 let list=watch.addWatch([],search,200,'2026-12-08T10:00:00.000Z')
 list=watch.recordPrice(list,'ZRH-BER-2099-01-01-2099-01-05-2',170,'CHF','2026-12-09T10:00:00.000Z')
 assert.equal(watch.priceChange(list[0]),-30);assert.equal(list[0].firstPrice,200)
 assert.deepEqual(watch.recordPrice(list,list[0].id,1,'EUR','2026-12-10T00:00:00.000Z'),list,'other currency is not compared')
 assert.equal(watch.addWatch(list,search,180,'2026-12-10T00:00:00.000Z').length,1,'same route restarts')
 const decoded=watch.decodeWatches(watch.encodeWatches(list))
 assert.deepEqual(decoded,list)
 assert.deepEqual(watch.decodeWatches(JSON.stringify({version:1,watches:[{...list[0],origin:'Zürich'},{...list[0],firstPrice:-1}]})),[])
 assert.deepEqual(watch.decodeWatches('{bad'),[]);assert.deepEqual(watch.decodeWatches('x'.repeat(20001)),[])
 let many=[];for(let i=1;i<=12;i++)many=watch.addWatch(many,{...search,date:`2099-02-${String(i).padStart(2,'0')}`,returnDate:''},100,'2026-12-08T10:00:00.000Z')
 assert.equal(many.length,watch.MAX_WATCHES)
})

const destinations=[{code:'LIS',city:'Lissabon',country:'Portugal'},{code:'MLA',city:'Malta',country:'Malta'},{code:'ZRH',city:'Zürich',country:'Switzerland'}]
test('advisor accepts only known destinations without prices or links',()=>{
 assert.equal(advisor.validateAdvisorRequest({wish:'x'}).ok,false)
 assert.deepEqual(advisor.validateAdvisorRequest({wish:' warm im März ',origin:'ZRH'}),{ok:true,request:{wish:'warm im März',origin:'ZRH'}})
 assert.equal(advisor.validateAdvisorRequest({wish:'warm',origin:'zurich'}).request.origin,null)
 const advice=advisor.readAdvice({intro:'Drei warme Ziele.',budget:500,month:3,suggestions:[
  {code:'lis',reason:'Mild und sonnig im März.'},{code:'XXX',reason:'Unbekannt'},{code:'ZRH',reason:'Abflugort'},
  {code:'MLA',reason:'Flüge ab CHF 99!'},{code:'LIS',reason:'Doppelt'},
 ]},destinations,'ZRH')
 assert.deepEqual(advice,{intro:'Drei warme Ziele.',budget:500,month:3,suggestions:[{code:'LIS',city:'Lissabon',country:'Portugal',reason:'Mild und sonnig im März.'}]})
 assert.ok(advisor.isAdvice(advice))
 assert.equal(advisor.readAdvice({intro:'Siehe www.example.com',suggestions:[{code:'LIS',reason:'ok'}]},destinations,null),null)
 assert.equal(advisor.readAdvice({intro:'Ok',suggestions:[{code:'XXX',reason:'ok'}]},destinations,null),null)
 assert.equal(advisor.readAdvice({intro:'Ok',budget:-5,month:13,suggestions:[{code:'LIS',reason:'ok'}]},destinations,null).budget,null)
 assert.equal(advisor.isAdvice({...advice,suggestions:[{...advice.suggestions[0],reason:'nur 50 EUR'}]}),false)
})

const server={'next/server':{NextResponse:{json:(body,options={})=>Response.json(body,options)}}}
const rate={allowRequest:()=>true,routeClient:()=>'t',RATE_LIMIT_MESSAGE:'limit'}
const city={airports:[...destinations.map(d=>({...d,airport:''}))]}
test('advisor route sends the destination list, filters the answer and hides AI errors',async()=>{
 const previous=process.env.OPENAI_API_KEY
 try {
  delete process.env.OPENAI_API_KEY
  const plain=load('app/api/advisor/route.ts',{...server,'@/lib/ai-models':{AI_MODELS:{extract:'large',city:'small',rank:'small',write:'large'},AI_REASONING:{extract:'none',city:'none',rank:'low',write:'none'},REASONING_HEADROOM:2000},'@/lib/provider-cache':load('src/lib/provider-cache.ts'),'@/lib/advisor':advisor,'@/lib/city-lookup':city,'@/lib/provider-errors':failures,'@/lib/ai-language':aiLanguage,'@/lib/rate-limit':rate,openai:class{}})
  assert.equal((await plain.POST({json:async()=>({wish:'warm'})})).status,503)
  process.env.OPENAI_API_KEY='test'
  let sent
  class Client{constructor(){this.chat={completions:{create:async request=>{sent=request;return {choices:[{message:{content:JSON.stringify({intro:'Sonne.',budget:null,month:3,suggestions:[{code:'MLA',reason:'Warm und nah.'},{code:'ZRH',reason:'x'}]})}}]}}}}}}
  const route=load('app/api/advisor/route.ts',{...server,'@/lib/ai-models':{AI_MODELS:{extract:'large',city:'small',rank:'small',write:'large'},AI_REASONING:{extract:'none',city:'none',rank:'low',write:'none'},REASONING_HEADROOM:2000},'@/lib/provider-cache':load('src/lib/provider-cache.ts'),'@/lib/advisor':advisor,'@/lib/city-lookup':city,'@/lib/provider-errors':failures,'@/lib/ai-language':aiLanguage,'@/lib/rate-limit':rate,openai:Client})
  const ok=await route.POST({json:async()=>({wish:'Im März warm',origin:'ZRH'})})
  assert.equal(ok.status,200)
  assert.deepEqual((await ok.json()).suggestions.map(s=>s.code),['MLA'])
  const payload=JSON.parse(sent.messages[1].content)
  sent=null;assert.equal((await route.POST({json:async()=>({wish:'im  märz WARM',origin:'ZRH'})})).status,200);assert.equal(sent,null,'the same wish is answered from the cache without a new AI call')
  assert.equal(payload.wunsch,'Im März warm');assert.ok(!payload.ziele.some(z=>z.code==='ZRH'),'origin is not offered as destination')
  assert.equal((await route.POST({json:async()=>({wish:'a'})})).status,400)
  class Failing{constructor(){this.chat={completions:{create:async()=>{throw {status:429,code:'insufficient_quota',message:'private billing detail'}}}}}}
  const failing=load('app/api/advisor/route.ts',{...server,'@/lib/ai-models':{AI_MODELS:{extract:'large',city:'small',rank:'small',write:'large'},AI_REASONING:{extract:'none',city:'none',rank:'low',write:'none'},REASONING_HEADROOM:2000},'@/lib/provider-cache':load('src/lib/provider-cache.ts'),'@/lib/advisor':advisor,'@/lib/city-lookup':city,'@/lib/provider-errors':failures,'@/lib/ai-language':aiLanguage,'@/lib/rate-limit':rate,openai:Failing})
  const denied=await failing.POST({json:async()=>({wish:'warm'})})
  assert.equal(denied.status,503);assert.ok(!JSON.stringify(await denied.json()).includes('private'))
 } finally {if(previous===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=previous}
})
