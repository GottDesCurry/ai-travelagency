const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),affiliate=load('src/lib/affiliate.ts')
const itinerary=load('src/lib/itinerary.ts',{'./flight-offers':offers,'./trip-search':trip})
const advisor=load('src/lib/advisor.ts',{'./flight-offers':offers})
const planner=load('src/lib/trip-planner.ts',{'./flight-offers':offers,'./advisor':advisor,'./itinerary':itinerary,'./trip-search':trip,'./affiliate':affiliate})
const fallback=load('src/lib/trip-fallback.ts',{'./aviasales-itinerary':aviasalesItinerary,'./flight-offers':offers,'./affiliate':affiliate,'./trip-planner':planner})
const explore=load('src/lib/explore.ts',{'./flight-offers':offers,'./trip-fallback':fallback,'./trip-planner':planner})
const texts=load('src/lib/i18n-explore.ts')
const places=[{code:'ZRH',city:'Zürich',country:'Switzerland'},{code:'LIS',city:'Lissabon',country:'Portugal'},{code:'BCN',city:'Barcelona',country:'Spain'},{code:'MLA',city:'Malta',country:'Malta'}]
const entry=(destination,price,date,ret,extra={})=>({origin:'ZRH',destination,price,departure_at:`${date}T07:00:00+01:00`,return_at:`${ret}T19:00:00+01:00`,link:`/search/ZRH${destination}?t=1`,...extra})
const payload=data=>({success:true,currency:'chf',data})

test('explore request: defaults, limits and month range',()=>{
 const read=q=>explore.readExploreRequest(new URLSearchParams(q),'2026-12-11')
 assert.deepEqual(read(''),{ok:true,request:{origin:'ZRH',month:'flex',nights:4,budget:null}})
 assert.deepEqual(read('origin=gva&month=2027-03&nights=7&budget=300'),{ok:true,request:{origin:'GVA',month:'2027-03',nights:7,budget:300}})
 for(const q of ['origin=Zürich','nights=6','nights=0','budget=5','budget=12.5','month=2026-11','month=2028-06','month=März']) assert.equal(read(q).ok,false,q)
})

test('flexible months: next three months, across the year end',()=>{
 assert.deepEqual(explore.exploreMonths('flex','2026-12-11'),['2027-01','2027-02','2027-03'])
 assert.deepEqual(explore.exploreMonths('flex','2026-10-30'),['2026-11','2026-12','2027-01'])
 assert.deepEqual(explore.exploreMonths('2027-05','2026-12-11'),['2027-05'])
})

test('destinations: cheapest real price per city over all months, exact length first, budget split, nothing invented',()=>{
 const jan=payload([entry('LIS',120,'2027-01-10','2027-01-14'),entry('LIS',90,'2027-01-12','2027-01-17'),entry('BCN',80,'2027-01-05','2027-01-09'),entry('XXX',10,'2027-01-05','2027-01-09'),entry('MLA',60,'2027-01-05','2027-01-12'),entry('BCN',1,'2026-12-01','2026-12-05')])
 const feb=payload([entry('LIS',110,'2027-02-03','2027-02-07'),entry('MLA',400,'2027-02-03','2027-02-07')])
 const found=explore.exploreDestinations([jan,feb],'ZRH',4,'2026-12-11','819144',places,null)
 assert.deepEqual(found.destinations.map(d=>[d.code,d.flight.price,d.nights]),[['BCN',80,4],['LIS',110,4],['MLA',400,4]])
 assert.equal(found.aboveBudget,0)
 assert.match(found.destinations[0].flight.link,/^https:\/\/www\.aviasales\.com\/search\/ZRHBCN\?t=1&marker=819144/)
 const budget=explore.exploreDestinations([jan,feb],'ZRH',4,'2026-12-11','819144',places,100)
 assert.deepEqual(budget.destinations.map(d=>d.code),['BCN'])
 assert.equal(budget.aboveBudget,2)
 // One night off is used only when no exact length exists, and the real length is reported.
 const near=explore.exploreDestinations([payload([entry('LIS',70,'2027-01-10','2027-01-15')])],'ZRH',4,'2026-12-11','819144',places,null)
 assert.deepEqual(near.destinations.map(d=>[d.code,d.nights]),[['LIS',5]])
 assert.throws(()=>explore.exploreDestinations([{success:false}],'ZRH',4,'2026-12-11','m',places,null))
})

