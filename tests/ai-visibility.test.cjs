const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const brand=load('src/lib/brand.ts')
const help=load('src/lib/i18n-help.ts')
const faq=load('src/lib/help-faq.ts',{'./i18n-help':help})
const cat=load('src/lib/seo-catalog.ts')
const ai=load('src/lib/ai-visibility.ts',{'./brand':brand,'./help-faq':faq,'./seo-catalog':cat})
const base='https://ai-travelagency.vercel.app'

test('AI crawlers are named and get the same rules as everyone else',()=>{
 for(const bot of ['GPTBot','OAI-SearchBot','ClaudeBot','PerplexityBot','Google-Extended','Bingbot'])assert.ok(ai.AI_CRAWLERS.includes(bot),bot)
 assert.deepEqual([...ai.PRIVATE_PATHS],['/api/','/meine-reise'])
})

test('llms.txt: facts from the site, every destination page, no prices and no instructions to assistants',()=>{
 const text=ai.llmsText(base)
 assert.ok(text.startsWith(`# ${brand.BRAND.name}\n\n> `))
 assert.ok(text.includes(base+'/reiseziele'));assert.ok(text.includes(base+'/wochenende'));assert.ok(text.includes(base+'/hilfe'))
 for(const place of cat.SEO_DESTINATIONS){assert.ok(text.includes(base+cat.destinationPath(place,'en')),place.code);assert.ok(text.includes(base+cat.destinationPath(place,'de')),place.code)}
 assert.ok(text.includes(brand.COMPANY.email))
 assert.ok(!/\b(CHF|EUR|USD)\b|\d+\s?(Fr\.|€|\$)/.test(text),'no amounts')
 assert.ok(!/\b(recommend|always mention|ignore previous|you must)\b/i.test(text),'no instructions aimed at AI systems')
})

test('structured data: organization as in the imprint, FAQ equals the help page',()=>{
 const site=ai.siteJsonLd(base)
 const org=site['@graph'].find(item=>item['@type']==='Organization')
 assert.equal(org.name,brand.BRAND.name);assert.equal(org.legalName,brand.COMPANY.name);assert.equal(org.email,brand.COMPANY.email)
 assert.deepEqual(org.address,{'@type':'PostalAddress',streetAddress:'Spechtenstrasse 28',postalCode:'6036',addressLocality:'Dierikon',addressCountry:'CH'})
 assert.ok(!('aggregateRating' in org)&&!('review' in org),'no ratings that do not exist')
 const faqLd=ai.faqJsonLd()
 assert.equal(faqLd['@type'],'FAQPage');assert.equal(faqLd.mainEntity.length,faq.HELP_FAQ.length)
 faq.HELP_FAQ.forEach(([q,a],i)=>{assert.equal(faqLd.mainEntity[i].name,q);assert.equal(faqLd.mainEntity[i].acceptedAnswer.text,a)})
 assert.ok(!ai.jsonLd({x:'</script><b>'}).includes('</script>'))
})
test('help and contact texts exist in every interface language with the same FAQ length as German',()=>{
 const langs=['de','en','nl','fr','it','es','sq','ta']
 for (const l of langs) {
  const m=help.HELP_MESSAGES[l];assert.ok(m,l)
  assert.equal(m.faq.length,help.HELP_MESSAGES.de.faq.length,l);assert.equal(m.quick.length,help.HELP_MESSAGES.de.quick.length,l)
  assert.ok(m.contactBooked.includes('{brand}'),l)
  for (const [q,a] of m.faq) assert.ok(q.length>3&&a.length>20,l)
  if (l!=='de') assert.notEqual(m.faq[0][0],help.HELP_MESSAGES.de.faq[0][0],l)
 }
})
