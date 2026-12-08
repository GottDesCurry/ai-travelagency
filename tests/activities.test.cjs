const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||(name.endsWith('/rate-limit')?require('./helpers/rate-limit.cjs'):require(name));m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts'),acts=load('src/lib/activities.ts',{'./flight-offers':offers}),failures=load('src/lib/provider-errors.ts')
const product=(i,extra={})=>({id:`PR${i}`,name:` Museumsinsel   Tour ${i} `,slug:`museumsinsel-tour-${i}`,shortDescription:'Entdecke die Museen.',representativePrice:{chargeAmount:39.5,currency:'CHF'},primaryPhoto:{small:'https://q-xx.bstatic.com/xdata/images/xphoto/300x240/1.jpg'},reviewsStats:{combinedNumericStats:{average:4.62,total:812}},ufiDetails:{bCityName:'Berlin',url:{country:'de'}},...extra})
test('activities keep provider name, price, photo, rating and a Booking.com link built from slug and country',()=>{
 const [a]=acts.normalizeActivities({status:true,data:{products:[product(1)]}})
 assert.equal(a.id,'PR1');assert.equal(a.name,'Museumsinsel Tour 1');assert.equal(a.price,39.5);assert.equal(a.currency,'CHF');assert.equal(a.rating,4.6);assert.equal(a.reviewCount,812)
 assert.equal(a.bookingLink,'https://www.booking.com/attractions/de/museumsinsel-tour-1.html');assert.ok(acts.isActivityOffer(a))
})
test('missing or unsafe provider fields are left out instead of invented',()=>{
 const [a]=acts.normalizeActivities({data:{products:[product(2,{representativePrice:null,primaryPhoto:{small:'javascript:x'},reviewsStats:{},slug:'../evil',ufiDetails:{url:{country:'DE1'}}})]}})
 assert.equal(a.price,null);assert.equal(a.photo,undefined);assert.equal(a.rating,undefined);assert.equal(a.bookingLink,undefined)
 assert.equal(acts.normalizeActivities({data:{products:Array.from({length:30},(_,i)=>product(i))}}).length,12)
 assert.deepEqual(acts.normalizeActivities({data:{products:[]}}),[])
 assert.throws(()=>acts.normalizeActivities({error:'x'}));assert.throws(()=>acts.normalizeActivities({data:{products:[{}]}}))
 assert.equal(acts.activityDestinationId({data:{destinations:[{id:'eyJ1ZmkiOi0xNzQ2NDQzfQ=='}]}}),'eyJ1ZmkiOi0xNzQ2NDQzfQ==')
 assert.equal(acts.activityDestinationId({data:{destinations:[]}}),null);assert.throws(()=>acts.activityDestinationId({}))
})
const server={'next/server':{NextResponse:{json:(body,options={})=>Response.json(body,options)}}}
async function withKey(key,fn){const old=process.env.RAPIDAPI_KEY;if(key===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=key;try{return await fn()}finally{if(old===undefined)delete process.env.RAPIDAPI_KEY;else process.env.RAPIDAPI_KEY=old}}
test('activity route validates input, needs a key, makes two provider calls and hides upstream details',async()=>{
 const calls=[]
 const axios={get:async(url,o)=>{calls.push({url,o});return {data:calls.length===1?{data:{destinations:[{id:'dest-1'}]}}:{data:{products:[product(1)]}}}}}
 const route=load('app/api/activities/route.ts',{...server,axios,'@/lib/activities':acts,'@/lib/provider-errors':failures,'@/lib/provider-cache':load('src/lib/provider-cache.ts'),'@/lib/rate-limit':require('./helpers/rate-limit.cjs')})
 assert.equal((await route.GET({url:'https://x/api/activities?city=',headers:new Headers()})).status,400)
 await withKey(undefined,async()=>assert.equal((await route.GET({url:'https://x/api/activities?city=Berlin',headers:new Headers()})).status,503))
 await withKey('k',async()=>{
  const res=await route.GET({url:'https://x/api/activities?city=Berlin',headers:new Headers()});const body=await res.json()
  assert.equal(res.status,200);assert.equal(body.results.length,1);assert.equal(calls.length,2)
  assert.equal(calls[0].url,'https://booking-com15.p.rapidapi.com/api/v1/attraction/searchLocation');assert.equal(calls[0].o.params.query,'Berlin')
  const again=await route.GET({url:'https://x/api/activities?city=berlin',headers:new Headers()});assert.equal(again.status,200);assert.equal(calls.length,2,'repeated city comes from the cache');assert.match(again.headers.get('cache-control'),/s-maxage=900/)
  assert.equal(calls[1].url,'https://booking-com15.p.rapidapi.com/api/v1/attraction/searchAttractions');assert.equal(calls[1].o.params.id,'dest-1');assert.equal(calls[1].o.params.currency_code,'CHF')
  const failing=load('app/api/activities/route.ts',{...server,axios:{get:async()=>{throw {response:{status:403,data:{secret:'private'}}}}},'@/lib/activities':acts,'@/lib/provider-errors':failures,'@/lib/provider-cache':load('src/lib/provider-cache.ts'),'@/lib/rate-limit':require('./helpers/rate-limit.cjs')})
  const bad=await failing.GET({url:'https://x/api/activities?city=Berlin',headers:new Headers()});assert.equal(bad.status,503);assert.ok(!(await bad.text()).includes('private'))
 })
})
