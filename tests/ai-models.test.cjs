const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p){const m=new Module(p);m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,p);return m.exports}

// OpenAI shuts gpt-4o and gpt-4o-mini down on 14.01.2027; a request to them then fails and
// every AI feature would silently fall back or show an error.
const RETIRED=/^(gpt-4o|gpt-4o-mini|gpt-4|gpt-3\.5)/
const ROUTES=['pages/api/ai.ts','pages/api/ai-correct-city.ts','app/api/parse-trip/route.ts','app/api/advisor/route.ts','app/api/trip-compose/route.ts','app/api/trip-ideas/route.ts','app/api/itinerary/route.ts']

test('no AI feature uses a model that OpenAI retires',()=>{
  const {AI_MODELS,AI_REASONING}=load('src/lib/ai-models.ts')
  for(const [task,model] of Object.entries(AI_MODELS)) assert.ok(!RETIRED.test(model),`${task} uses retired ${model}`)
  for(const task of Object.keys(AI_MODELS)) assert.ok(['none','low'].includes(AI_REASONING[task]),`${task} has a reasoning effort`)
})

test('every AI route sends the parameters reasoning models accept',()=>{
  for(const file of ROUTES){
    const source=fs.readFileSync(file,'utf8')
    // Reasoning models reject max_tokens; without reasoning_effort they would spend the answer length on hidden reasoning.
    assert.ok(!/\bmax_tokens\s*:/.test(source),`${file} still sends max_tokens`)
    assert.match(source,/max_completion_tokens:/,`${file} limits the answer length`)
    const effort=source.match(/reasoning_effort: AI_REASONING\.(\w+)/)
    assert.ok(effort,`${file} sends the task's reasoning effort`)
    const {AI_REASONING}=load('src/lib/ai-models.ts')
    // Reasoning models reject temperature unless reasoning is off; with reasoning the answer needs headroom.
    if(AI_REASONING[effort[1]]!=='none'){
      assert.ok(!/\btemperature\s*:/.test(source),`${file} sends temperature with reasoning`)
      assert.match(source,/max_completion_tokens: \d+ \+ REASONING_HEADROOM/,`${file} leaves room for reasoning tokens`)
    }
  }
})
