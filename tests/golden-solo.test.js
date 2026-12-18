const assert=require('node:assert/strict');
const G=require('../golden-solo.js');
let s=G.blank();
assert.equal(G.xpFor('vengador','loss',2,false),3);
assert.equal(G.xpFor('cosmico','win',4,true),15);
assert.equal(G.xpFor('legendario','win',4,true),13);
assert.throws(()=>G.xpFor('agente','win',3,false));
assert.throws(()=>G.purchased(s,'civil'));
s=G.begin({...s,difficulty:'cosmico'});assert.throws(()=>G.begin(s));
s=G.finish(s,{result:'win',tactics:4,noEscapes:true});
assert.equal(G.balance(s),15);
assert.throws(()=>G.finish(s,{result:'win',tactics:4,noEscapes:true}));
s=G.purchased(s,'civil');s=G.equipped(s,'civil',true);assert.equal(G.balance(s),10);
assert.throws(()=>G.purchased(s,'civil'));
s=G.purchased(s,'ko');s=G.equipped(s,'ko',true);assert.equal(G.balance(s),0);
s=G.begin(s);
assert.throws(()=>G.equipped(s,'civil',false));
s=G.finish(s,{result:'loss',tactics:2,noEscapes:false});assert.equal(G.balance(s),3);
assert.deepEqual(G.normalize(JSON.parse(JSON.stringify(s))),s);
console.log('Campaign core passed');
const fs=require('fs');const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];const mod={exports:{}};
new Function('module',code)(mod);
const {generate,settingsFor,MASTERS,SCHEMES}=mod.exports;
for(let i=0;i<100;i++){
 let normal=generate(1);assert.equal(normal.heroes.length,3);assert.equal(normal.golden,false);
 let g=generate(1,'','',false,['wi','sw1','sw2'],null,true);assert.equal(g.heroes.length,5);assert(g.villains.length>=2);assert.equal(g.golden,true);if(g.master.villain)assert(g.villains.includes(g.master.villain));if(g.master.hench)assert(g.henchmen.includes(g.master.hench));
}
assert.equal(generate(1,'','nexus',false,['wi'],null,true).villains.length,3);
console.log('Setup tests passed');

