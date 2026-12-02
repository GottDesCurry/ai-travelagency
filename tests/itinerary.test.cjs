const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,p);return m.exports}
const offers=load('src/lib/flight-offers.ts'),trip=load('src/lib/trip-search.ts'),plan=load('src/lib/itinerary.ts',{'./flight-offers':offers,'./trip-search':trip})
const request={destination:'Lissabon',date:'2099-05-01',returnDate:'2099-05-03',people:2,interests:['Essen','Hacking','Kultur']}
test('plan requests are validated and only known interests pass',()=>{
 const ok=plan.validatePlanRequest(request)
 assert.equal(ok.ok,true);assert.equal(ok.trip.days,3);assert.deepEqual(ok.trip.interests,['Kultur','Essen'])
 for(const change of [{returnDate:''},{returnDate:'2099-05-01'},{returnDate:'2099-05-20'},{destination:''},{destination:'x'.repeat(101)},{people:0},{people:'2'},{date:'2000-01-01'}])assert.equal(plan.validatePlanRequest({...request,...change}).ok,false,JSON.stringify(change))
})
const day=n=>({day:n,title:'Tag '+n,morning:'Altstadt',afternoon:'Museum',evening:'Essen am Fluss'})
test('only complete plans without links are accepted',()=>{
 const good={summary:'Drei Tage Lissabon.',days:[day(1),day(2),day(3)],tips:['Bequeme Schuhe']}
 assert.deepEqual(plan.readItinerary(good,3),good)
 assert.equal(plan.isItinerary(good,3),true);assert.equal(plan.isItinerary(good,4),false);assert.equal(plan.planDays('2099-05-01','2099-05-03'),3)
 assert.equal(plan.readItinerary(good,2),null)
 assert.equal(plan.readItinerary({...good,days:[day(1),day(3),day(2)]},3),null)
 assert.equal(plan.readItinerary({...good,days:[day(1),{...day(2),evening:''},day(3)]},3),null)
 assert.equal(plan.readItinerary({...good,tips:['Buche unter https://example.com']},3),null)
 assert.equal(plan.readItinerary({...good,days:[day(1),{...day(2),morning:'www.tickets.example'},day(3)]},3),null)
 assert.equal(plan.readItinerary({...good,tips:Array(7).fill('x')},3),null)
 assert.equal(plan.readItinerary(null,3),null)
})
