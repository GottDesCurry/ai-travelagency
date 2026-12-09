const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts')
const aff=load('src/lib/affiliate.ts')
const seo=load('src/lib/seo-routes.ts',{'./flight-offers':offers,'./affiliate':aff})
const site=load('src/lib/site.ts')
const cities=require('../src/data/iata-codes.json')

test('route catalogue: unique URL-safe slugs, known airport codes, no self-routes',()=>{
 const slugs=new Set()
 for(const route of seo.SEO_ROUTES){
  assert.match(route.slug,/^[a-z]+(?:-[a-z]+)+$/)
  assert.ok(!slugs.has(route.slug),route.slug);slugs.add(route.slug)
  assert.notEqual(route.origin.code,route.destination.code)
  for(const code of [route.origin.code,route.destination.code])assert.ok(cities.some(entry=>entry.code===code),code)
  assert.equal(seo.routeBySlug(route.slug),route)
 }
 assert.ok(seo.SEO_ROUTES.length>=30)
 assert.equal(seo.routeBySlug('zuerich-atlantis'),null)
 const route=seo.routeBySlug('zuerich-berlin')
 assert.equal(seo.searchHref(route),'/?von=ZRH&nach=BER#reise-suche')
 const related=seo.relatedRoutes(route)
 assert.ok(related.length>0&&!related.includes(route))
 assert.equal(related[0].destination.code,'BER')
})

test('month helpers and Aviasales month URL',()=>{
 assert.deepEqual(seo.nextMonths('2026-11-20',3),['2026-11','2026-12','2027-01'])
 const url=new URL(seo.monthPricesUrl('ZRH','BER','2027-01'))
 assert.equal(url.pathname,'/aviasales/v3/prices_for_dates')
 assert.equal(url.searchParams.get('departure_at'),'2027-01')
 assert.equal(url.searchParams.get('one_way'),'true')
 assert.equal(url.searchParams.get('token'),null,'token goes in the header, never in the URL')
 assert.throws(()=>seo.monthPricesUrl('ZRH','BER','2027-1'))
})

test('only real, future prices for the route; cheapest per day; links carry the marker',()=>{
 const row=(extra)=>({origin:'ZRH',destination:'BER',price:80,transfers:0,airline:'LX',departure_at:'2027-01-10T07:00:00+01:00',link:'/search/ZRH1001BER1',...extra})
 const payload={success:true,currency:'chf',data:[
  row({}),row({price:60,link:'/search/ZRH1001BER1?x=1'}),row({departure_at:'2027-01-12T09:00:00+01:00',price:95,transfers:1,airline:'4U'}),
  row({departure_at:'2026-12-01T09:00:00+01:00'}),row({destination:'MUC'}),row({price:0}),row({price:'50'}),row({link:'https://evil.example/x'}),row({link:'//evil.example/x'}),row({transfers:-1}),row({departure_at:'bald'}),
 ]}
 const prices=seo.normalizeMonthPrices(payload,'ZRH','BER','819144','2026-12-09')
 assert.equal(prices.length,2)
 assert.deepEqual(prices.map(p=>[p.date,p.price,p.currency]),[['2027-01-10',60,'CHF'],['2027-01-12',95,'CHF']])
 assert.equal(new URL(prices[0].link).searchParams.get('marker'),'819144')
 assert.ok(prices.every(seo.isRoutePrice))
 assert.equal(seo.isRoutePrice({...prices[0],link:'https://evil.example/'}),false)
 assert.throws(()=>seo.normalizeMonthPrices({success:false},'ZRH','BER','1','2026-12-09'))
 const more=[...prices,{...prices[0],date:'2027-02-03',price:120}]
 assert.deepEqual(seo.cheapestPerMonth(more).map(m=>[m.month,m.cheapest.price]),[['2027-01',60],['2027-02',120]])
 assert.deepEqual(seo.cheapestDays(more,2).map(p=>p.price),[60,95])
})

test('site URL comes from Vercel production domain, with a safe fallback',()=>{
 assert.equal(site.siteUrl({}),'https://ai-travelagency.vercel.app')
 assert.equal(site.siteUrl({VERCEL_PROJECT_PRODUCTION_URL:'book-repeat.ch'}),'https://book-repeat.ch')
 assert.equal(site.siteUrl({VERCEL_PROJECT_PRODUCTION_URL:'evil.example/path?x'}),'https://ai-travelagency.vercel.app')
})
