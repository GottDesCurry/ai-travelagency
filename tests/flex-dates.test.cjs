const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),affiliate=load('src/lib/affiliate.ts')
const calendar=load('src/lib/flight-calendar.ts',{'./flight-offers':offers,'./trip-search':trip})
const flex=load('src/lib/flex-dates.ts',{'./aviasales-itinerary':aviasalesItinerary,'./flight-offers':offers,'./trip-search':trip,'./affiliate':affiliate,'./flight-calendar':calendar})
const entry=(dep,ret,price,extra={})=>({origin:'ZRH',destination:'BCN',origin_airport:'ZRH',destination_airport:'BCN',price,airline:'VY',flight_number:'6201',departure_at:`${dep}T07:00:00+01:00`,...(ret?{return_at:`${ret}T19:00:00+01:00`}:{}),transfers:0,return_transfers:0,link:'/search/ZRH0101BCN1?t=x',...extra})

test('window covers ±3 days from today on and keeps the trip length',()=>{
 const w=flex.flexWindow('2099-01-02','2099-01-06','2099-01-01')
 assert.deepEqual(w.map(d=>d.date),['2099-01-01','2099-01-02','2099-01-03','2099-01-04','2099-01-05'])
 assert.ok(w.every(d=>calendar.daysBetween(d.date,d.returnDate)===4))
 assert.equal(flex.flexWindow('2099-03-10',undefined,'2099-01-01').length,7)
 assert.equal(flex.flexWindow('2099-03-10',undefined,'2099-01-01')[0].returnDate,undefined)
})

test('day price: only exactly this day pair, cheapest wins, partner marker added',()=>{
 const payload={success:true,currency:'chf',data:[entry('2099-01-02','2099-01-06',90),entry('2099-01-02','2099-01-06',70),entry('2099-01-02','2099-01-07',40),entry('2099-01-03','2099-01-07',30),entry('2099-01-02','2099-01-06',20,{destination:'MAD',destination_airport:'MAD'}),entry('2099-01-02','2099-01-06',10,{link:'https://evil.example/x'})]}
 const best=flex.cheapestForDay(payload,'ZRH','BCN','2099-01-02','2099-01-06','819144')
 assert.equal(best.price,70);assert.equal(best.currency,'CHF');assert.equal(best.returnDate,'2099-01-06')
 assert.match(best.link,/^https:\/\/www\.aviasales\.com\/search\/ZRH0101BCN1\?/);assert.match(best.link,/marker=819144/)
 assert.ok(flex.isFlexPrice(best))
 assert.equal(flex.cheapestForDay({success:true,data:[entry('2099-01-02','2099-01-06',50)]},'ZRH','BCN','2099-01-02',undefined,'1'),null,'one-way search ignores round trips')
 assert.throws(()=>flex.cheapestForDay({success:false},'ZRH','BCN','2099-01-02',undefined,'1'),/Unexpected/)
 const url=new URL(flex.dayPricesUrl('ZRH','BCN','2099-01-02','2099-01-06'))
 assert.equal(url.searchParams.get('departure_at'),'2099-01-02');assert.equal(url.searchParams.get('return_at'),'2099-01-06');assert.equal(url.searchParams.get('one_way'),'false')
 assert.equal(new URL(flex.dayPricesUrl('ZRH','BCN','2099-01-02')).searchParams.get('one_way'),'true')
})

test('months: cheapest per month for the searched trip length, past months dropped',()=>{
 const payload={success:true,currency:'chf',data:{'2098-12':entry('2098-12-20','2098-12-24',10),'2099-01':entry('2099-01-10','2099-01-14',80),'2099-02':entry('2099-02-03','2099-02-08',50),'2099-03':entry('2099-03-03','2099-03-07',60),'bad':{price:'x'}}}
 const months=flex.cheapestPerMonth(payload,'ZRH','BCN',4,'2099-01-01','1')
 assert.deepEqual(months.map(m=>[m.month,m.price]),[['2099-01',80],['2099-03',60]],'wrong trip length (5 nights) and past months are left out')
 assert.ok(months.every(flex.isFlexMonth))
 assert.deepEqual(flex.cheapestPerMonth({success:true,data:{'2099-01':entry('2099-01-10',null,40)}},'ZRH','BCN',null,'2099-01-01','1').map(m=>m.price),[40])
 assert.throws(()=>flex.cheapestPerMonth({success:true,data:[]},'ZRH','BCN',null,'2099-01-01','1'),/Unexpected/)
 const url=new URL(flex.monthPricesUrl('ZRH','BCN',4))
 assert.equal(url.pathname,'/aviasales/v3/grouped_prices');assert.equal(url.searchParams.get('group_by'),'month');assert.equal(url.searchParams.get('min_trip_duration'),'4')
 assert.equal(new URL(flex.monthPricesUrl('ZRH','BCN',null)).searchParams.get('min_trip_duration'),null)
 assert.ok(flex.isFlexDatesResult({configured:true,days:[],months,roundTripMonths:true}))
 assert.ok(!flex.isFlexDatesResult({configured:true,days:[{date:'2099-01-01',price:1,currency:'CHF',transfers:0,airline:'',link:'https://example.com'}],months:[],roundTripMonths:false}))
})

test('flexible dates skip trips with an airport change on your own',()=>{
 const self=entry('2099-01-02','2099-01-06',20,{link:'/search/ZRH0201BCN1?t=U217993895001799395800000600ZRHLGWSTNBCN17996694001799675400000100BCNZRH_abc_20'})
 const best=flex.cheapestForDay({success:true,data:[self,entry('2099-01-02','2099-01-06',70)]},'ZRH','BCN','2099-01-02','2099-01-06','1')
 assert.equal(best.price,70)
})
