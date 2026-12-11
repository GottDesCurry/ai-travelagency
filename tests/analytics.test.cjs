const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p){const m=new Module(p);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,p);return m.exports}
const {analyticsUrl}=load('src/lib/analytics-url.ts')

test('analytics only reports origin and path, never search details or shared trips',()=>{
 assert.equal(analyticsUrl('https://ai-travelagency.vercel.app/meine-reise#reise=eyJmbGlnaHQiOnt9fQ'),'https://ai-travelagency.vercel.app/meine-reise')
 assert.equal(analyticsUrl('https://ai-travelagency.vercel.app/?von=ZRH&nach=LIS&datum=2099-05-01'),'https://ai-travelagency.vercel.app/')
 assert.equal(analyticsUrl('https://ai-travelagency.vercel.app/fluege/zuerich-berlin'),'https://ai-travelagency.vercel.app/fluege/zuerich-berlin')
 assert.equal(analyticsUrl('/hilfe?x=1#y'),'/hilfe')
})

test('analytics is mounted once in the root layout and the privacy policy names it',()=>{
 const layout=fs.readFileSync('app/layout.tsx','utf8')
 assert.match(layout,/<SiteAnalytics\/>/)
 const component=fs.readFileSync('src/components/SiteAnalytics.tsx','utf8')
 assert.match(component,/beforeSend=\{\(event: BeforeSendEvent\) => stripEvent\(event\)\}/)
 assert.match(component,/<SpeedInsights beforeSend=/)
 const policy=fs.readFileSync('src/content/datenschutz.md','utf8')
 assert.match(policy,/Vercel Web Analytics/)
 assert.match(policy,/Speed Insights/)
 assert.doesNotMatch(policy,/Wir setzen keine Analyse- oder Werbe-Cookies\.\s*Partnerlinks/)
})
