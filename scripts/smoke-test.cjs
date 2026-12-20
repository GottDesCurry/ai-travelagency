// Exercise the built server without sending requests to billable providers.
const { spawn } = require('node:child_process')
const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const net = require('node:net')
// Name and contact address come from src/lib/brand.ts, so a rename needs no change here.
const brandSource = require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/lib/brand.ts'),'utf8')
const BRAND_NAME = brandSource.match(/name: '([^']+)'/)[1]
const CONTACT_EMAIL = brandSource.match(/email: '([^']+)'/)[1]
async function run() {
 const probe = net.createServer()
 await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',resolve)})
 const port=probe.address().port
 await new Promise(resolve=>probe.close(resolve))
 const env={...process.env};delete env.RAPIDAPI_KEY;delete env.OPENAI_API_KEY;delete env.DUFFEL_ACCESS_TOKEN;delete env.LITEAPI_KEY
 const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','-H','127.0.0.1','-p',String(port)],{env,stdio:['ignore','pipe','pipe']})
 let output='';child.stdout.on('data',chunk=>{output+=chunk});child.stderr.on('data',chunk=>{output+=chunk})
 const base=`http://127.0.0.1:${port}`
 try {
  let ready=false
  for(let i=0;i<80;i++) {
   if(child.exitCode!==null)throw Error('Server failed to start')
   try{const response=await fetch(base,{signal:AbortSignal.timeout(1000)});if(response.ok){ready=true;break}}catch{}
   await delay(250)
  }
  assert.ok(ready,'Server did not become ready')
  const html=await (await fetch(base)).text();assert.ok(html.includes('Erwachsene (1'));assert.ok(html.includes('Buchung und Zahlung erfolgen beim Anbieter.'));assert.ok(!html.includes('tpembars.com'),'Drive script must stay off without TRAVELPAYOUTS_DRIVE')
  for(const path of ['/meine-reise','/wochenende','/reiseziele','/hilfe','/kontakt','/impressum','/datenschutz','/agb']) {const response=await fetch(base+path);assert.equal(response.status,200,path)}
  // Every page has its own meta description, at most about 160 characters (Google cuts longer ones).
  {const descriptions=new Map();for(const path of ['/','/hilfe','/kontakt','/impressum','/datenschutz','/agb','/wochenende','/reiseziele']){const page=await (await fetch(base+path)).text();const match=page.match(/<meta name="description" content="([^"]*)"/);assert.ok(match,path+' description');assert.ok(match[1].length<=165,path+' description too long');assert.ok(!descriptions.has(match[1]),path+' repeats '+descriptions.get(match[1]));descriptions.set(match[1],path);if(path!=='/'){const canonical=page.match(/<link rel="canonical" href="([^"]*)"/);const shareUrl=page.match(/<meta property="og:url" content="([^"]*)"/);assert.ok(canonical&&canonical[1].endsWith(path),path+' canonical');assert.ok(shareUrl&&shareUrl[1].endsWith(path),path+' og:url')}}}
  const route=await fetch(base+'/fluege/zuerich-berlin');assert.equal(route.status,200);const routeHtml=await route.text();assert.ok(routeHtml.includes('Günstige Flüge Zürich–Berlin'));assert.ok(routeHtml.includes('keine zwischengespeicherten Preise'),'no invented prices without Travelpayouts');assert.ok(routeHtml.includes('rel="canonical"'))
  assert.equal((await fetch(base+'/fluege/zuerich-atlantis')).status,404)
  const fr=await fetch(base+'/fr/vols/zurich-barcelone',{headers:{cookie:'lang=de'}});assert.equal(fr.status,200);const frHtml=await fr.text();assert.ok(frHtml.includes('<html lang="fr"'),'page language wins over the saved language');assert.ok(frHtml.includes('Vols pas chers Zurich–Barcelone'));assert.ok(frHtml.includes('hrefLang="it"')||frHtml.includes('hreflang="it"'))
  for(const path of ['/it/voli/zurigo-barcellona','/en/flights/zurich-barcelona','/fr/vols','/it/voli','/en/flights'])assert.equal((await fetch(base+path)).status,200,path)
  const frMissing=await fetch(base+'/fr/vols/zuerich-berlin',{headers:{cookie:'lang=de'}});assert.equal(frMissing.status,404);assert.ok((await frMissing.text()).includes('Cette page n’existe pas'),'404 under /fr/ follows the URL language')
  assert.equal((await fetch(base+'/fluege')).status,200)
  const dest=await fetch(base+'/reisen/barcelona',{headers:{cookie:'lang=fr'}});assert.equal(dest.status,200);const destHtml=await dest.text();assert.ok(destHtml.includes('<html lang="de"'),'destination page language follows the URL');assert.ok(destHtml.includes('Reisen nach Barcelona'));assert.ok(destHtml.includes('keine zwischengespeicherten Preise'),'no invented prices without Travelpayouts');assert.ok(destHtml.includes('href="/fluege/zuerich-barcelona"'));assert.ok(destHtml.includes('hrefLang="fr"')||destHtml.includes('hreflang="fr"'))
  for(const path of ['/reisen','/fr/voyages/barcelone','/it/viaggi/barcellona','/en/travel/barcelona','/fr/voyages','/it/viaggi','/en/travel'])assert.equal((await fetch(base+path)).status,200,path)
  assert.equal((await fetch(base+'/reisen/atlantis')).status,404)
  assert.ok((await (await fetch(base+'/fluege/zuerich-barcelona')).text()).includes('href="/reisen/barcelona"'),'route page links to the destination page')
  const sitemap=await (await fetch(base+'/sitemap.xml')).text();assert.ok(sitemap.includes('/fluege/zuerich-berlin'));assert.ok(sitemap.includes('/it/voli/zurigo-berlino'));assert.ok(sitemap.includes('/reisen/barcelona'));assert.ok(sitemap.includes('/en/travel/barcelona'))
  const gsc=await fetch(base+'/google5a51d5fe0b3a2259.html');assert.equal(gsc.status,200);assert.equal(await gsc.text(),'google-site-verification: google5a51d5fe0b3a2259.html','Search Console file must stay unchanged')
  const robots=await (await fetch(base+'/robots.txt')).text();assert.ok(robots.includes('Disallow: /api/'));assert.ok(robots.includes('Sitemap:'));assert.ok(robots.includes('User-Agent: GPTBot'));assert.ok(robots.includes('User-Agent: ClaudeBot'))
  const offline=await fetch(base+'/offline.html');assert.equal(offline.status,200);assert.ok((await offline.text()).includes(`<title>Offline – ${BRAND_NAME}</title>`),'offline page for the service worker')
  for(const icon of ['/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-512.png','/icons/apple-touch-icon.png']){const res=await fetch(base+icon);assert.equal(res.status,200,icon);assert.equal(res.headers.get('content-type'),'image/png',icon)}
  const iconHtml=await (await fetch(base+'/')).text();assert.match(iconHtml,/<link rel="icon" href="\/icons\/icon-192.png"/,'tab icon')
  const og=await fetch(base+'/og-image.png');assert.equal(og.status,200);assert.equal(og.headers.get('content-type'),'image/png');assert.ok((await og.arrayBuffer()).byteLength>10000,'share picture must be drawn')
  const shareHtml=await (await fetch(base+'/fluege/zuerich-barcelona')).text();assert.match(shareHtml,/<meta property="og:image" content="[^"]+\/og-image\.png"/,'route pages keep the share picture')
  const llms=await fetch(base+'/llms.txt');assert.equal(llms.status,200);assert.ok((llms.headers.get('content-type')??'').startsWith('text/plain'));assert.ok((await llms.text()).startsWith(`# ${BRAND_NAME}`))
  const help=await (await fetch(base+'/hilfe')).text();assert.ok(help.includes('"@type":"FAQPage"'));assert.ok((await (await fetch(base)).text()).includes('"@type":"Organization"'))
  const contact=await (await fetch(base+'/kontakt')).text();assert.ok(!contact.includes('<form'));assert.ok(contact.includes(`mailto:${CONTACT_EMAIL}`))
  const home=await (await fetch(base)).text();for(const path of ['/partner','/firmeninfo'])assert.ok(!home.includes('href="'+path+'"'))
  const status=await (await fetch(base+'/api/status')).json();assert.deepEqual(status,{search:false,ai:false,testMode:false,partners:{flightPrices:false,links:false,activities:false},flightSources:{booking:false,googleFlights:false,aviasalesCached:false,duffelTest:false}})
  const go=await fetch(base+'/api/go?u='+encodeURIComponent('https://evil.example/'),{redirect:'manual'});assert.equal(go.status,400)
  const plainGo=await fetch(base+'/api/go?u='+encodeURIComponent('https://www.booking.com/searchresults.html?ss=Berlin'),{redirect:'manual'});assert.equal(plainGo.status,302);assert.equal(plainGo.headers.get('location'),'https://www.booking.com/searchresults.html?ss=Berlin')
  const extraGo=await fetch(base+'/api/go?u='+encodeURIComponent('https://www.economybookings.com/'),{redirect:'manual'});assert.equal(extraGo.status,302);assert.equal(extraGo.headers.get('location'),'https://www.economybookings.com/')
  const plan=await fetch(base+'/api/itinerary',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({destination:'Berlin',date:'2099-01-01',returnDate:'2099-01-03',people:1,interests:[]})});assert.equal(plan.status,503)
  const badPlan=await fetch(base+'/api/itinerary',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(badPlan.status,400)
  const weekend=await (await fetch(base+'/api/weekends?origin=ZRH&budget=200')).json();assert.equal(weekend.configured,false,'no weekend prices without Travelpayouts');assert.deepEqual(weekend.trips,[]);assert.equal(weekend.weekends.length,8)
  assert.equal((await fetch(base+'/api/weekends?origin=Z')).status,400)
  const cases=[
   ['/api/flights?origin=ZRH&destination=BER&date=2099-01-01',503],
   ['/api/flights?origin=invalid&destination=BER&date=2099-01-01',400],
   ['/api/search-flights?from=ZRH&to=BER&departure=2099-01-01',503],
   ['/api/hotels-location?name=Berlin',503],
   ['/api/hotels-location?name=',400],
   ['/api/flights-booking',503,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({origin:'ZRH',destination:'BER',date:'2099-01-01',adults:4})}],
   ['/api/flights-booking',400,{method:'POST',headers:{'Content-Type':'application/json'},body:'not json'}],
   ['/api/ai-correct-city',400,{method:'POST',headers:{'Content-Type':'application/json'},body:'null'}],
   ['/api/ai-correct-city',503,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:'Berlin'})}],
   ['/api/parse-trip',503,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:'Berlin'})}]
  ]
  for(const [path,status,options] of cases){
   const result=await fetch(base+path,{...options,signal:AbortSignal.timeout(5000)});assert.equal(result.status,status,path);assert.ok(result.headers.get('content-type')?.includes('application/json'),path);await result.json()
  }
  console.log(`Production smoke passed: page + ${cases.length} API cases; provider credentials removed.`)
 } catch(error) { console.error(output);throw error }
 finally {child.kill('SIGTERM');await Promise.race([new Promise(resolve=>child.once('exit',resolve)),delay(3000)]);if(child.exitCode===null)child.kill('SIGKILL')}
}
run().catch(error=>{console.error(error.message);process.exitCode=1})
