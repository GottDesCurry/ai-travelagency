const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts')
const co=load('src/lib/trip-checkout.ts',{'./flight-offers':offers})
const saved='2099-01-01T10:00:00.000Z'
const flight={key:'flight:f1',kind:'flight',title:'ZRH → LIS und zurück',detail:'TAP',price:240,currency:'CHF',link:'https://flights.booking.com/x',savedAt:saved}
const hotel={key:'hotel:h1',kind:'hotel',title:'Casa',detail:'Lisboa',price:390.5,currency:'CHF',link:'https://www.booking.com/h',savedAt:saved}
const trip={destination:'Lissabon',date:'2099-05-01',returnDate:'2099-05-04',people:2,updatedAt:saved,flight,hotel}
test('checkout lists flight and hotel with provider host and sums only real prices',()=>{
 const steps=co.checkoutSteps(trip)
 assert.deepEqual(steps.map(s=>[s.part,s.label,s.host]),[['flight','Flug','flights.booking.com'],['hotel','Hotel','booking.com']])
 const none=co.checkoutSummary(steps,{});assert.deepEqual(none,{booked:0,count:2,total:{amount:630.5,currency:'CHF'},open:{amount:630.5,currency:'CHF'}})
 const one=co.checkoutSummary(steps,{'flight:f1':saved});assert.equal(one.booked,1);assert.equal(one.open.amount,390.5)
 assert.equal(co.checkoutSummary(co.checkoutSteps({...trip,hotel:{...hotel,currency:'EUR'}}),{}).total,null)
 assert.equal(co.checkoutSummary(co.checkoutSteps({...trip,hotel:{...hotel,price:null}}),{}).open,null)
 assert.deepEqual(co.checkoutSteps({...trip,flight:undefined,hotel:undefined}),[])
 assert.equal(co.checkoutSteps({...trip,hotel:{...hotel,link:'javascript:alert(1)'}})[1].link,undefined)
})
test('booked ticks are validated and only kept for the current trip',()=>{
 assert.deepEqual(co.decodeBooked('{"flight:f1":"2099-01-01T10:00:00.000Z","x":"2099","hotel:h1":"nope"}'),{'flight:f1':saved})
 for(const bad of [null,'','[]','{','null','"x"','{"flight:f1":1}'])assert.deepEqual(co.decodeBooked(bad),{})
 assert.equal(co.encodeBooked({'flight:f1':saved,'hotel:old':saved},co.checkoutSteps(trip)),JSON.stringify({'flight:f1':saved}))
})
