const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const aviasalesItinerary=load('src/lib/aviasales-itinerary.ts')
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),affiliate=load('src/lib/affiliate.ts')
const itinerary=load('src/lib/itinerary.ts',{'./flight-offers':offers,'./trip-search':trip})
const advisor=load('src/lib/advisor.ts',{'./flight-offers':offers})
const planner=load('src/lib/trip-planner.ts',{'./flight-offers':offers,'./advisor':advisor,'./itinerary':itinerary,'./trip-search':trip,'./affiliate':affiliate})
const fallback=load('src/lib/trip-fallback.ts',{'./aviasales-itinerary':aviasalesItinerary,'./flight-offers':offers,'./affiliate':affiliate,'./trip-planner':planner})
const {monthTripFromWish}=load('src/lib/month-dates.ts',{'./trip-fallback':fallback,'./trip-planner':planner})
// 2026-12-17 is a Thursday. 7 May 2027 is the first Friday of May 2027.

test('the start page example «Barcelona im Mai, 4 Nächte» gets real dates in every language',()=>{
  for(const wish of ['Barcelona im Mai, 4 Nächte, 2 Erwachsene','Barcelona in May, 4 nights, 2 adults','Barcelone en mai, 4 nuits, 2 adultes','Barcellona a maggio, 4 notti, 2 adulti','Barcelona en mayo, 4 noches, 2 adultos','Barcelona in mei, 4 nachten, 2 volwassenen'])
    assert.deepEqual(monthTripFromWish(wish,'2026-12-17'),{date:'2027-05-07',returnDate:'2027-05-11',nights:4,nightsFromWish:true},wish)
})

test('without a length the trip is 3 nights and says so',()=>{
  assert.deepEqual(monthTripFromWish('Lissabon im März','2026-12-17'),{date:'2027-03-05',returnDate:'2027-03-08',nights:3,nightsFromWish:false})
  assert.equal(monthTripFromWish('Rom, 5 Tage im Februar','2026-12-17').nights,4)
})

test('the current month starts tomorrow at the earliest, or moves to next year',()=>{
  assert.equal(monthTripFromWish('Wien im Dezember','2026-12-01').date,'2026-12-04')
  assert.equal(monthTripFromWish('Wien im Dezember','2026-12-17').date,'2026-12-18')
  assert.equal(monthTripFromWish('Wien im Dezember','2026-12-26').date,'2027-12-03')
  assert.equal(monthTripFromWish('Wien im Dezember','2026-12-18').date,'2026-12-25','Friday today → next Friday')
})

test('no month, or English «may» as a verb, gives nothing',()=>{
  assert.equal(monthTripFromWish('Barcelona, 4 Nächte','2026-12-17'),null)
  assert.equal(monthTripFromWish('I may fly to Rome with 2 adults','2026-12-17'),null)
  assert.equal(monthTripFromWish('Rome in May','2026-12-17').date,'2027-05-07')
})

test('part of the month: «Ende Februar» searches a late Friday, «Mitte» a middle one',()=>{
  // February 2027: Fridays 5, 12, 19, 26.
  assert.equal(monthTripFromWish('Lissabon Ende Februar, 4 Nächte','2026-12-17').date,'2027-02-26')
  assert.equal(monthTripFromWish('Rome mid February','2026-12-17').date,'2027-02-12')
  assert.equal(monthTripFromWish('Anfang Februar nach Rom','2026-12-17').date,'2027-02-05')
  assert.equal(monthTripFromWish('Rom im Februar','2026-12-17').date,'2027-02-05')
})
