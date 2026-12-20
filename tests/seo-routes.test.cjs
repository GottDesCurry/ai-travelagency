const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const offers=load('src/lib/flight-offers.ts')
const aff=load('src/lib/affiliate.ts')
const seo=load('src/lib/seo-routes.ts',{'./aviasales-itinerary':aviasalesItinerary,'./flight-offers':offers,'./affiliate':aff})
const cat=load('src/lib/seo-catalog.ts')
const texts=load('src/lib/seo-texts.ts')
const site=load('src/lib/site.ts')
const cities=require('../src/data/iata-codes.json')

test('route catalogue: unique slugs in every language, known airport codes, old German URLs kept',()=>{
 assert.ok(cat.SEO_ROUTES.length>=80)
 for(const lang of cat.SEO_LANGS){
  const slugs=new Set()
  for(const route of cat.SEO_ROUTES){
   const slug=cat.routeSlug(route,lang)
   assert.match(slug,/^[a-z0-9]+(?:-[a-z0-9]+)+$/,slug)
   assert.ok(!slugs.has(slug),lang+' '+slug);slugs.add(slug)
   assert.equal(cat.routeBySlug(slug,lang),route)
  }
 }
 const keys=new Set()
 for(const route of cat.SEO_ROUTES){
  assert.notEqual(route.origin.code,route.destination.code)
  assert.ok(!keys.has(route.key),route.key);keys.add(route.key)
  for(const code of [route.origin.code,route.destination.code])assert.ok(cities.some(entry=>entry.code===code),code)
  for(const lang of cat.SEO_LANGS){assert.ok(cat.cityName(route.destination,lang));assert.ok(cat.countryName(route.destination,lang))}
 }
 // URLs from the first release (already submitted to Google) must keep working.
 for(const slug of ['zuerich-berlin','zuerich-mallorca','zuerich-malaga','zuerich-new-york','zuerich-kopenhagen','genf-lissabon','basel-london'])assert.ok(cat.routeBySlug(slug,'de'),slug)
 assert.equal(cat.routeBySlug('zuerich-atlantis'),null)
 // Milan (all airports, for Ticino) as fourth origin, in every language.
 const milan=cat.routeBySlug('mailand-london','de')
 assert.equal(milan.origin.code,'MIL')
 assert.equal(cat.routePath(milan,'it'),'/it/voli/milano-londra')
 assert.equal(cat.routePath(milan,'fr'),'/fr/vols/milan-londres')
 assert.equal(cat.searchHref(milan),'/?von=MIL&nach=LON#reise-suche')
 assert.deepEqual(cat.SEO_ORIGINS.map(place=>place.code),['ZRH','GVA','BSL','MIL'])
 const route=cat.routeBySlug('zuerich-barcelona','de')
 assert.equal(cat.routePath(route,'fr'),'/fr/vols/zurich-barcelone')
 assert.equal(cat.routePath(route,'it'),'/it/voli/zurigo-barcellona')
 assert.equal(cat.routePath(route,'en'),'/en/flights/zurich-barcelona')
 assert.equal(cat.searchHref(route),'/?von=ZRH&nach=BCN#reise-suche')
 const related=cat.relatedRoutes(route)
 assert.ok(related.length>0&&!related.includes(route))
 assert.equal(related[0].destination.code,'BCN')
})

test('language switch on route pages goes to the same route; other paths are left alone',()=>{
 assert.equal(cat.seoPageLang('/fr/vols/geneve-londres'),'fr')
 assert.equal(cat.seoPageLang('/fluege'),'de')
 assert.equal(cat.seoPageLang('/fluegex'),null)
 assert.equal(cat.seoPageLang('/hilfe'),null)
 assert.equal(cat.seoPathFor('/fluege/genf-london','fr'),'/fr/vols/geneve-londres')
 assert.equal(cat.seoPathFor('/fr/vols/geneve-londres','it'),'/it/voli/ginevra-londra')
 assert.equal(cat.seoPathFor('/it/voli/ginevra-londra','es'),'/en/flights/geneva-london','Spanish and Dutch get English')
 assert.equal(cat.seoPathFor('/en/flights','de'),'/fluege')
 assert.equal(cat.seoPathFor('/meine-reise','fr'),null)
 assert.equal(cat.seoHubFor('nl'),'/en/flights')
 assert.equal(cat.slugify('Zürich'),'zuerich');assert.equal(cat.slugify('Genève'),'geneve');assert.equal(cat.slugify('New York'),'new-york')
})

