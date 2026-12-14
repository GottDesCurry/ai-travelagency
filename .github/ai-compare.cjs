// Temporary: sends the same requests to the old (gpt-4o) and new (gpt-6-luna) build and prints both answers.
const [oldBase,newBase]=process.argv.slice(2)
const leg=(f,t,at,arr)=>({iataCode:f,at}),
 offer=(id,price,stops,dur,dep,arr,airline)=>({id,price,currency:'CHF',duration:dur,stops,departure:{iataCode:'ZRH',at:dep},arrival:{iataCode:'LIS',at:arr},airline,airlineCode:airline.slice(0,2).toUpperCase()})
const flights=[offer('a1',189,1,'PT6H40M','2027-03-12T06:00:00','2027-03-12T11:40:00','Lufthansa'),offer('a2',142,2,'PT11H05M','2027-03-12T05:30:00','2027-03-12T15:35:00','Vueling'),offer('a3',214,0,'PT2H55M','2027-03-12T09:20:00','2027-03-12T11:15:00','Swiss'),offer('a4',176,0,'PT3H00M','2027-03-12T17:00:00','2027-03-12T19:00:00','TAP Air Portugal'),offer('a5',158,1,'PT8H10M','2027-03-12T13:00:00','2027-03-12T20:10:00','Iberia')]
const compose={wish:'Entspannter Städtetrip mit gutem Essen, nicht zu teuer',budget:500,people:2,nights:4,
 flights:[{id:'x1',price:430,currency:'CHF',stops:0,airline:'Swiss',duration:'2 h 55 min',departureAt:'2027-03-12T09:20',returnAt:'2027-03-16T12:30',returnDuration:'2 h 50 min'},{id:'x2',price:298,currency:'CHF',stops:3,airline:'Vueling',duration:'11 h 05 min',departureAt:'2027-03-12T05:30',returnAt:'2027-03-16T06:10',returnDuration:'9 h 40 min'},{id:'x3',price:352,currency:'CHF',stops:0,airline:'TAP Air Portugal',duration:'3 h 00 min',departureAt:'2027-03-12T17:00',returnAt:'2027-03-16T19:45',returnDuration:'2 h 55 min'}],
 hotels:[{id:'h1',name:'Hotel Alfama Patio',price:420,currency:'CHF',stars:3,reviewScore:8.9,reviewCount:1840},{id:'h2',name:'Lisbon Budget Inn',price:260,currency:'CHF',stars:2,reviewScore:6.4,reviewCount:310},{id:'h3',name:'Palácio Grand Luxe',price:1450,currency:'CHF',stars:5,reviewScore:9.3,reviewCount:900}],tours:[]}
const cases=[
 ['parse-trip','/api/parse-trip',{prompt:'Ich und drei Freunde wollen am 14. März von Zürich nach Lissabon und am 18. März zurück'}],
 ['parse-trip','/api/parse-trip',{prompt:'nächstes wochenende nach berlin, nur ich'}],
 ['parse-trip','/api/parse-trip',{prompt:'Barcelna im Mai, eine Woche, ab Basel, zu zweit'}],
 ['parse-trip','/api/parse-trip',{prompt:'Flug von Genf nach London am 30. Februar'}],
 ['city','/api/ai-correct-city',{input:'Barcelna'}],
 ['city','/api/ai-correct-city',{input:'Münchn'}],
 ['city','/api/ai-correct-city',{input:'Kopenhagn'}],
 ['rank','/api/ai',flights],
 ['advisor','/api/advisor',{wish:'Im Februar Sonne, nicht zu weit, gutes Essen, max 600 Franken',origin:'ZRH',language:'de'}],
 ['trip-ideas','/api/trip-ideas',{wish:'Im März 4 Nächte Sonne und Meer für zwei, Budget 700 Franken pro Person, ab Zürich',language:'de'}],
 ['compose','/api/trip-compose',{...compose,language:'de'}],
 ['itinerary','/api/itinerary',{destination:'Lissabon',date:'2027-03-12',returnDate:'2027-03-15',people:2,interests:['Essen','Kultur'],language:'de'}],
 ['itinerary-en','/api/itinerary',{destination:'Rome',date:'2027-04-02',returnDate:'2027-04-04',people:1,interests:['Kultur'],language:'en'}],
]
async function call(base,path,body){const t=Date.now();const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json','x-forwarded-for':'10.0.0.'+Math.floor(Math.random()*200)},body:JSON.stringify(body)});const text=await r.text();return {status:r.status,ms:Date.now()-t,text}}
;(async()=>{for(const [name,path,body] of cases){for(const [label,base] of [['OLD gpt-4o',oldBase],['NEW gpt-6-luna',newBase]]){try{const r=await call(base,path,body);console.log(`\n### ${name} | ${label} | HTTP ${r.status} | ${r.ms} ms\n${r.text.slice(0,3000)}`)}catch(e){console.log(`\n### ${name} | ${label} | ERROR ${e.message}`)}}}})()
