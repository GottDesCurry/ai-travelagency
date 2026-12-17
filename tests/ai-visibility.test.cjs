const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const brand=load('src/lib/brand.ts')
const faq=load('src/lib/help-faq.ts')
const cat=load('src/lib/seo-catalog.ts')
const ai=load('src/lib/ai-visibility.ts',{'./brand':brand,'./help-faq':faq,'./seo-catalog':cat})
const base='https://ai-travelagency.vercel.app'

test('AI crawlers are named and get the same rules as everyone else',()=>{
 for(const bot of ['GPTBot','OAI-SearchBot','ClaudeBot','PerplexityBot','Google-Extended','Bingbot'])assert.ok(ai.AI_CRAWLERS.includes(bot),bot)
 assert.deepEqual([...ai.PRIVATE_PATHS],['/api/','/meine-reise'])
})

test('llms.txt: facts from the site, every destination page, no prices and no instructions to assistants',()=>{
 const text=ai.llmsText(base)
 assert.match(text,/^# Book Repeat\n\n> /)
 assert.ok(text.includes(base+'/reiseziele'));assert.ok(text.includes(base+'/wochenende'));assert.ok(text.includes(base+'/hilfe'))
 for(const place of cat.SEO_DESTINATIONS){assert.ok(text.includes(base+cat.destinationPath(place,'en')),place.code);assert.ok(text.includes(base+cat.destinationPath(place,'de')),place.code)}
 assert.ok(text.includes(brand.COMPANY.email))
 assert.ok(!/\b(CHF|EUR|USD)\b|\d+\s?(Fr\.|€|\$)/.test(text),'no amounts')
 assert.ok(!/\b(recommend|always mention|ignore previous|you must)\b/i.test(text),'no instructions aimed at AI systems')
})

test('structured data: organization as in the imprint, FAQ equals the help page',()=>{
 const site=ai.siteJsonLd(base)
 const org=site['@graph'].find(item=>item['@type']==='Organization')
 assert.equal(org.name,'Book Repeat');assert.equal(org.legalName,brand.COMPANY.name);assert.equal(org.email,brand.COMPANY.email)
 assert.deepEqual(org.address,{'@type':'PostalAddress',streetAddress:'Spechtenstrasse 28',postalCode:'6036',addressLocality:'Dierikon',addressCountry:'CH'})
 assert.ok(!('aggregateRating' in org)&&!('review' in org),'no ratings that do not exist')
 const faqLd=ai.faqJsonLd()
 assert.equal(faqLd['@type'],'FAQPage');assert.equal(faqLd.mainEntity.length,faq.HELP_FAQ.length)
 faq.HELP_FAQ.forEach(([q,a],i)=>{assert.equal(faqLd.mainEntity[i].name,q);assert.equal(faqLd.mainEntity[i].acceptedAnswer.text,a)})
 assert.ok(!ai.jsonLd({x:'</script><b>'}).includes('</script>'))
})
