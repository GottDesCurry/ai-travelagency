const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const i=load('src/lib/i18n.ts', {'./brand':load('src/lib/brand.ts'),'./i18n-site':load('src/lib/i18n-site.ts'),'./i18n-trip':load('src/lib/i18n-trip.ts'),'./i18n-tools':load('src/lib/i18n-tools.ts'),'./i18n-planner':load('src/lib/i18n-planner.ts'),'./locales/fr':load('src/lib/locales/fr.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}),'./locales/it':load('src/lib/locales/it.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}),'./locales/es':load('src/lib/locales/es.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')})})
test('cookie choice wins, then the browser languages by preference, else German',()=>{
 assert.equal(i.pickLocale('en','nl-NL,nl;q=0.9'),'en')
 assert.equal(i.pickLocale(undefined,'nl-BE,nl;q=0.9,en;q=0.8'),'nl')
 assert.equal(i.pickLocale(undefined,'pt-BR,pt;q=0.9,en;q=0.8,de;q=0.7'),'en')
 assert.equal(i.pickLocale(undefined,'de;q=0.5,en;q=0.9'),'en')
 assert.equal(i.pickLocale('xx','pt-PT'),'de');assert.equal(i.pickLocale(undefined,null),'de');assert.equal(i.pickLocale(undefined,'*'),'de')
})
test('every language has every text, with the same placeholders',()=>{
 const keys=Object.keys(Object.fromEntries(['de','en','nl'].map(l=>[l,1])))
 const src=fs.readFileSync('src/lib/i18n.ts','utf8')
 for(const l of keys)assert.ok(i.translate(l,'search.title').length>0)
 const placeholders=(l,k)=>(i.translate(l,k).match(/\{\w+\}/g)||[]).sort().join()
 const allKeys=[...src.matchAll(/^  '([a-z]+(?:\.[A-Za-z0-9]+)?)':/gm)].map(m=>m[1]).filter((k,idx,arr)=>arr.indexOf(k)===idx)
 assert.ok(allKeys.length>100)
 for(const k of allKeys)for(const l of ['en','nl']){assert.equal(placeholders(l,k),placeholders('de',k),`${l} ${k}`)}
})
test('placeholders are filled and unknown ones stay visible',()=>{
 assert.equal(i.translate('en','flights.title',{count:3}),'Flights · 3 offers')
 assert.equal(i.translate('nl','hotels.visibleFiltered',{shown:2,filtered:4,total:9}),'2 van 4 passende (9 totaal) hotels zichtbaar')
 assert.equal(i.translate('de','flights.title'),'Flüge · {count} Angebote')
})
test('AI answers follow the requested interface language and fall back to German',()=>{
 const ai=load('src/lib/ai-language.ts',{'./i18n':i})
 assert.equal(ai.requestLocale({language:'nl'}),'nl')
 assert.equal(ai.requestLocale({language:'pt'}),'de')
 assert.equal(ai.requestLocale(null),'de')
 assert.match(ai.aiLanguage('en'),/Englisch/)
 assert.match(ai.aiLanguage('de'),/kein ß/)
})
test('French, Italian and Spanish are complete, keep every placeholder and are picked from the browser',()=>{
 const de=i.LOCALES.map(code=>code)
 assert.deepEqual(de,['de','en','fr','it','es','nl'])
 const fr=load('src/lib/locales/fr.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}).fr,it=load('src/lib/locales/it.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}).it,es=load('src/lib/locales/es.ts',{'../i18n-site':load('src/lib/i18n-site.ts'),'../i18n-planner':load('src/lib/i18n-planner.ts')}).es
 const holes=text=>(text.match(/\{\w+\}/g)||[]).sort().join(',')
 const keys=Object.keys(fr)
 for(const dict of [it,es])assert.deepEqual(Object.keys(dict).sort(),keys.slice().sort())
 for(const key of keys){const source=i.translate('de',key,{site:'{site}'});for(const [code,dict] of [['fr',fr],['it',it],['es',es]]){assert.ok(dict[key].trim()||key==='unit.clock',`${code} ${key} empty`);assert.equal(holes(dict[key]),holes(source),`${code} ${key} placeholders`)}}
 assert.equal(i.pickLocale(undefined,'fr-CH,fr;q=0.9,en;q=0.8'),'fr')
 assert.equal(i.pickLocale(undefined,'it-CH'),'it')
 assert.equal(i.pickLocale(undefined,'es-ES,es;q=0.9'),'es')
 assert.equal(i.translate('fr','search.title'),'Où veux-tu aller ?')
})
test('brand name comes from one place and fills {site} in every language',()=>{
 const brand=load('src/lib/brand.ts')
 for(const code of i.LOCALES)assert.ok(i.translate(code,'partner.disclosure').includes(brand.BRAND.name),code)
 assert.equal(brand.fillBrand('{site} · {email}'),`${brand.BRAND.name} · ${brand.COMPANY.email}`)
 for(const file of ['src/lib/i18n.ts','src/lib/i18n-tools.ts','src/lib/i18n-trip.ts','src/lib/locales/fr.ts','src/lib/locales/it.ts','src/lib/locales/es.ts','src/content/datenschutz.md','src/content/agb.md'])assert.doesNotMatch(fs.readFileSync(file,'utf8'),/Book Repeat/,file)
})
