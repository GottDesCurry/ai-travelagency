const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const offers=load('src/lib/flight-offers.ts')
const aff=load('src/lib/affiliate.ts')
const seo=load('src/lib/seo-routes.ts',{'./aviasales-itinerary':aviasalesItinerary,'./flight-offers':offers,'./affiliate':aff})

// Real link shape from the live Travelpayouts API (2026-12-15): search_date = day the price was found.
const path=day=>`/search/ZRH1101BCN1?t=VY1799660400&search_date=${day}&expected_price_currency=chf&expected_price=39`

test('found day is read from the Aviasales link',()=>{
 assert.equal(aff.aviasalesFoundDay('https://www.aviasales.com'+path('09122026')),'2026-12-09')
 assert.equal(aff.aviasalesFoundDay(path('15122026')),'2026-12-15')
 assert.equal(aff.aviasalesFoundDay('https://www.aviasales.com/search/ZRH1101BCN1'),null)
 assert.equal(aff.aviasalesFoundDay(path('31022026')),null)
 assert.equal(aff.aviasalesFoundDay(path('2026-12-09')),null)
 assert.equal(aff.cachedPriceAgeDays('2026-12-08','2026-12-15'),7)
 assert.match(aff.foundDayLabel('2026-12-09','de-CH'),/9\. Dezember/)
})

test('cached links: marker added, prices older than 7 days dropped, unknown day kept',()=>{
 const today='2026-12-15'
 const fresh=aff.cachedAviasalesLink(path('08122026'),'819144',today)
 assert.ok(fresh.startsWith('https://www.aviasales.com/search/ZRH1101BCN1?'))
 assert.equal(new URL(fresh).searchParams.get('marker'),'819144')
 assert.equal(aff.cachedAviasalesLink(path('07122026'),'819144',today),null)
 assert.ok(aff.cachedAviasalesLink('/search/ZRH1101BCN1','819144',today))
 assert.equal(aff.cachedAviasalesLink('//evil.example/x','819144',today),null)
 assert.equal(aff.cachedAviasalesLink('https://evil.example/x','819144',today),null)
 assert.equal(aff.cachedAviasalesLink(42,'819144',today),null)
})

test('route pages skip a price found more than 7 days ago',()=>{
 const item=(day,price,found)=>({origin:'ZRH',destination:'BCN',price,transfers:0,airline:'VY',departure_at:`${day}T10:00:00+01:00`,link:path(found)})
 const prices=seo.normalizeMonthPrices({success:true,currency:'chf',data:[item('2027-01-11',39,'01122026'),item('2027-01-11',46,'13122026'),item('2027-01-12',48,'10122026')]},'ZRH','BCN','819144','2026-12-15')
 assert.deepEqual(prices.map(p=>[p.date,p.price]),[['2027-01-11',46],['2027-01-12',48]])
})
