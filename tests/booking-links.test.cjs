const test = require('node:test'), assert = require('node:assert/strict'), ts = require('typescript'), fs = require('node:fs'), Module = require('node:module')
const {renderToStaticMarkup} = require('react-dom/server')
const React = require('react')
function load(path, dependencies = {}) {
 const m = new Module(path); m.require = name => dependencies[name] || (name.endsWith('/rate-limit') ? require('./helpers/rate-limit.cjs') : require(name))
 m._compile(ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX } }).outputText, path)
 return m.exports
}
const offers = load('src/lib/flight-offers.ts')
const i18n = load('src/lib/i18n.ts', {'./brand':load('src/lib/brand.ts'),'./i18n-site':load('src/lib/i18n-site.ts'),'./i18n-trip':load('src/lib/i18n-trip.ts'),'./i18n-tools':load('src/lib/i18n-tools.ts'),'./i18n-planner':load('src/lib/i18n-planner.ts'),'./locales/fr':load('src/lib/locales/fr.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}),'./locales/it':load('src/lib/locales/it.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}),'./locales/sq':load('src/lib/locales/sq.ts'),'./locales/ta':load('src/lib/locales/ta.ts'),'./locales/es':load('src/lib/locales/es.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')})})
const I18n = load('src/components/I18nProvider.tsx', {'@/lib/i18n':i18n,'@/lib/seo-catalog':load('src/lib/seo-catalog.ts'),'next/navigation':{useRouter:()=>({refresh(){},push(){}}),usePathname:()=>'/'}})
const affiliate = load('src/lib/affiliate.ts')
const partnerLinks = load('src/components/usePartnerLinks.ts', {'@/lib/affiliate':affiliate,'@/lib/flight-offers':offers})
const BookingLink = load('src/components/BookingLink.tsx', {'@/lib/flight-offers':offers,'./I18nProvider':I18n,'./usePartnerLinks':partnerLinks}).default
const FavoriteButton = load('src/components/FavoriteButton.tsx', {'./I18nProvider':I18n}).default
const FlightCard = load('src/components/FlightCard.tsx', {'./BookingLink':BookingLink,'./FavoriteButton':FavoriteButton,'next/image':()=>null,'@/lib/flight-offers':offers,'./I18nProvider':I18n,'@/lib/affiliate':affiliate}).default
const HotelCard = load('src/components/HotelCard.tsx', {'./BookingLink':BookingLink,'./FavoriteButton':FavoriteButton,'./FlightCard':{},'next/image':()=>null,'./I18nProvider':I18n,'@/lib/i18n':i18n,'@/lib/hotel-offers':load('src/lib/hotel-offers.ts',{'./flight-offers':offers})}).default
const flight={id:'1',price:120,currency:'CHF',duration:'PT2H',stops:0,departure:{iataCode:'ZRH',at:'2026-12-01T10:00:00'},arrival:{iataCode:'BER',at:'2026-12-01T12:00:00'},airline:'LX',airlineCode:'LX'}
test('both result cards preserve the provider target and secure new-tab attributes',()=>{
 const target='https://example.com/offer?id=123&adults=4'
 for(const [Card,data,key] of [[FlightCard,flight,'flight'],[HotelCard,{id:'h',name:'Hotel',address:'Berlin',rating:'Gut',price:500,currency:'EUR'},'hotel']]){
 const html=renderToStaticMarkup(React.createElement(Card,{[key]:{...data,bookingLink:target}}))
 assert.match(html,/href="https:\/\/example.com\/offer\?id=123&amp;adults=4"/)
 assert.match(html,/target="_blank"/);assert.match(html,/rel="noopener noreferrer"/)
 assert.match(html,/Buchung beim Anbieter/)
 }
})
test('missing and unsafe links produce no clickable booking action',()=>{
 for(const url of [undefined,'','javascript:alert(1)','http://example.com','https://user:pass@example.com']){
 const html=renderToStaticMarkup(React.createElement(BookingLink,{url,label:'Zum Angebot'}))
 assert.doesNotMatch(html,/<a\b/);assert.match(html,/keinen gültigen Buchungslink/)
 }
})
test('flight card renders the return direction and every connecting segment',()=>{
 const leg={duration:'PT4H',stops:1,departure:{iataCode:'BER',at:'2026-12-05T10:00:00'},arrival:{iataCode:'ZRH',at:'2026-12-05T14:00:00'},airline:'LX',airlineCode:'LX',segments:[{departure:{iataCode:'BER',at:'2026-12-05T10:00:00'},arrival:{iataCode:'FRA',at:'2026-12-05T11:00:00'},airlineCode:'LX'},{departure:{iataCode:'FRA',at:'2026-12-05T12:00:00'},arrival:{iataCode:'ZRH',at:'2026-12-05T14:00:00'},airlineCode:'LH'}]}
 const html=renderToStaticMarkup(React.createElement(FlightCard,{flight:{...flight,returnLeg:leg}}))
 assert.match(html,/Hinflug: ZRH → BER/);assert.match(html,/Rückflug: BER → ZRH/);assert.match(html,/BER → FRA/);assert.match(html,/FRA → ZRH/);assert.match(html,/Gesamtpreis Hin- und Rückflug/)
 assert.match(html,/1 Stopp · FRA/);assert.match(html,/4 Std\./);assert.match(html,/class="airline-logo airline-fallback"/)
 const withLogo=renderToStaticMarkup(React.createElement(FlightCard,{flight:{...flight,outboundLeg:{...leg,departure:{iataCode:'ZRH',at:'2026-12-05T23:00:00'},arrival:{iataCode:'BER',at:'2026-12-06T01:00:00'},airlineLogo:'https://r-xx.bstatic.com/data/airlines_logo/LX.png'}}}))
 assert.match(withLogo,/<sup[^>]*>\+1<\/sup>/)
})

test('the favorite heart is optional and announces its state',()=>{
 assert.ok(!renderToStaticMarkup(React.createElement(FlightCard,{flight})).includes('favorite-button'))
 const off=renderToStaticMarkup(React.createElement(FlightCard,{flight,favorite:{saved:false,onToggle(){}}}))
 assert.match(off,/aria-pressed="false"/);assert.match(off,/aria-label="Flug ZRH nach BER[^"]*merken"/)
 const on=renderToStaticMarkup(React.createElement(HotelCard,{hotel:{id:'h',name:'Hotel Mitte',address:'Berlin',rating:'',price:null,currency:'EUR'},favorite:{saved:true,onToggle(){}}}))
 assert.match(on,/aria-pressed="true"/);assert.match(on,/Hotel Hotel Mitte von der Merkliste entfernen/)
})
test('hotel card shows provider stars, review score and count without inventing missing ones',()=>{
 const html=renderToStaticMarkup(React.createElement(HotelCard,{hotel:{id:'h',name:'Hotel Adlon',address:'Mitte',rating:'Hervorragend (9.1/10)',price:500,currency:'CHF',stars:5,reviewScore:9.1,reviewCount:2345,bookingLink:'https://www.booking.com/x'}}))
 assert.match(html,/aria-label="5 Sterne"/);assert.match(html,/>9\.1</);assert.match(html,/Hervorragend · 2(&#x27;|’|')345 Bewertungen/)
 const bare=renderToStaticMarkup(React.createElement(HotelCard,{hotel:{id:'h',name:'Hotel X',address:'',rating:'',price:null,currency:'CHF'}}))
 assert.doesNotMatch(bare,/Sterne|review-badge|Bewertungen/);assert.match(bare,/Preis beim Anbieter/)
})
