const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),affiliate=load('src/lib/affiliate.ts')
const calendar=load('src/lib/flight-calendar.ts',{'./flight-offers':offers,'./trip-search':trip})
const flex=load('src/lib/flex-dates.ts',{'./aviasales-itinerary':aviasalesItinerary,'./flight-offers':offers,'./trip-search':trip,'./affiliate':affiliate,'./flight-calendar':calendar})
const bt=load('src/lib/best-time.ts',{'./flight-offers':offers,'./flex-dates':flex,'./flight-calendar':calendar})
const entry=(dep,ret,price,extra={})=>({origin:'ZRH',destination:'BCN',origin_airport:'ZRH',destination_airport:'BCN',price,airline:'VY',departure_at:`${dep}T07:00:00+01:00`,...(ret?{return_at:`${ret}T19:00:00+01:00`}:{}),transfers:0,link:'/search/ZRH0101BCN1?t=x',...extra})
const day=(date,price)=>({date,price,currency:'CHF',transfers:0,airline:'VY',link:'https://www.aviasales.com/search/x?marker=1'})

test('months and URLs: this month plus three, day grouping with trip length',()=>{
 assert.deepEqual(bt.bestTimeMonths('2099-11-20'),['2099-11','2099-12','2100-01','2100-02'])
 assert.equal(bt.monthEnd('2100-02'),'2100-02-28');assert.equal(bt.monthEnd('2099-12'),'2099-12-31')
 const url=new URL(bt.dailyPricesUrl('ZRH','BCN','2099-12',4))
 assert.equal(url.pathname,'/aviasales/v3/grouped_prices');assert.equal(url.searchParams.get('group_by'),'departure_at');assert.equal(url.searchParams.get('departure_at'),'2099-12')
 assert.equal(url.searchParams.get('min_trip_duration'),'4');assert.equal(url.searchParams.get('max_trip_duration'),'4')
 assert.equal(new URL(bt.dailyPricesUrl('ZRH','BCN','2099-12',null)).searchParams.get('min_trip_duration'),null)
 assert.equal(new URL(bt.monthListUrl('ZRH','BCN','2099-12',null)).searchParams.get('one_way'),'true')
 assert.throws(()=>bt.dailyPricesUrl('ZRH','BCN','2099-12-01',null),/Invalid month/)
})

test('cheapest per day: object or list, exact route and trip length, past days dropped',()=>{
 const grouped={success:true,currency:'chf',data:{'2099-12-01':entry('2099-12-01','2099-12-05',30),'2099-12-03':entry('2099-12-03','2099-12-07',80),'2099-12-04':entry('2099-12-04','2099-12-09',20),'2099-12-06':entry('2099-12-06','2099-12-10',60,{destination:'MAD',destination_airport:'MAD'}),'bad':{price:'x'}}}
 const days=bt.cheapestPerDay(grouped,'ZRH','BCN',4,'2099-12-02','819144')
 assert.deepEqual(days.map(d=>[d.date,d.price]),[['2099-12-03',80]],'past day, 5-night trip and other destination are left out')
 assert.match(days[0].link,/marker=819144/);assert.equal(days[0].currency,'CHF')
 const list={success:true,data:[entry('2099-12-03',null,50),entry('2099-12-03',null,40),entry('2099-12-05',null,70)]}
 assert.deepEqual(bt.cheapestPerDay(list,'ZRH','BCN',null,'2099-12-01','1').map(d=>[d.date,d.price]),[['2099-12-03',40],['2099-12-05',70]])
 assert.throws(()=>bt.cheapestPerDay({success:false},'ZRH','BCN',null,'2099-12-01','1'),/Unexpected/)
 const merged=bt.mergeDays([[day('2099-12-02',50)],[day('2099-12-02',40),day('2099-12-01',90),{...day('2099-12-03',10),currency:'EUR'}]])
 assert.deepEqual(merged.map(d=>[d.date,d.price]),[['2099-12-01',90],['2099-12-02',40]],'cheapest per day, one currency')
})

test('analysis: weekday medians, clear cheapest weekday only with enough data',()=>{
 // 2099-12-01 is a Tuesday. Four weeks: Tuesdays cost 40, all other days 100.
 const days=[];for(let i=0;i<28;i++){const d=calendar.shiftDate('2099-12-01',i);days.push(day(d,bt.weekdayOf(d)===1?40:100))}
 assert.equal(bt.weekdayOf('2099-12-01'),1)
 const a=bt.analyseBestTime({configured:true,from:'2099-12-01',to:'2099-12-31',nights:null,days})
 assert.equal(a.verdict,'clear');assert.equal(a.cheapestWeekday.weekday,1);assert.equal(a.cheapestWeekday.count,4)
 assert.equal(a.cheapestWeekday.relative,-60);assert.equal(a.belowPercent,60);assert.equal(a.total,31);assert.equal(a.covered,28)
 assert.equal(a.cheapestDays.length,5);assert.equal(a.cheapestDays[0].price,40)
 const even=bt.analyseBestTime({configured:true,from:'2099-12-01',to:'2099-12-31',nights:null,days:days.map(d=>({...d,price:100}))})
 assert.equal(even.verdict,'even');assert.equal(even.cheapestWeekday,null)
 const sparse=bt.analyseBestTime({configured:true,from:'2099-12-01',to:'2099-12-31',nights:4,days:days.slice(0,10)})
 assert.equal(sparse.verdict,'sparse');assert.equal(sparse.cheapestWeekday,null);assert.equal(sparse.cheapestDays.length,5)
 const none=bt.analyseBestTime({configured:true,from:'2099-12-01',to:'2099-12-31',nights:null,days:[]})
 assert.equal(none.covered,0);assert.equal(none.verdict,'sparse')
})

test('analysis compares each day with its month, so an expensive month does not decide the weekday',()=>{
 // December: every day 300 (holiday prices), January: 100, Mondays 80. Raw medians would favour no weekday cleanly.
 const days=[];for(let i=0;i<31;i++){const d=calendar.shiftDate('2099-12-01',i);if(bt.weekdayOf(d)===2)days.push(day(d,300))}
 for(let i=0;i<31;i++){const d=calendar.shiftDate('2100-01-01',i);days.push(day(d,bt.weekdayOf(d)===0?80:100))}
 days.push(day('2100-02-03',10))
 const a=bt.analyseBestTime({configured:true,from:'2099-12-01',to:'2100-02-28',nights:null,days})
 assert.equal(a.cheapestWeekday.weekday,0);assert.equal(a.belowPercent,20)
 assert.equal(a.weekdays[2].relative,0,'Wednesdays in the dear month count as normal for that month')
 assert.equal(a.cheapestDays[0].date,'2100-02-03','a month with one price still shows in the cheapest days');assert.equal(a.covered,days.length)
})

test('result guard rejects foreign links and bad trip lengths',()=>{
 const ok={configured:true,from:'2099-12-01',to:'2099-12-31',nights:4,days:[day('2099-12-02',40)]}
 assert.ok(bt.isBestTimeResult(ok))
 assert.ok(!bt.isBestTimeResult({...ok,nights:0}))
 assert.ok(!bt.isBestTimeResult({...ok,days:[{...day('2099-12-02',40),link:'https://evil.example/x'}]}))
})
