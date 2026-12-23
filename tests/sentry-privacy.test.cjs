const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p){const m=new Module(p);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,p);return m.exports}
const {stripUrl,scrubEvent,scrubBreadcrumb,scrubSpan,sentryDataCollection,sentryEnvironment}=load('src/lib/sentry-privacy.ts')

test('URLs lose search details, shared trips and API keys',()=>{
 assert.equal(stripUrl('https://ai-travelagency.vercel.app/meine-reise#reise=eyJmbGlnaHQiOnt9fQ'),'https://ai-travelagency.vercel.app/meine-reise')
 assert.equal(stripUrl('https://serpapi.com/search.json?engine=google_flights&api_key=secret'),'https://serpapi.com/search.json')
 assert.equal(stripUrl('/api/hotels?city=Rom'),'/api/hotels')
})

test('error events carry no user, cookies, bodies or query strings',()=>{
 const event=scrubEvent({
  user:{ip_address:'203.0.113.7',id:'x'},
  request:{url:'https://ai-travelagency.vercel.app/?von=ZRH&nach=LIS#reise=abc',query_string:'von=ZRH',cookies:{lang:'de'},data:'{"prompt":"Ferien mit Anna"}',env:{REMOTE_ADDR:'203.0.113.7'},headers:{'User-Agent':'Test','Cookie':'lang=de','X-Forwarded-For':'203.0.113.7','Content-Type':'application/json'}},
  breadcrumbs:[{category:'navigation',data:{from:'/?von=ZRH',to:'/meine-reise#reise=abc'}},{category:'fetch',data:{url:'/api/flights?from=ZRH','http.query':'from=ZRH',method:'GET'}}],
 })
 assert.equal(event.user,undefined)
 assert.equal(event.request.url,'https://ai-travelagency.vercel.app/')
 for(const key of ['query_string','cookies','data','env'])assert.equal(event.request[key],undefined,key)
 assert.deepEqual(event.request.headers,{'User-Agent':'Test','Content-Type':'application/json'})
 assert.deepEqual(event.breadcrumbs[0].data,{from:'/',to:'/meine-reise'})
 assert.deepEqual(event.breadcrumbs[1].data,{url:'/api/flights',method:'GET'})
})

test('breadcrumb messages and span names lose query strings',()=>{
 assert.equal(scrubBreadcrumb({category:'navigation',message:'/?q=Rom'}).message,'/')
 assert.equal(scrubBreadcrumb({category:'console',message:'see ?x'}).message,'see ?x')
 const span=scrubSpan({name:'GET https://serpapi.com/search.json?api_key=secret',attributes:{'url.full':'https://serpapi.com/search.json?api_key=secret','url.query':'api_key=secret','http.response.status_code':200,'http.url':{value:'https://x.test/a?b=1',type:'string'}}})
 assert.equal(span.name,'GET https://serpapi.com/search.json')
 assert.deepEqual(span.attributes,{'url.full':'https://serpapi.com/search.json','http.response.status_code':200,'http.url':{value:'https://x.test/a',type:'string'}})
})

test('SDK collects no personal data and no AI prompts',()=>{
 assert.equal(sentryDataCollection.userInfo,false)
 assert.equal(sentryDataCollection.cookies,false)
 assert.equal(sentryDataCollection.urlQueryParams,false)
 assert.deepEqual(sentryDataCollection.httpBodies,[])
 assert.deepEqual(sentryDataCollection.genAI,{inputs:false,outputs:false})
 assert.equal(sentryDataCollection.stackFrameVariables,false)
 assert.equal(sentryEnvironment('preview','production'),'preview')
 assert.equal(sentryEnvironment(undefined,'production'),'production')
})

test('every runtime uses the privacy rules, the browser uses the tunnel and no replay',()=>{
 for(const file of ['instrumentation-client.ts','sentry.server.config.ts','sentry.edge.config.ts']){
  const source=fs.readFileSync(file,'utf8')
  for(const part of ['dataCollection: sentryDataCollection','beforeSend: event => scrubEvent(event)','beforeBreadcrumb:','beforeSendSpan:','enabled: Boolean('])assert.ok(source.includes(part),`${file}: ${part}`)
  assert.doesNotMatch(source,/replayIntegration|feedbackIntegration|sendDefaultPii/)
 }
 const client=fs.readFileSync('instrumentation-client.ts','utf8')
 assert.match(client,/tunnel: true/)
 assert.match(client,/credentials: 'omit'/)
 assert.match(fs.readFileSync('sentry.server.config.ts','utf8'),/serveTunnelIntegration\(\)/)
 assert.doesNotMatch(fs.readFileSync('next.config.ts','utf8'),/NEXT_PUBLIC_SENTRY|sentry\.io/)
 const policy=fs.readFileSync('src/content/datenschutz.md','utf8')
 assert.match(policy,/Sentry/)
 assert.match(policy,/Functional Software/)
})
