const test = require('node:test'), assert = require('node:assert/strict')
const fs = require('node:fs'), ts = require('typescript'), Module = require('node:module')
const path = 'src/lib/city-lookup.ts'
const m = new Module(path)
const deps = { '../data/iata-codes.json': require('../src/data/iata-codes.json'), '../data/city-translations.json': require('../src/data/city-translations.json') }
m.require = name => deps[name] || require(name)
m._compile(ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, resolveJsonModule: true } }).outputText, path)
const { resolveCity, airportCode, hotelCityName, unresolvedCityMessage, airports, countryOf } = m.exports

test('known cities, German names, accents and codes resolve without AI', () => {
 for (const [input, code] of [['Zürich', 'ZRH'], ['zurich', 'ZRH'], ['Zuerich', 'ZRH'], ['ZRH', 'ZRH'], ['zrh', 'ZRH'], ['Malaga', 'AGP'], ['Málaga', 'AGP'], ['München', 'MUC'], ['Munich', 'MUC'], ['Lisbon', 'LIS'], ['Lissabon', 'LIS'], ['Genf', 'GVA'], [' Berlin ', 'BER'], ['Rom', 'ROM']]) {
  assert.equal(airportCode(resolveCity(input)), code, input)
 }
})
test('misspellings are not guessed locally (they go to the AI correction)', () => {
 for (const input of ['Zurick', 'Malagga', 'Lissabonn', 'Münchn', 'a', 'Ber lin x']) assert.equal(resolveCity(input).kind, 'unknown', input)
})
test('unknown 3-letter input is passed on as an IATA code, as before', () => {
 assert.deepEqual(resolveCity('pmo'), { kind: 'found', code: 'PMO', city: 'Palermo' })
 assert.deepEqual(resolveCity('XYZ'), { kind: 'code', code: 'XYZ' })
})
test('hotel search receives English provider names', () => {
 assert.equal(hotelCityName('Zürich'), 'Zurich'); assert.equal(hotelCityName('LIS'), 'Lisbon'); assert.equal(hotelCityName('Malaga'), 'Malaga'); assert.equal(hotelCityName('Kleinstadt'), 'Kleinstadt')
})
test('airport data is unique and well-formed', () => {
 const codes = airports.map(a => a.code)
 assert.equal(new Set(codes).size, codes.length)
 for (const a of airports) { assert.match(a.code, /^[A-Z]{3}$/); assert.ok(a.city && a.country && a.airport) }
})
test('unclear input gets an understandable message', () => {
 assert.match(unresolvedCityMessage('Reiseziel', 'Atlantis', { kind: 'unknown' }), /nicht erkannt.*Flughafencode/)
 assert.match(unresolvedCityMessage('Reiseziel', 'X', { kind: 'ambiguous', options: [airports[0], airports[1]] }), /mehrdeutig/)
})

test('country of a clearly resolved city or code, never guessed', () => {
  assert.equal(countryOf('BER'), 'Germany')
  assert.equal(countryOf('Zürich'), 'Switzerland')
  assert.equal(countryOf('Zurick'), null)
  assert.equal(countryOf('XQZ'), null)
})

test('country names follow the page language, every airport country has a code',()=>{
 const ts=require('typescript'),fs=require('node:fs'),Module=require('node:module')
 const m=new Module('src/lib/country-codes.ts');m._compile(ts.transpileModule(fs.readFileSync('src/lib/country-codes.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,'src/lib/country-codes.ts')
 const {localCountryName,countryCode}=m.exports
 assert.equal(localCountryName('Spain','de-CH'),'Spanien')
 assert.equal(localCountryName('Egypt','fr-CH'),'Égypte')
 assert.equal(localCountryName('Atlantis','de-CH'),'Atlantis')
 const data=require('../src/data/iata-codes.json')
 for(const item of Array.isArray(data)?data:Object.values(data)) assert.ok(countryCode(item.country),item.country)
})
test('stored city names are shown in the interface language', () => {
 const load = (file, deps) => { const mod = new Module(file); mod.require = name => deps[name] || require(name); mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText, file); return mod.exports }
 const names = load('src/lib/city-names.ts', {})
 const { displayCity } = load('src/lib/display-city.ts', { './city-lookup': m.exports, './city-names': names })
 assert.equal(displayCity('Rome', 'de'), 'Rom'); assert.equal(displayCity('Rome', 'it'), 'Roma'); assert.equal(displayCity('Rome', 'en'), 'Rome')
 assert.equal(displayCity('Lisbon', 'de'), 'Lissabon'); assert.equal(displayCity('Berlin', 'fr'), 'Berlin'); assert.equal(displayCity('Kleinstadt', 'de'), 'Kleinstadt')
})