test('route texts: every language has every text and never a number of its own',()=>{
 const keys=Object.keys(texts.ROUTE_TEXTS.de).sort()
 for(const lang of cat.SEO_LANGS){
  const text=texts.ROUTE_TEXTS[lang]
  assert.deepEqual(Object.keys(text).sort(),keys,lang)
  assert.ok(!/\d{2,}/.test(text.title('A','B')+text.intro('A','AAA','B','C','BBB',true,'site')+text.noPrices),lang)
  assert.equal(text.tips('B').length,4)
 }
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

const destTexts=load('src/lib/seo-destination-texts.ts')

test('destination pages: every route destination once, unique slugs per language, language switch',()=>{
 const codes=new Set(cat.SEO_ROUTES.map(route=>route.destination.code))
 assert.equal(cat.SEO_DESTINATIONS.length,codes.size)
 for(const lang of cat.SEO_LANGS){
  const slugs=new Set()
  for(const place of cat.SEO_DESTINATIONS){
   const slug=cat.destinationSlug(place,lang)
   assert.match(slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/,slug)
   assert.ok(!slugs.has(slug),lang+' '+slug);slugs.add(slug)
   assert.equal(cat.destinationBySlug(slug,lang),place)
   assert.ok(cat.routesTo(place).length>0)
   assert.ok(!cat.relatedDestinations(place).includes(place))
  }
 }
 const bcn=cat.destinationBySlug('barcelona','de')
 assert.deepEqual(cat.routesTo(bcn).map(route=>route.origin.code),['ZRH','GVA','BSL','MIL'])
 assert.equal(cat.destinationPath(bcn,'fr'),'/fr/voyages/barcelone')
 assert.equal(cat.destinationPath(bcn,'it'),'/it/viaggi/barcellona')
 assert.equal(cat.destinationPath(bcn,'en'),'/en/travel/barcelona')
 assert.equal(cat.destinationSearchHref(bcn),'/?nach=BCN#reise-suche')
 assert.equal(cat.destinationBySlug('atlantis','de'),null)
 assert.equal(cat.relatedDestinations(cat.destinationBySlug('madrid','de'))[0].country,'ES','same country first')
 assert.equal(cat.seoPageLang('/reisen/barcelona'),'de')
 assert.equal(cat.seoPageLang('/reiseziele'),null,'the budget explorer keeps the visitor language')
 assert.equal(cat.seoPageLang('/en/travel'),'en')
 assert.equal(cat.seoPathFor('/reisen/lissabon','fr'),'/fr/voyages/lisbonne')
 assert.equal(cat.seoPathFor('/it/viaggi/londra','nl'),'/en/travel/london')
 assert.equal(cat.seoPathFor('/fr/voyages','de'),'/reisen')
 assert.equal(cat.seoPathFor('/reisen/atlantis','it'),'/it/viaggi')
 assert.equal(cat.destinationHubFor('es'),'/en/travel')
 // Route URLs are unchanged by the destination pages.
 assert.equal(cat.seoPathFor('/fluege/genf-london','fr'),'/fr/vols/geneve-londres')
})

test('destination texts: every language has every text and never a number of its own',()=>{
 const keys=Object.keys(destTexts.DESTINATION_TEXTS.de).sort()
 for(const lang of cat.SEO_LANGS){
  const text=destTexts.DESTINATION_TEXTS[lang]
  assert.deepEqual(Object.keys(text).sort(),keys,lang)
  const sample=text.title('B')+text.intro('B','C','BBB','A',true,'site')+text.metaDescription('B','C','A',null)+text.metaTitle('B',null)+text.noPrices+text.hotelsBody('B')+text.tips('B').flat().join(' ')
  assert.ok(!/\d{2,}/.test(sample),lang)
  assert.ok(!sample.includes('undefined'),lang)
  assert.equal(text.tips('B').length,4)
 }
})

test('weekend ideas: only Friday and Saturday departures, cheapest first',()=>{
 const price=(date,value)=>({date,price:value,currency:'CHF',airline:'LX',transfers:0,link:'https://www.aviasales.com/search/x'})
 // 2027-01-15 Fri, 2027-01-16 Sat, 2027-01-17 Sun, 2027-01-22 Fri
 const list=[price('2027-01-15',90),price('2027-01-16',70),price('2027-01-17',20),price('2027-01-22',80)]
 assert.deepEqual(seo.weekendDepartures(list,2).map(p=>p.date),['2027-01-16','2027-01-22'])
 assert.deepEqual(seo.weekendDepartures([price('2027-01-17',10)]),[])
 // Weekend ideas come back on the Sunday after the Friday or Saturday departure.
 assert.equal(seo.weekendReturn('2027-01-15'),'2027-01-17')
 assert.equal(seo.weekendReturn('2027-01-16'),'2027-01-17')
 assert.equal(seo.weekendReturn('2027-01-29'),'2027-01-31')
 assert.equal(seo.weekendReturn('2027-02-27'),'2027-02-28')
})

test('destination pages: a short factual text for every destination in every language, without prices',()=>{
 const facts=load('src/lib/seo-city-facts.ts')
 const codes=cat.SEO_DESTINATIONS.map(place=>place.code)
 assert.equal(codes.length,50)
 assert.deepEqual([...facts.CITY_TEXT_CODES].sort(),[...codes].sort())
 for(const place of cat.SEO_DESTINATIONS)for(const lang of cat.SEO_LANGS){
  const text=facts.cityText(place.code,lang,cat.cityName(place,lang))
  assert.ok(text,`${place.code} ${lang}`)
  assert.ok(text.body.length>=120&&text.body.length<=520,`${place.code} ${lang} length ${text.body.length}`)
  // No prices or amounts: only general facts.
  assert.doesNotMatch(text.body,/CHF|€|\$|£|\bEUR\b|\bUSD\b|\d+[.,]\d{2}\b|günstig|cheap|bon marché|economic/i,`${place.code} ${lang}`)
  assert.match(text.currency,/^(Währung|Monnaie|Valuta|Currency) ?: .+\.$/)
 }
 assert.equal(facts.cityText('XXX','de','X'),null)
 assert.equal(facts.cityText('BCN','fr','Barcelone').title,'Barcelone en bref')
})
test('destination texts do not repeat the country for city-states',()=>{
 for(const lang of cat.SEO_LANGS){
  const text=destTexts.DESTINATION_TEXTS[lang]
  const meta=text.metaDescription('Singapur','Singapur','Zürich',null)
  assert.ok(!meta.includes('Singapur (Singapur)'),lang)
  assert.ok(!text.intro('Singapur','Singapur','SIN','Zürich',false,'X').startsWith('Singapur, Singapur'),lang)
  assert.ok(text.metaDescription('Rom','Italien','Zürich',null).includes('Rom (Italien)'),lang)
 }
})
test('long-haul destinations get no weekend ideas',()=>{
 assert.equal(cat.isLongHaul(cat.destinationBySlug('singapur','de')),true)
 assert.equal(cat.isLongHaul(cat.destinationBySlug('barcelona','de')),false)
 for(const place of cat.SEO_DESTINATIONS)if(['NYC','SIN','TYO','MLE'].includes(place.code))assert.ok(cat.isLongHaul(place),place.code)
})

test('route prices skip trips with an airport change on your own',()=>{
 const row=(extra)=>({origin:'ZRH',destination:'BGY',price:40,transfers:1,airline:'U2',departure_at:'2027-01-10T07:00:00+01:00',...extra})
 const payload={success:true,currency:'chf',data:[row({link:'/search/ZRH1001BGY1?t=U217993895001799395800000600ZRHLGWSTNBGY_abc_40'}),row({price:70,link:'/search/ZRH1001BGY1?t=U217993895001799395800000300ZRHLTNBGY_abc_70'})]}
 assert.deepEqual(seo.normalizeMonthPrices(payload,'ZRH','BGY','1','2026-12-09').map(p=>p.price),[70])
})