// Auditoría de las cartas físicas (versiones normales).
const SETS_ALL=['wi','sw1','sw2'];
const makeHistory=used=>({
 allow:(k,n)=>!(used[k]||[]).includes(n),
 available:(k,names)=>names.filter(n=>!(used[k]||[]).includes(n))
});
const cat=mod.exports.catalog(SETS_ALL);
const allNames=Object.fromEntries(Object.entries(cat).map(([k,v])=>[k,v.map(x=>x.name)]));
const fixed={
 'Hank Pym, Yellowjacket':{},'Killmonger, The Betrayer':{hero:'Killmonger, Spec Ops',hench:'Vibranium Liberator Drones'},
 'Ultron Infinity':{hench:'Ultron Sentries'},'Zombie Scarlet Witch':{villain:'Zombie Avengers'},
 'Madelyne Pryor, Goblin Queen':{villain:'Limbo'},'Nimrod, Super Sentinel':{villain:'Sentinel Territories'},
 'Wasteland Hulk':{villain:'Wasteland'},'Zombie Green Goblin':{villain:'The Deadlands'},
 'Immortal Emperor Zheng-Zhu':{villain:'K’un-Lun'},'King Hyperion':{villain:'Utopolis'},
 'Shiklah, the Demon Bride':{villain:'Monster Metropolis'},'Spider-Queen':{hench:'Spider-Infected'}
};
assert.equal(MASTERS.length,12);assert.equal(SCHEMES.length,20);
for(const m of MASTERS)for(const k of ['hero','hench','villain'])assert.equal(m[k],fixed[m.name][k]);
const twistsById={nexus:null,zoo:11,zombies:4,party:6,annihilation:9,sidekicks:8,hands:5,alliance:8,fragmented:null,tyrants:8,plague:10,smash:8,hordes:8,barons:8,fountain:8,emperor:8,khonshu:10,kungfu:8,secretwars:8,ambitions:6};
let checked=0,expectedConflicts=0;
for(const {p,golden} of [1,2,3,4,5].map(p=>({p,golden:false})).concat({p:1,golden:true})){
 for(const m of MASTERS)for(const sc of SCHEMES){
  const cfg=settingsFor(p,m,sc,golden),expectedConflict=sc.id==='khonshu'&&!!m.hench&&(golden||(p===1&&m.name==='Ultron Infinity'));
  if(expectedConflict){assert.throws(()=>generate(p,m.name,sc.id,false,SETS_ALL,null,golden),/exigen grupos de esbirros/);expectedConflicts++;continue;}
  const r=generate(p,m.name,sc.id,false,SETS_ALL,null,golden);
  assert.equal(r.master.name,m.name);assert.equal(r.scheme.id,sc.id);
  const hv=golden?5:p===1?3:p===5?6:5;
  const vv=sc.id==='nexus'?Math.max(3,p):(golden?2:p)+(['fragmented','hordes','smash'].includes(sc.id)||(sc.id==='hands'&&p===1)?1:0);
  const tw=sc.id==='nexus'?vv*2:sc.id==='fragmented'?p*2:sc.id==='fountain'&&p===1?4:twistsById[sc.id];
  assert.equal(r.heroes.length,hv);assert.equal(r.villains.length,vv);assert.equal(r.twists,tw);
  assert.equal(r.henchmen.length,p<4?1:2);
  assert.equal(r.bystanders,(golden?2:[0,1,2,8,8,16][p])+(sc.id==='zombies'&&p<=2?3:0));
  for(const [k,items] of Object.entries(r.required)){assert(items.every(n=>r[k].includes(n)));assert.equal(new Set(r[k]).size,r[k].length);}
  if(m.hero)assert(r.heroes.includes(m.hero));
  if(golden&&m.villain)assert(r.villains.includes(m.villain));
  if(golden&&m.hench)assert(r.henchmen.includes(m.hench));
  if(sc.id==='party'){assert(r.heroes.includes('Party Thor'));assert(r.villains.includes('Intergalactic Party Animals'));}
  if(sc.id==='zombies'){assert.equal(r.villains.filter(x=>mod.exports.RISE.includes(x)).length,1);assert.equal(r.extraHeroes[0].count,8);}
  if(sc.id==='khonshu'){assert(r.henchmen.includes('Khonshu Guardians'));assert.equal(r.extraHeroes[0].count,14);}
  if(r.extraHeroes.length)assert(!r.heroes.includes(r.extraHeroes[0].name));
  if(sc.id==='annihilation'){assert.equal(r.extraHenchmen[0].count,10);assert(!r.henchmen.includes(r.extraHenchmen[0].name));}
  if(sc.id==='tyrants'){assert.equal(r.extraMasters.length,3);assert.equal(r.extraMasters.reduce((n,x)=>n+x.tactics,0),12);}
  if(sc.id==='alliance'){assert.equal(r.extraMasters.length,1);assert.equal(r.extraMasters[0].tactics,4);}
  if(sc.id==='secretwars'){assert.equal(r.extraMasters.length,3);assert(r.extraMasters.every(x=>x.tactics===1));}
  if(sc.id==='alliance'||sc.id==='secretwars'){for(const boss of r.extraMasters){const mm=MASTERS.find(x=>x.name===boss.name);if(mm.hero)assert(r.heroes.includes(mm.hero));}}
  if(golden&&m.name==='Ultron Infinity')assert.equal(r.ultronReserve,5);
  checked++;
 }
}
// Un requisito específico puede repetirse, el resto del sorteo sigue filtrado.
const used={heroes:['Killmonger, Spec Ops','Party Thor','Captain Carter'],villains:['Intergalactic Party Animals','Strange’s Demons'],henchmen:['Vibranium Liberator Drones']};
const example=generate(1,'Killmonger, The Betrayer','party',false,SETS_ALL,makeHistory(used),true);
assert.equal(example.heroes.length,5);assert.equal(example.villains.length,2);
assert(example.heroes.includes('Party Thor'));assert(example.heroes.includes('Killmonger, Spec Ops'));assert(!example.heroes.includes('Captain Carter'));
assert(example.villains.includes('Intergalactic Party Animals'));assert(!example.villains.includes('Strange’s Demons'));assert(example.henchmen.includes('Vibranium Liberator Drones'));
assert(example.notes.some(n=>n.includes('Obligatorios ya usados')));
const scarlet=generate(1,'Zombie Scarlet Witch','zombies',false,SETS_ALL,makeHistory({villains:['Zombie Avengers','The Deadlands']}),false);
assert.deepEqual(scarlet.villains,['Zombie Avengers']);assert.equal(scarlet.extraHeroes.length,1);
const ordinary=generate(1,'Hank Pym, Yellowjacket','zombies',false,SETS_ALL,makeHistory({villains:['Zombie Avengers']}),false);
assert.deepEqual(ordinary.villains,['The Deadlands']);
assert.throws(()=>generate(1,'Hank Pym, Yellowjacket','zombies',false,SETS_ALL,makeHistory({villains:['Zombie Avengers','The Deadlands']}),false));
assert.throws(()=>generate(1,'Hank Pym, Yellowjacket','zoo',false,SETS_ALL,makeHistory({villains:allNames.villains}),false));
console.log('Auditoría: '+checked+' combinaciones válidas; '+expectedConflicts+' conflictos explícitos; historial y obligaciones comprobados.');

