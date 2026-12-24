const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts')
const fav=load('src/lib/favorites.ts',{'./flight-offers':offers}),plan=load('src/lib/itinerary.ts',{'./flight-offers':offers,'./trip-search':trip})
const my=load('src/lib/my-trip.ts',{'./favorites':fav,'./itinerary':plan,'./flight-offers':offers})
const brand=load('src/lib/brand.ts')
const ex=load('src/lib/trip-export.ts',{'./my-trip':my,'./flight-offers':offers,'./brand':brand})
const now=new Date('2099-01-01T10:00:00Z')
const flight=fav.favoriteFromFlight({id:'f1',price:120,currency:'CHF',duration:'PT2H',stops:0,departure:{iataCode:'ZRH',at:'2099-05-01T10:00:00'},arrival:{iataCode:'LIS',at:'2099-05-01T12:00:00'},airline:'TAP Air Portugal',airlineCode:'TP',returnLeg:{},bookingLink:'https://flights.booking.com/flights/ZRH.AIRPORT-LIS.AIRPORT/x/'},now)
const hotel=fav.favoriteFromHotel({id:'h1',name:'Casa do Rio, Alfama; Suites',address:'Lisboa',rating:'',price:300.5,currency:'CHF',bookingLink:'https://www.booking.com/searchresults.html?ss=Casa'},now)
const day=n=>({day:n,title:'Altstadt '+n,morning:'Spaziergang durch die Gassen der Alfama mit Aussicht auf den Tejo und einem Kaffee in einer kleinen Pastelaria',afternoon:'Museum',evening:'Fado'})
const ctx={destination:'Lissabon',date:'2099-05-01',returnDate:'2099-05-03',people:2}
let full=my.updateMyTrip(null,ctx,{flight},now);full=my.updateMyTrip(full,ctx,{hotel},now);full=my.updateMyTrip(full,ctx,{plan:{summary:'Zwei Tage',days:[day(1),day(2)],tips:[]}},now)
test('calendar file has all-day entries for flights, hotel stay and plan days, escaped and folded',()=>{
 const ics=ex.tripToIcs(full,now)
 assert.ok(ics.includes(`PRODID:-//${brand.BRAND.name}//`),'calendar names the brand from brand.ts')
 assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));assert.ok(ics.endsWith('END:VCALENDAR\r\n'))
 assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,5)
 assert.match(ics,/SUMMARY:Hinreise: ZRH → LIS und zurück/);assert.match(ics,/SUMMARY:Rückreise: LIS → ZRH/)
 assert.match(ics,/DTSTART;VALUE=DATE:20990501\r\nDTEND;VALUE=DATE:20990503\r\nSUMMARY:Hotel: Casa do Rio\\, Alfama\\; Suites/)
 assert.match(ics,/DTSTART;VALUE=DATE:20990502\r\nDTEND;VALUE=DATE:20990503\r\nSUMMARY:Lissabon Tag 2: Altstadt 2/)
 for(const line of ics.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75,line)
 const unfolded=ics.replace(/\r\n /g,'');assert.match(unfolded,/Spaziergang durch die Gassen der Alfama mit Aussicht auf den Tejo und einem Kaffee/)
 assert.match(ics,/DTSTAMP:20990101T100000Z/);assert.match(ics,/URL:https:\/\/www.booking.com\/searchresults.html\?ss=Casa/)
})
test('one-way flight gets no return entry and an empty trip gives an empty calendar',()=>{
 const oneWay=my.updateMyTrip(null,ctx,{flight:{...flight,title:'ZRH → LIS'}},now)
 assert.deepEqual(ex.tripCalendarEntries(oneWay).map(e=>e.summary),['Hinreise: ZRH → LIS'])
 assert.equal((ex.tripToIcs(my.updateMyTrip(null,ctx,{},now),now).match(/VEVENT/g)||[]).length,0)
})
test('share link round-trips the trip, including umlauts, and rejects tampered data',()=>{
 const umlaut=my.updateMyTrip(full,{...ctx},{hotel:{...hotel,title:'Hôtel Zürich Süd'}},now)
 const hash=ex.tripShareHash(umlaut);assert.match(hash,/^#reise=[A-Za-z0-9_-]+$/)
 assert.deepEqual(ex.tripFromShareHash(hash),umlaut)
 assert.equal(ex.tripFromShareHash('#reise=!!'),null);assert.equal(ex.tripFromShareHash('#other'),null);assert.equal(ex.tripFromShareHash('#reise='+'A'.repeat(200000)),null)
 const evil=Buffer.from(JSON.stringify({version:1,trip:{...umlaut,flight:{...flight,link:'javascript:alert(1)'}}})).toString('base64url')
 assert.equal(ex.tripFromShareHash('#reise='+evil),null)
})
test('shared trips keep only links to known provider sites',()=>{
 const phishing=Buffer.from(JSON.stringify({version:1,trip:{...full,flight:{...flight,link:'https://booking.com.evil.example/pay'},hotel:{...hotel,link:'https://evil.example/booking.com'}}})).toString('base64url')
 const shared=ex.tripFromShareHash('#reise='+phishing)
 assert.ok(shared);assert.equal(shared.flight.link,undefined);assert.equal(shared.hotel.link,undefined);assert.equal(shared.flight.title,flight.title)
 const ok=ex.tripFromShareHash(ex.tripShareHash(full));assert.equal(ok.flight.link,flight.link);assert.equal(ok.hotel.link,hotel.link)
 assert.equal(offers.trustedProviderLink('https://flights.booking.com/x'),'https://flights.booking.com/x');assert.equal(offers.trustedProviderLink('http://www.booking.com/'),undefined);assert.equal(offers.trustedProviderLink('https://notbooking.com/'),undefined)
 assert.equal(offers.linkHost('https://www.booking.com/a'),'booking.com')
})
test('a shared trip cannot smuggle extra calendar lines through line breaks in names',()=>{
 for(const lineBreak of ['\r','\n','\r\n']){
  const evil={...full,hotel:{...full.hotel,title:`Hotel${lineBreak}URL:https://evil.example/`}}
  const shared=ex.tripFromShareHash(ex.tripShareHash(evil))
  assert.ok(!ex.tripToIcs(shared??evil,now).split(/\r\n|\r|\n/).some(line=>line.startsWith('URL:https://evil')),JSON.stringify(lineBreak))
 }
})
