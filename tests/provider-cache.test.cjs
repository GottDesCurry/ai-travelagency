const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const isList=v=>Array.isArray(v)
test('cache keys ignore property order and entries expire after 15 minutes',()=>{
 const c=load('src/lib/provider-cache.ts')
 assert.equal(c.cacheKey('f',{a:1,b:'x'}),c.cacheKey('f',{b:'x',a:1}));assert.notEqual(c.cacheKey('f',{a:1}),c.cacheKey('h',{a:1}))
 c.writeCache('k',[1],0);assert.deepEqual(c.readCache('k',isList,15*60*1000-1),[1]);assert.equal(c.readCache('k',isList,15*60*1000),undefined)
 c.writeCache('bad',{not:'a list'},0);assert.equal(c.readCache('bad',isList,1),undefined)
})
test('cache keeps at most 200 searches and drops the oldest first',()=>{
 const c=load('src/lib/provider-cache.ts')
 for(let i=0;i<201;i++)c.writeCache('k'+i,[i],0)
 assert.equal(c.readCache('k0',isList,1),undefined);assert.deepEqual(c.readCache('k200',isList,1),[200]);assert.deepEqual(c.readCache('k1',isList,1),[1])
})
test('a repeated identical flight search is served from the cache without a provider request',async()=>{
 const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),failures=load('src/lib/provider-errors.ts'),links=load('src/lib/booking-deeplinks.ts')
 const raw={token:'tok_1',priceBreakdown:{total:{currencyCode:'CHF',units:100,nanos:0}},segments:[{departureAirport:{code:'ZRH'},arrivalAirport:{code:'BER'},departureTime:'2099-01-01T10:00:00',arrivalTime:'2099-01-01T12:00:00',totalTime:7200,legs:[{departureAirport:{code:'ZRH'},arrivalAirport:{code:'BER'},departureTime:'2099-01-01T10:00:00',arrivalTime:'2099-01-01T12:00:00',totalTime:7200,carriersData:[{name:'Swiss',code:'LX'}],flightInfo:{flightNumber:1}}]}]}
 let calls=0
 const search=load('src/lib/flight-search.ts',{'./serpapi-budget':{serpApiAllowed:async()=>true,noteSerpApiSearches:()=>{}},'./booking-deeplinks':links,'./trip-search':trip,'./flight-offers':offers,'./provider-errors':failures,'./provider-cache':load('src/lib/provider-cache.ts'),'./affiliate':{travelpayoutsConfig:()=>null},'./travelpayouts':{},'./serpapi':{serpApiKey:()=>null},'./sandbox-providers':{duffelTestToken:()=>null},'./duffel':{},axios:{get:async()=>{calls++;return {data:{status:true,data:{flightOffers:[raw]}}}}}}).searchFlights
 const old=process.env.RAPIDAPI_KEY;process.env.RAPIDAPI_KEY='test'
 try{
  const first=await search({origin:'ZRH',destination:'BER',date:'2099-01-01',adults:'1'}),second=await search({origin:'ZRH',destination:'BER',date:'2099-01-01',adults:'1'})
  assert.equal(calls,1);assert.equal(first.cached,undefined);assert.equal(second.cached,true);assert.deepEqual(second.body,first.body);assert.equal(first.body.length,1)
  await search({origin:'ZRH',destination:'BER',date:'2099-01-01',adults:'2'});assert.equal(calls,2)
 }finally{if(old===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=old}
})
