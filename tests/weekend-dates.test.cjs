const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p){const m=new Module(p);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,p);return m.exports}
const {weekendFromWish}=load('src/lib/weekend-dates.ts')
// 2026-12-15 is a Tuesday, 18 Friday, 19 Saturday, 20 Sunday.
const dates=(date,returnDate)=>({kind:'dates',dates:{date,returnDate}})

test('«dieses Wochenende» is the coming Friday to Sunday in every UI language',()=>{
  for(const wish of ['dieses Wochenende nach Berlin','am Wochenende nach Rom','this weekend to Paris','ce week-end à Lyon','questo fine settimana a Milano','este fin de semana a Madrid','dit weekend naar Gent'])
    assert.deepEqual(weekendFromWish(wish,'2026-12-15'),dates('2026-12-18','2026-12-20'),wish)
})

test('«nächstes Wochenende» from Monday to Thursday offers both weekends',()=>{
  const choice={kind:'choice',thisWeekend:{date:'2026-12-18',returnDate:'2026-12-20'},nextWeekend:{date:'2026-12-25',returnDate:'2026-12-27'}}
  for(const wish of ['nächstes wochenende nach berlin, nur ich','Kommendes Wochenende Wien','next weekend to London','le week-end prochain à Nice','il prossimo fine settimana a Roma','el próximo fin de semana a Sevilla','volgend weekend naar Amsterdam'])
    assert.deepEqual(weekendFromWish(wish,'2026-12-15'),choice,wish)
  assert.equal(weekendFromWish('nächstes Wochenende','2026-12-17').kind,'choice','Thursday')
})

test('from Friday to Sunday «nächstes Wochenende» is clear',()=>{
  assert.deepEqual(weekendFromWish('nächstes Wochenende','2026-12-18'),dates('2026-12-25','2026-12-27'),'Friday → following')
  assert.deepEqual(weekendFromWish('next weekend','2026-12-19'),dates('2026-12-25','2026-12-27'),'Saturday → following')
  assert.deepEqual(weekendFromWish('nächstes Wochenende','2026-12-20'),dates('2026-12-25','2026-12-27'),'Sunday → coming')
  assert.deepEqual(weekendFromWish('dieses Wochenende','2026-12-19'),dates('2026-12-19','2026-12-20'),'Saturday: this weekend starts today')
  assert.deepEqual(weekendFromWish('dieses Wochenende','2026-12-20'),dates('2026-12-25','2026-12-27'),'Sunday: the next one')
})

test('other wishes and «übernächstes» stay with the AI; month ends roll over',()=>{
  assert.equal(weekendFromWish('am 14. März nach Lissabon','2026-12-15'),null)
  assert.equal(weekendFromWish('übernächstes Wochenende nach Prag','2026-12-15'),null)
  assert.equal(weekendFromWish('Wochenendtrip nach Rom','2026-12-15'),null)
  assert.deepEqual(weekendFromWish('dieses Wochenende','2026-12-29'),dates('2027-01-01','2027-01-03'))
})
