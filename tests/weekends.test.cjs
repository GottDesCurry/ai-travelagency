const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),affiliate=load('src/lib/affiliate.ts')
const itinerary=load('src/lib/itinerary.ts',{'./flight-offers':offers,'./trip-search':trip})
const advisor=load('src/lib/advisor.ts',{'./flight-offers':offers})
const planner=load('src/lib/trip-planner.ts',{'./flight-offers':offers,'./advisor':advisor,'./itinerary':itinerary,'./trip-search':trip,'./affiliate':affiliate})
const fallback=load('src/lib/trip-fallback.ts',{'./aviasales-itinerary':aviasalesItinerary,'./flight-offers':offers,'./affiliate':affiliate,'./trip-planner':planner})
const weekends=load('src/lib/weekends.ts',{'./flight-offers':offers,'./trip-fallback':fallback,'./trip-planner':planner})
const texts=load('src/lib/i18n-weekend.ts')
const places=[{code:'ZRH',city:'Zürich',country:'Switzerland'},{code:'GVA',city:'Genf',country:'Switzerland'},{code:'MXP',city:'Mailand',country:'Italy'},{code:'LIS',city:'Lissabon',country:'Portugal'},{code:'BCN',city:'Barcelona',country:'Spain'},{code:'MLA',city:'Malta',country:'Malta'}]
const entry=(destination,price,date,ret,extra={})=>({origin:'ZRH',destination,price,departure_at:`${date}T18:05:00+01:00`,return_at:`${ret}T21:40:00+01:00`,link:`/search/ZRH${destination}?t=1`,...extra})
const payload=data=>({success:true,currency:'chf',data})
const TODAY='2026-12-11' // a Friday

test('upcoming weekends: Fridays, this weekend while a departure is still possible',()=>{
 assert.deepEqual(weekends.upcomingWeekends(TODAY,3),['2026-12-11','2026-12-18','2026-12-25'])
 assert.deepEqual(weekends.upcomingWeekends('2026-12-09',2),['2026-12-11','2026-12-18']) // Wednesday
 assert.deepEqual(weekends.upcomingWeekends('2026-12-12',2),['2026-12-18','2026-12-25']) // Saturday
 assert.deepEqual(weekends.upcomingWeekends('2026-12-13',1),['2026-12-18']) // Sunday
 assert.equal(weekends.upcomingWeekends(TODAY).length,8)
})

test('weekend months: one list per month, plus month ends where the return lies in the next month',()=>{
 // Dec 11 … Jan 29: the last weekend (Fri 29 Jan – Mon 1 Feb) goes over the month end.
 assert.deepEqual(weekends.weekendMonths(weekends.upcomingWeekends(TODAY)),['2026-12','2027-01','2027-01>2027-02'])
 assert.deepEqual(weekends.weekendMonths(['2027-01-29']),['2027-01','2027-01>2027-02']) // back Sun 31 or Mon 1 Feb
 assert.deepEqual(weekends.weekendMonths(['2027-04-30']),['2027-04>2027-05','2027-05']) // out Fri 30 Apr or Sat 1 May
 assert.deepEqual(weekends.weekendMonths(['2027-02-26']),['2027-02','2027-02>2027-03']) // back Sun 28 or Mon 1 Mar
 assert.deepEqual(weekends.weekendMonths(['2027-01-15']),['2027-01'])
 assert.ok(weekends.weekendMonths(weekends.upcomingWeekends('2027-01-20')).length<=weekends.WEEKEND_MAX_MONTHS)
})

test('weekend over a month end: trip from the month-end list is found',()=>{
 const today='2027-01-20'
 const jan=payload([entry('LIS',90,'2027-01-22','2027-01-24')])
 const janFeb=payload([entry('BCN',70,'2027-01-30','2027-02-01'),entry('LIS',60,'2027-01-29','2027-02-12')]) // second: two weeks, not a weekend
 const found=weekends.weekendTrips([jan,janFeb],'ZRH',weekends.upcomingWeekends(today),today,'819144',places,null)
 assert.deepEqual(found.trips.map(t=>[t.code,t.weekend,t.date,t.returnDate]),[['BCN','2027-01-29','2027-01-30','2027-02-01'],['LIS','2027-01-22','2027-01-22','2027-01-24']])
})

