const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
function load(p){const m=new Module(p);m.require=require;m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,p);return m.exports}
const errors=load('src/lib/provider-errors.ts')
test('provider failures keep the upstream status for server logs only',()=>{
 const quota=errors.providerFailure({response:{status:429,data:{message:'You have exceeded the MONTHLY quota'}}},'Flug')
 assert.equal(quota.code,'PROVIDER_RATE_LIMITED');assert.equal(quota.upstream,'HTTP 429');assert.ok(!quota.message.includes('MONTHLY'))
 assert.equal(errors.providerFailure({response:{status:403}},'Hotel').upstream,'HTTP 403')
 assert.equal(errors.providerFailure({code:'ECONNABORTED'},'Hotel').upstream,'ECONNABORTED')
})
test('AI failures distinguish quota, invalid key and unavailable model',()=>{
 assert.equal(errors.aiInputFailure({status:429,code:'insufficient_quota'}).code,'AI_QUOTA_UNAVAILABLE')
 assert.equal(errors.aiInputFailure({status:401,code:'invalid_api_key'}).code,'AI_KEY_INVALID')
 const model=errors.aiInputFailure({status:404,code:'model_not_found'});assert.equal(model.code,'AI_MODEL_UNAVAILABLE');assert.equal(model.upstream,'HTTP 404 model_not_found')
 assert.equal(errors.aiInputFailure(new SyntaxError('Unexpected token')).code,'AI_INVALID_RESPONSE')
})