// Ritmo Golden Solo 1.9.2: cuatro dificultades, todos los planes y rescate.
const sensitive={kungfu:2,fountain:3,zombies:3,sidekicks:4,ambitions:4};
assert.deepEqual(Object.fromEntries(Object.entries(G.ESCAPE_LIMITS).map(([id,s])=>[id,s.limit])),sensitive);
for(const sc of SCHEMES)for(const level of Object.keys(G.LEVELS))for(const turn of [1,2,3,4,5,20]){
 const expected=Object.hasOwn(sensitive,sc.id)?1:level==='cosmico'||(level==='legendario'&&turn>=4)?2:1;
 assert.equal(G.villainCards(level,sc.id,turn),expected);
 assert.equal(G.villainCards(level,sc.id,turn,true),expected-1);
}
assert.equal(G.villainCards('cosmico','zombies',4),1);
const old=generate(1,'Hank Pym, Yellowjacket','zombies',false,SETS_ALL,null,true);
old.goldenLevel='cosmico';old.goldenEquipped=[];
old.notes.push('Golden Solo Jaco’s · Cósmico: 2 cartas de villano por turno, rotación del HQ.');
const revised=G.preparationRules(old);
assert(revised.notes.some(n=>n.includes('1 carta de villano por turno · excepción por derrota con 3 fugas')));
assert(!revised.notes.some(n=>n.includes('2 cartas de villano por turno')));
assert.deepEqual(G.preparationRules(revised),revised);
assert.deepEqual(revised.heroes,old.heroes);
const oldActive=G.begin({...G.blank(),difficulty:'cosmico'},{preparation:old});
assert.deepEqual(G.normalize(JSON.parse(JSON.stringify(oldActive))),oldActive);
assert.deepEqual(G.preparationRules(G.normalize(oldActive).active.preparation),revised);
assert.equal(G.balance(oldActive),0);
const nexus=generate(1,'Hank Pym, Yellowjacket','nexus',false,SETS_ALL,null,true);
nexus.goldenLevel='legendario';
assert(G.preparationRules(nexus).notes.some(n=>n.includes('1 carta de villano en los turnos 1–3; 2 cartas desde el turno 4')));
const normal=generate(1);assert.equal(G.preparationRules(normal),normal);
console.log('Ritmo y rescate comprobados para los 20 planes y las cuatro dificultades; preparación guardada compatible.');