test('origin price lists: month-end span asks Aviasales for the next return month, own cache key',async()=>{
 const cache=load('src/lib/provider-cache.ts'),errors=load('src/lib/provider-errors.ts'),limits=load('src/lib/rate-limit.ts')
 const prices=load('src/lib/origin-prices.ts',{'./trip-fallback':fallback,'./provider-cache':cache,'./provider-errors':errors,'./rate-limit':limits})
 const urls=[]
 const fetchImpl=async url=>{urls.push(url);return new Response(JSON.stringify(payload([])),{status:200})}
 const first=await prices.loadOriginPrices('BSL',['2027-01','2027-01>2027-02'],'t','test-client','test',fetchImpl)
 assert.equal(first.payloads.length,2); assert.equal(first.failed,0)
 assert.ok(urls[0].includes('departure_at=2027-01&return_at=2027-01&'),urls[0])
 assert.ok(urls[1].includes('departure_at=2027-01&return_at=2027-02&'),urls[1])
 await prices.loadOriginPrices('BSL',['2027-01','2027-01>2027-02'],'t','test-client','test',fetchImpl)
 assert.equal(urls.length,2) // both from the cache
})

test('weekend of a trip: out Fri/Sat, back Sun/Mon of the same weekend',()=>{
 assert.equal(weekends.weekendOf('2026-12-18','2026-12-20'),'2026-12-18')
 assert.equal(weekends.weekendOf('2026-12-18','2026-12-21'),'2026-12-18')
 assert.equal(weekends.weekendOf('2026-12-19','2026-12-20'),'2026-12-18')
 assert.equal(weekends.weekendOf('2026-12-19','2026-12-21'),'2026-12-18')
 for(const [a,b] of [['2026-12-17','2026-12-20'],['2026-12-18','2026-12-19'],['2026-12-18','2026-12-22'],['2026-12-18','2026-12-27'],['2026-12-20','2026-12-21']]) assert.equal(weekends.weekendOf(a,b),null,`${a} ${b}`)
})

test('weekend request: defaults and limits',()=>{
 const read=q=>weekends.readWeekendRequest(new URLSearchParams(q),TODAY)
 assert.deepEqual(read(''),{ok:true,request:{origin:'ZRH',weekend:'all',budget:null}})
 assert.deepEqual(read('origin=gva&weekend=2026-12-18&budget=200'),{ok:true,request:{origin:'GVA',weekend:'2026-12-18',budget:200}})
 for(const q of ['origin=Zürich','weekend=2026-12-17','weekend=2026-12-04','weekend=2027-06-04','budget=5','budget=99.5']) assert.equal(read(q).ok,false,q)
})

test('weekend trips: cheapest real weekend price per city, budget split, nothing invented',()=>{
 const dec=payload([
  entry('LIS',140,'2026-12-18','2026-12-20'),
  entry('LIS',95,'2026-12-19','2026-12-21'),
  entry('LIS',30,'2026-12-16','2026-12-20'), // Wednesday out: not a weekend trip
  entry('BCN',80,'2026-12-25','2026-12-27'),
  entry('BCN',20,'2026-12-11','2026-12-13'), // today: no departure left
  entry('MLA',60,'2026-12-18','2026-12-25'), // a week: not a weekend trip
  entry('XXX',10,'2026-12-18','2026-12-20'), // not in our list
 ])
 const jan=payload([entry('MLA',250,'2027-01-08','2027-01-10',{departure_at:'2027-01-08'})])
 const all=weekends.upcomingWeekends(TODAY)
 const found=weekends.weekendTrips([dec,jan],'ZRH',all,TODAY,'819144',places,null)
 assert.deepEqual(found.trips.map(t=>[t.code,t.flight.price,t.weekend,t.nights]),[['BCN',80,'2026-12-25',2],['LIS',95,'2026-12-18',2],['MLA',250,'2027-01-08',2]])
 assert.equal(found.trips[0].departureTime,'18:05'); assert.equal(found.trips[0].returnTime,'21:40')
 assert.equal(found.trips[2].departureTime,undefined)
 assert.match(found.trips[0].flight.link,/^https:\/\/www\.aviasales\.com\/search\/ZRHBCN\?t=1&marker=819144/)
 const budget=weekends.weekendTrips([dec,jan],'ZRH',all,TODAY,'819144',places,100)
 assert.deepEqual(budget.trips.map(t=>t.code),['BCN','LIS']); assert.equal(budget.aboveBudget,1)
 const one=weekends.weekendTrips([dec],'ZRH',['2026-12-18'],TODAY,'819144',places,null)
 assert.deepEqual(one.trips.map(t=>t.code),['LIS'])
 assert.throws(()=>weekends.weekendTrips([{success:false}],'ZRH',all,TODAY,'m',places,null))
})

