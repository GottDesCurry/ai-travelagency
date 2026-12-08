const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p,deps={}){const m=new Module(p);m.require=name=>deps[name]||require(name);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,p);return m.exports}
const f=load('src/lib/hotel-filters.ts')
const h=(id,price,stars,reviewScore)=>({id,name:id,address:'',rating:'',price,currency:'CHF',...(stars?{stars}:{}),...(reviewScore?{reviewScore}:{})})
const all=[h('a',95,3,7.2),h('b',180,4,8.6),h('c',420,5,9.3),h('d',null,undefined,undefined)]
test('filters by minimum stars, minimum guest score and maximum price; unknown values are hidden while a filter is on',()=>{
 const none=f.NO_HOTEL_FILTERS
 assert.equal(f.filterHotels(all,none).length,4)
 assert.deepEqual(f.filterHotels(all,{...none,minStars:4}).map(x=>x.id),['b','c'])
 assert.deepEqual(f.filterHotels(all,{...none,minScore:9}).map(x=>x.id),['c'])
 assert.deepEqual(f.filterHotels(all,{...none,maxPrice:180}).map(x=>x.id),['a','b'])
 assert.deepEqual(f.filterHotels(all,{minStars:4,minScore:8,maxPrice:200}).map(x=>x.id),['b'])
 assert.equal(f.countWith(all,{...none,maxPrice:200},{minStars:3}),2)
})
test('price slider bounds are rounded to tens and need two different prices',()=>{
 assert.deepEqual(f.priceBounds(all),{min:90,max:420})
 assert.equal(f.priceBounds([h('x',100)]),null);assert.equal(f.priceBounds([h('x',100),h('y',100)]),null)
})