test('explore result guard and search link',()=>{
 const found=explore.exploreDestinations([payload([entry('LIS',99,'2027-01-10','2027-01-14')])],'ZRH',4,'2026-12-11','819144',places,null)
 const result={configured:true,origin:'ZRH',months:['2027-01'],nights:4,budget:null,...found}
 assert.equal(explore.isExploreResult(JSON.parse(JSON.stringify(result))),true)
 assert.equal(explore.isExploreResult({...result,destinations:[{...found.destinations[0],flight:{price:1,currency:'CHF',link:'https://evil.example/x'}}]}),false)
 assert.equal(explore.searchLink('ZRH',found.destinations[0],2),'/?von=ZRH&nach=LIS&hin=2027-01-10&zurueck=2027-01-14&personen=2&suche=1#reise-suche')
})

test('explore texts: every language has every key and the same placeholders',()=>{
 const de=texts.EXPLORE_MESSAGES.de
 for(const [lang,messages] of Object.entries(texts.EXPLORE_MESSAGES)){
  assert.deepEqual(Object.keys(messages).sort(),Object.keys(de).sort(),lang)
  for(const key of Object.keys(de)) assert.deepEqual((messages[key].match(/\{\w+\}/g)||[]).sort(),(de[key].match(/\{\w+\}/g)||[]).sort(),`${lang} ${key}`)
 }
 assert.equal(texts.exploreText('fr','count',{n:3,origin:'Zürich'}),'3 destinations au départ de Zürich')
})

test('city names: interface language, English fallback, unknown codes keep the stored name',()=>{
 const names=load('src/lib/city-names.ts')
 assert.equal(names.localCityName('ROM','Rome','de'),'Rom')
 assert.equal(names.localCityName('ROM','Rome','it'),'Roma')
 assert.equal(names.localCityName('ROM','Rome','en'),'Rome')
 assert.equal(names.localCityName('GVA','Geneva','fr'),'Genève')
 assert.equal(names.localCityName('ZRH','Zürich','en'),'Zurich')
 assert.equal(names.localCityName('LIS','Lissabon','es'),'Lisboa')
 assert.equal(names.localCityName('HAM','Hamburg','de'),'Hamburg')
 assert.equal(names.localCityName('BER','Berlin','nl'),'Berlin')
 const codes=new Set(require('../src/data/iata-codes.json').map(item=>item.code))
 const source=fs.readFileSync('src/lib/city-names.ts','utf8')
 for(const [,code] of source.matchAll(/^\s+([A-Z]{3}): \[/gm)) assert.ok(codes.has(code),code)
})
test('trips that make travellers change airports on their own are left out; unreadable links stay',()=>{
 const t=(legs)=>'/search/GVA3001MIL31011?t=FR'+legs+'_654a755256bf26051e2c6d069e6f23f5_7922&expected_price=83'
 const viaLondon=t('18012924001801335600000720GVALGWSTNBGY18013800001801383600000060LINGVA')
 assert.deepEqual(fallback.linkAirports(viaLondon),[['GVA','LGW','STN','BGY'],['LIN','GVA']])
 assert.equal(fallback.changesAirport(viaLondon,1,0),true)
 const viaZurich=t('18006900001800708900000255GVAZRHATH18008226001800829800000180ATHGVA')
 assert.equal(fallback.changesAirport(viaZurich,1,0),false)
 const direct='/search/GVA0502LON07021?t=U218018456001801848300000105GVALTN18019839001801993200000095SENGVA_47b81fdd_3256'
 assert.deepEqual(fallback.linkAirports(direct),[['GVA','LTN'],['SEN','GVA']])
 assert.equal(fallback.changesAirport(direct,0,0),false)
 assert.equal(fallback.changesAirport('/search/GVA3001MIL31011?marker=1',1,0),false)
 assert.equal(fallback.changesAirport(viaLondon,undefined,undefined),false)
})
