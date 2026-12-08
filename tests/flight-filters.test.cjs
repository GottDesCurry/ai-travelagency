const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const f=load('src/lib/flight-filters.ts')
const leg=(duration,stops,airline,at='2099-01-05T10:00:00')=>({duration,stops,airline,airlineCode:'XX',departure:{iataCode:'BER',at},arrival:{iataCode:'ZRH',at},segments:[]})
const offer=(id,price,{duration='PT2H',stops=0,airline='Swiss',at='2099-01-01T10:00:00',back}={})=>({id,price,currency:'CHF',duration,stops,airline,airlineCode:'LX',departure:{iataCode:'ZRH',at},arrival:{iataCode:'BER',at},outboundLeg:leg(duration,stops,airline,at),...(back?{returnLeg:back}:{})})
const cheapSlow=offer('cheapSlow',100,{duration:'PT6H',stops:1,airline:'Eurowings',at:'2099-01-01T06:30:00',back:leg('PT6H',1,'Eurowings')})
const fastPricey=offer('fastPricey',300,{duration:'PT1H30M',airline:'Swiss',at:'2099-01-01T19:00:00',back:leg('PT1H30M',0,'Swiss')})
const balanced=offer('balanced',140,{duration:'PT2H',airline:'easyJet',at:'2099-01-01T13:15:00',back:leg('PT2H',0,'Swiss')})
const all=[cheapSlow,fastPricey,balanced]
test('durations and stops cover both directions',()=>{
 assert.equal(f.durationMinutes('PT1H30M'),90);assert.equal(f.durationMinutes('PT45M'),45);assert.equal(f.durationMinutes('PT'),null);assert.equal(f.durationMinutes('2h'),null)
 assert.equal(f.travelMinutes(cheapSlow),720);assert.equal(f.totalStops(cheapSlow),2);assert.equal(f.travelMinutes(offer('x',1,{duration:'bad'})),null)
})
test('sort tabs: cheapest, fastest and a balanced best',()=>{
 assert.deepEqual(f.sortFlights(all,'price').map(o=>o.id),['cheapSlow','balanced','fastPricey'])
 assert.deepEqual(f.sortFlights(all,'fastest').map(o=>o.id),['fastPricey','balanced','cheapSlow'])
 assert.equal(f.sortFlights(all,'best')[0].id,'balanced')
 const leaders=f.sortLeaders(all);assert.equal(leaders.price.id,'cheapSlow');assert.equal(leaders.fastest.id,'fastPricey');assert.equal(f.sortLeaders([]).best,undefined)
 assert.deepEqual(all.map(o=>o.id),['cheapSlow','fastPricey','balanced'],'input stays unsorted')
})
test('filters for direct flights, airlines (either direction) and outbound departure time',()=>{
 const none=f.NO_FLIGHT_FILTERS
 assert.equal(f.filterFlights(all,none).length,3)
 assert.deepEqual(f.filterFlights(all,{...none,directOnly:true}).map(o=>o.id),['fastPricey','balanced'])
 assert.deepEqual(f.filterFlights(all,{...none,airlines:['Swiss']}).map(o=>o.id),['fastPricey','balanced'])
 assert.deepEqual(f.filterFlights(all,{...none,airlines:['Eurowings','easyJet']}).map(o=>o.id),['cheapSlow','balanced'])
 assert.deepEqual(f.filterFlights(all,{...none,departureTimes:['morning']}).map(o=>o.id),['cheapSlow'])
 assert.deepEqual(f.filterFlights(all,{...none,departureTimes:['afternoon','evening']}).map(o=>o.id),['fastPricey','balanced'])
 assert.deepEqual([4,5,11,12,17,18,21,22].map(f.dayTime),['night','morning','morning','afternoon','afternoon','evening','evening','night'])
})
test('airline options list each airline once with its lowest price, cheapest first',()=>{
 assert.deepEqual(f.airlineOptions(all),[{name:'Eurowings',count:1,minPrice:100},{name:'easyJet',count:1,minPrice:140},{name:'Swiss',count:2,minPrice:140}])
})