test('weekend result guard',()=>{
 const found=weekends.weekendTrips([payload([entry('LIS',99,'2026-12-18','2026-12-20')])],'ZRH',['2026-12-18'],TODAY,'819144',places,null)
 const result={configured:true,origin:'ZRH',weekends:['2026-12-18'],weekend:'all',budget:null,...found}
 assert.equal(weekends.isWeekendResult(JSON.parse(JSON.stringify(result))),true)
 assert.equal(weekends.isWeekendResult({...result,trips:[{...found.trips[0],flight:{price:1,currency:'CHF',link:'https://evil.example/x'}}]}),false)
 assert.equal(weekends.isWeekendResult({...result,trips:[{...found.trips[0],departureTime:'<b>'}]}),false)
})

test('explore still finds the same destinations after sharing the price reader',()=>{
 const found=fallback.cheapestDestinations(payload([entry('LIS',99,'2026-12-18','2026-12-22'),entry('LIS',50,'2026-12-18','2026-12-19'),entry('BCN',70,'2026-12-18','2026-12-23',{link:'//evil.example'})]),'ZRH',4,TODAY,'m',places,null)
 assert.deepEqual(found.map(d=>[d.code,d.flight.price]),[['LIS',99]])
})

test('weekend texts: every language has every key and the same placeholders',()=>{
 const de=texts.WEEKEND_MESSAGES.de
 for(const [lang,messages] of Object.entries(texts.WEEKEND_MESSAGES)){
  assert.deepEqual(Object.keys(messages).sort(),Object.keys(de).sort(),lang)
  for(const key of Object.keys(de)) assert.deepEqual((messages[key].match(/\{\w+\}/g)||[]).sort(),(de[key].match(/\{\w+\}/g)||[]).sort(),`${lang} ${key}`)
 }
 assert.equal(texts.weekendText('en','count',{n:3,origin:'Zurich'}),'3 weekend destinations from Zurich')
})

test('weekend trips: no trips within the home country, no stays shorter than a day',()=>{
 const dec=payload([
  entry('GVA',30,'2026-12-18','2026-12-20'), // Zurich → Geneva: same country
  entry('MXP',40,'2026-12-19','2026-12-20',{departure_at:'2026-12-19T20:30:00+01:00',return_at:'2026-12-20T06:25:00+01:00'}), // 10 hours
  entry('MXP',70,'2026-12-25','2026-12-27'),
  entry('BCN',50,'2026-12-19','2026-12-20',{departure_at:'2026-12-19T07:00:00+01:00',return_at:'2026-12-20T21:00:00+01:00'}), // 38 hours
 ])
 const found=weekends.weekendTrips([dec],'ZRH',weekends.upcomingWeekends(TODAY),TODAY,'819144',places,null)
 assert.deepEqual(found.trips.map(t=>[t.code,t.flight.price]),[['BCN',50],['MXP',70]])
 assert.equal(found.aboveBudget,0)
 assert.equal(weekends.stayHours('2026-12-19T20:30:00+01:00','2026-12-20T06:25:00+01:00')<24,true)
 assert.equal(weekends.stayHours('2026-12-19','2026-12-20'),null)
})
