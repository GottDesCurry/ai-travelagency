const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts')
const fav=load('src/lib/favorites.ts',{'./flight-offers':offers}),plan=load('src/lib/itinerary.ts',{'./flight-offers':offers,'./trip-search':trip})
const my=load('src/lib/my-trip.ts',{'./favorites':fav,'./itinerary':plan})
const now=new Date('2099-01-01T10:00:00Z')
const flight=fav.favoriteFromFlight({id:'f1',price:120,currency:'CHF',duration:'PT2H',stops:0,departure:{iataCode:'ZRH',at:'2099-05-01T10:00:00'},arrival:{iataCode:'LIS',at:'2099-05-01T12:00:00'},airline:'TP',airlineCode:'TP',bookingLink:'https://example.com/f'},now)
const hotel=fav.favoriteFromHotel({id:'h1',name:'Casa',address:'Lisboa',rating:'',price:300.5,currency:'CHF',bookingLink:'https://example.com/h'},now)
const day=n=>({day:n,title:'T'+n,morning:'a',afternoon:'b',evening:'c'})
const itinerary={summary:'Drei Tage',days:[day(1),day(2),day(3)],tips:[]}
const ctx={destination:'Lissabon',date:'2099-05-01',returnDate:'2099-05-03',people:2}
test('a trip collects flight, hotel and plan, sums prices and survives encoding',()=>{
 let t=my.updateMyTrip(null,ctx,{flight},now);t=my.updateMyTrip(t,ctx,{hotel},now);t=my.updateMyTrip(t,ctx,{plan:itinerary},now)
 assert.equal(t.flight.key,'flight:f1');assert.equal(t.hotel.key,'hotel:h1');assert.equal(t.plan.days.length,3)
 assert.deepEqual(my.myTripTotal(t),{total:420.5,currency:'CHF'})
 assert.deepEqual(my.decodeMyTrip(my.encodeMyTrip(t)),t)
 const without=my.removeFromMyTrip(t,'hotel',now);assert.equal(without.hotel,undefined);assert.equal(my.myTripTotal(without),null)
})
test('changing destination or dates starts a new trip',()=>{
 const t=my.updateMyTrip(null,ctx,{flight},now)
 const other=my.updateMyTrip(t,{...ctx,returnDate:'2099-05-04'},{hotel},now)
 assert.equal(other.flight,undefined);assert.equal(other.hotel.key,'hotel:h1')
})
test('no total across currencies, and broken or unsafe data is ignored',()=>{
 const t=my.updateMyTrip(my.updateMyTrip(null,ctx,{flight},now),ctx,{hotel:{...hotel,currency:'EUR'}},now)
 assert.equal(my.myTripTotal(t),null)
 for(const raw of [null,'x','{}',JSON.stringify({version:2,trip:t}),'x'.repeat(100001)])assert.equal(my.decodeMyTrip(raw),null)
 const good=my.updateMyTrip(null,ctx,{flight},now)
 for(const change of [{people:0},{date:'1.5.2099'},{flight:{...flight,link:'javascript:alert(1)'}},{flight:hotel},{plan:{summary:'x',days:[day(2)],tips:[]}},{plan:{summary:'x',days:[{...day(1),morning:'https://evil.example'}],tips:[]}}])
  assert.equal(my.decodeMyTrip(JSON.stringify({version:1,trip:{...good,...change}})),null,JSON.stringify(change))
})
