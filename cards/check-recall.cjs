// Run with: node cards/check-recall.cjs
// 2.3.0 recall-first rules on the six card decks, through the same load-time pipeline the hub uses:
// recallRules -> balanceMeridian (deck 1) -> wireChild -> wireStats.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats,summarizePlay}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats,summarizePlay})',{crypto:require('node:crypto').webcrypto});
const stored={value:null};
const {balanceMeridian,recallRules,ruleSets,rulesLevel}=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n'+html.slice(html.indexOf('const ruleSets='),html.indexOf('function openGame('))+'\n;({balanceMeridian,recallRules,ruleSets,rulesLevel})',{localStorage:{getItem:()=>stored.value}});
const raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
assert.equal(raw.length,8);
// The hub applies the chosen rule version to the six card decks only, and never in classic mode.
assert(html.includes("if(i<6)try{for(const [name,,rule] of ruleSets.slice(1,rulesLevel()+1)){html=rule(html,i);level=name}}"));
// The version chooser: 2.2.0 is the embedded game untouched, 2.3.0 is recallRules. The newest version is the default,
// and what 2.3.0 stored for its on / off switch still means the same.
assert.equal(ruleSets[0][0],'2.2.0');assert.equal(ruleSets[0][2],undefined);assert.equal(ruleSets[1][0],'2.3.0');assert.equal(ruleSets[1][2],recallRules);
for(const [value,level] of [[null,ruleSets.length-1],['',ruleSets.length-1],['9.9.9',ruleSets.length-1],['off',0],['2.2.0',0],['on',1],['2.3.0',1]]){stored.value=value;assert.equal(rulesLevel(),level,'stored '+value)}
assert(html.includes('<select id="rulesPick"'));assert(html.includes("get('rulesPick').addEventListener('change',switchRules)"));
assert(html.includes("try{html=source(night?'Night':i);if(!isClassic&&!night){"));

const noop=()=>{},elem={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),getContext:()=>elem,addEventListener:noop,appendChild:noop,querySelector:()=>elem,querySelectorAll:()=>[],setAttribute:noop,style:{}};
const cutoff='resize();paint();requestAnimationFrame(frame)';
// A canvas that accepts every call, for scenarios that also draw the board.
const ink=()=>new Proxy(function(){},{get:(t,k)=>k==='width'?40:k===Symbol.toPrimitive?()=>0:k==='then'?undefined:ink(),set:()=>true,apply:()=>ink()});
const canvas={...elem,getContext:()=>ink(),width:1600,height:900};
function build(i,rules){
 let s=raw[i];
 if(rules)s=recallRules(s,i);
 if(i===0)s=balanceMeridian(s);
 return wireStats(wireChild(s,i),i)
}
const programs=new Map();
function play(i,body,rules=true,mem={},draw=false){
 let val=42,clock=0;const log=[],raid=makeRaid(i),segments=new Map(),errors=[],el=draw?canvas:elem;
 const raidUI={key:noop,showHit:noop,paused:()=>false,blocked:()=>false,finish:noop,draft:()=>false,cast:(r,...p)=>raid.cast(r.raid,...p),enter:r=>{if(r.raid)raid.enter(r.raid,r.stage)},resolve:(r,e)=>{if(r.raid)raid.resolve(r.raid,e)}};
 const journal=makeJournal(i,{put:s=>segments.set(s.key,structuredClone(s))},()=>clock+=100,()=>clock+1500000000000,()=>true);journal.error=e=>errors.push(e.stack.split('\n').slice(0,4).join('\n'));
 const scope={raidUI,assert,log,window:null,document:{hasFocus:()=>true,createElement:()=>el,getElementById:()=>el,body:el,addEventListener:noop},frameElement:{raidUI,journal},localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),performance:{now:()=>20},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,addEventListener:noop,innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},console};
 scope.window=scope;scope.Math=Object.create(Math);scope.Math.random=()=>((val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296);
 const id=i+(rules?'+':'-');
 if(!programs.has(id)){const code=build(i,rules).split('<script>').at(-1).split('</script>')[0];assert(code.includes(cutoff));programs.set(id,code.slice(0,code.lastIndexOf(cutoff)))}
 try{vm.runInNewContext(programs.get(id)+'\n{'+START+body+'\n}\n})();',scope,{filename:'game-'+i+'.js',timeout:20000})}
 catch(e){console.error('deck',i+1,e.message,e.stack.split('\n').filter(l=>l.includes(' at ')).slice(0,4));throw Error('Scenario failed')}
 journal.end();if(errors.length)throw Error(i+' '+errors[0]);
 return {log,sum:summarizePlay([...segments.values()])}
}
const START="db.audio=false;db.pad=false;db.music=false;db.reduced=true;const dayNo=()=>Math.floor(Date.now()/86400000),recall=()=>typeof candidates==='function'?candidates().edge:prompts()[choose];\n";

// 1. Hint: a clue first. The answer costs one more hint, halves those links for the gate and leaves the declaration to the player.
const HINT=[
"start(29009,false,false);const first=g.hand.slice();",
"handHint();assert.equal(layer,'hint');assert.equal(g.hints,2);assert.equal(solution.step,0);assert.equal(solution.cl.length,1);",
"const clue=solution.cl[0];assert(g.told.includes(clue));assert(g.guided.includes(clue));assert.deepEqual(g.sel,[]);assert.deepEqual(g.hand,first);",
"modal();handHint();assert.equal(layer,'hint');assert.equal(g.hints,2);",
"const open=evaluate(solution.ids,-1),ids=open.hits.map(h=>h.e.id);assert(ids.length);",
"rcReveal();assert.equal(g.hints,1);assert.equal(solution.step,1);assert(ids.every(id=>g.shown.includes(id)));",
"const seen=evaluate(solution.ids,-1);assert(seen.scale.every(k=>k===.5));assert(seen.n<open.n);assert(seen.events[0].label.includes('답을 본 연결'));",
"for(const id of ids)assert.equal(deckRotation().items[id].mode,2);",
"acceptHint();assert.equal(g.bet,-1);assert.deepEqual(g.sel,solution.ids);",
"submit();assert(g.report.scale.every(k=>k===.5));const stage=g.stage;advance(true);",
"if(g&&scene==='game'&&g.stage===stage){",
" assert(ids.every(id=>g.shown.includes(id)));assert(ids.every(id=>g.past.includes(id)));assert.deepEqual(g.told,[]);",
" handHint();assert.equal(g.hints,0);rcReveal();assert.equal(solution.step,0);assert.equal(g.hints,0);",
" modal();handHint();assert.equal(layer,'hint');assert.equal(g.hints,0);log.push('same gate')",
"}"
].join('\n');

// 2. Memory summon: one per hand. A hand that scores the recalled relation is multiplied; a hinted or wrong summon is not.
const CALL=[
"start(29009,false,false);let stage=g.stage,bonus=v=>v.events.some(x=>x.label.startsWith('기억 소환')&&x.z===RC.call);",
"assert.equal(g.magic,1);let a=g.hand.find(id=>out[id].length);g.sel=[a];summon();assert.equal(layer,'call');",
"let e=recall();answer(other(e,a));assert.equal(g.magic,0);assert.equal(g.called.length,1);assert.equal(g.called[0].e,e.id);",
"assert(bonus(evaluate(g.sel,-1)));summon();assert.notEqual(layer,'call');",
"submit();assert(bonus(g.report));advance(true);",
"if(g&&scene==='game'&&g.stage===stage){",
" assert.equal(g.magic,1);assert.deepEqual(g.called,[]);",
" a=g.hand.find(id=>out[id].length);g.sel=[a];summon();e=recall();callHint();answer(other(e,a));",
" assert.equal(g.called.length,0);assert(!bonus(evaluate(g.sel,-1)));submit();advance(true);log.push('half hint')",
"}",
"if(g&&scene==='game'&&g.stage===stage){",
" a=g.hand.find(id=>out[id].length);g.sel=[a];summon();e=recall();const right=other(e,a);",
" answer(all.find(x=>x!==a&&x!==right));assert.equal(g.called.length,0);assert.equal(g.magic,0);assert(g.told.includes(e.id));",
" assert.equal(deckRotation().items[e.id].mode,1);log.push('wrong')",
"}"
].join('\n');

// 3. Double: missed, hinted or rested relations, linked side by side without help. Just shown ones wait two hands.
const DUE=[
"start(29009,false,false);const mem=deckRotation(),fresh=()=>{rcMemo.k=''};",
"let pair=null;for(const a of g.hand)for(const b of g.hand)if(!pair&&a!==b&&bonds[a][b].length)pair=[a,b,bonds[a][b][0]];assert(pair);",
"const [a,b,e]=pair,c=g.hand.find(x=>x!==a&&x!==b),at=v=>v.hits.findIndex(h=>h.e.id===e.id),scale=(ids,bet=-1)=>{const v=evaluate(ids,bet);return v.scale[at(v)]};",
"assert.equal(scale([a,b]),1);assert.equal(rcCount(),0);",
"mem.items[e.id]={at:mem.tick-5,day:dayNo()-1,level:1,mode:0,strong:true};fresh();assert.equal(rcDue().get(e.id),3);assert.equal(rcCount(),1);",
"let v=evaluate([a,b]);assert.equal(v.scale[at(v)],RC.due);assert(v.events[at(v)].label.includes('오래 안 본 관계'));",
"assert.equal(scale([a,c,b]),1);",
"assert.equal(scale([a,b],e.t),RC.due);const off=[0,1,2,3,4,5].find(t=>!bonds[a][b].some(x=>x.t===t));if(off!==undefined)assert.equal(scale([a,b],off),1);",
"mem.items[e.id]={at:mem.tick-5,day:dayNo()-2,level:2,mode:0};fresh();assert(!rcDue().has(e.id));",
"mem.items[e.id].day=dayNo()-3;fresh();assert.equal(rcDue().get(e.id),3);",
"rcTell(e.id);assert.equal(scale([a,b]),1);assert.equal(rcCount(),0);",
"resetHints();assert(g.past.includes(e.id));assert.equal(scale([a,b]),1);resetHints();assert.equal(scale([a,b]),RC.due);",
"rcSeen(e);assert.equal(scale([a,b]),1);resetHints();resetHints();",
"mem.items[e.id]={at:mem.tick,day:dayNo(),level:0,mode:1};fresh();assert(!rcDue().has(e.id));",
"mem.tick+=2;assert.equal(rcDue().get(e.id),1);v=evaluate([a,b]);assert(v.events[at(v)].label.includes('틀렸던 관계'));",
"mem.items[e.id].mode=2;fresh();v=evaluate([a,b]);assert(v.events[at(v)].label.includes('힌트로 본 관계'));",
"g.sel=[a,b];g.bet=-1;submit();assert.equal(g.report.scale[at(g.report)],RC.due);",
"assert.equal(mem.items[e.id].mode,0);assert(!rcDue().has(e.id));",
"assert.equal(Object.values(db.combo[activePack]).reduce((n,k)=>n+k,0),1);"
].join('\n');

// 4. Dealing: a relation used far more than the rest costs its hand; review targets are exempt.
const WEAR=[
"start(29009,false,false);for(const e of edges)db.seen[markId(e)]={n:5,ok:0,bad:0};",
"const flat=edges.filter(e=>!(typeof courseCost==='function'&&!activePack&&e.t===4)),[worn,plain]=flat;",
"db.seen[markId(worn)].n=60;delete g.study[worn.id];delete deckRotation().items[worn.id];delete deckRotation().items[plain.id];",
"assert(rcWear([worn.id],g.hand,[])>RC.wear);assert.equal(rcWear([plain.id],g.hand,[]),0);",
"g.study[worn.id]={id:worn.id,miss:true,due:0};assert.equal(rcWear([worn.id],g.hand,[]),0);delete g.study[worn.id];",
"deckRotation().items[worn.id]={at:0,day:0,level:0,mode:2};assert.equal(rcWear([worn.id],g.hand,[]),0);delete deckRotation().items[worn.id];",
"const three=g.hand.slice(0,3);(db.combo??={})[activePack]={[three.slice().sort((a,b)=>a-b).join('.')]:8};",
"assert(rcWear([],g.hand,g.hand.slice(1))>=RC.set);assert.equal(rcWear([],g.hand,g.hand),0);"
].join('\n');

// The daily seed keeps its card stream with the rules on.
const DAILY=[
"daily=true;start(89231,false,false);for(let n=0;n<3&&g&&scene==='game';n++){log.push(g.hand.slice());g.sel=g.hand.slice(0,2);g.bet=-1;submit();advance(true)}"
].join('\n');

// The journal still sees every hand through the stats hook.
const BASE=[
"start(29009,false,false);",
"for(let z=0;z<9;z++){if(z){g.stage=z;newGate()}assert.equal(g.hints,3);assert.equal(g.magic,1);",
"let id=g.hand.find(id=>out[id].length);g.sel=[id];summon();let e=recall(),correct=other(e,id);",
"if(z===1){callHint()}answer(z===2?all.find(x=>x!==id&&x!==correct):correct);",
"if(g.sel.length<2)g.sel=g.hand.slice(0,2);g.bet=z%4===0?(e.t+1)%6:e.t;submit();log.push(g.report.n);advance(true);",
"if(!g)break;if(g.shop){if(g.shop.stock.length&&g.items.length<4)buy(0)}else if(g.left>0){assert.equal(g.magic,1);handHint();if(layer==='hint'){rcReveal();acceptHint()}else g.sel=g.hand.slice(0,3);submit();log.push(g.report.n);advance(true)}}"
].join('\n');

// The header switch reopens a deck under the other rule set. A saved run continues either way and the board still draws.
const LEAVE=rules=>[
"start(29009,false,false);paint();handHint();paint();"+(rules?"rcReveal();paint();":"")+"acceptHint();paint();submit();paint();advance(true);paint();",
"if(g&&scene==='game'){const id=g.hand.find(id=>out[id].length);g.sel=[id];summon();paint();const e=recall();answer(all.find(x=>x!==id&&x!==other(e,id)));paint()}",
"assert(g);save();"
].join('\n');
const BACK=rules=>[
"assert(g,'saved run');resume();paint();if(scene!=='game'){g.stage=Math.min(8,g.stage+1);newGate()}paint();",
"handHint();paint();if(layer==='hint'){"+(rules?"rcReveal();paint();":"")+"acceptHint()}paint();",
"if(g.sel.length<2)g.sel=g.hand.slice(0,2);",
"if(g.magic>0&&g.sel.length<maxHand()&&prompts().length){summon();paint();const e=recall();answer(other(e,g.sel.at(-1)));paint()}",
"submit();paint();assert(g.report.n>=0);assert.equal(Array.isArray(g.report.scale),"+rules+");advance(true);paint();",
rules?"if(g&&scene==='game'){assert.equal(g.magic,1+Number(has(12)));assert(Array.isArray(g.told)&&Array.isArray(g.past)&&Array.isArray(g.called));g.sel=[];paint();assert(rcCount()>=0)}":"",
"log.push('resumed')"
].join('\n');

for(let i=0;i<6;i++){
 new vm.Script(recallRules(raw[i],i).split('<script>').at(-1).split('</script>')[0]);
 const hint=play(i,HINT),call=play(i,CALL);
 play(i,DUE);play(i,WEAR);
 assert.equal(JSON.stringify(play(i,DAILY).log),JSON.stringify(play(i,DAILY,false).log),'daily stream '+i);
 for(const rules of [true,false]){const mem={};play(i,LEAVE(!rules),!rules,mem,true);assert.equal(play(i,BACK(rules),rules,mem,true).log[0],'resumed')}
 const base=play(i,BASE),sum=base.sum;
 assert(sum.hands.length>5);assert(sum.edges.length>0);
 for(const h of sum.hands){assert(h.used.every(k=>h.possible.includes(k)),'impossible hit at '+i);assert.equal(h.possible.length,h.unused.length+h.used.length)}
 console.log(i+1,'clue first, answer halves'+(hint.log.length?' for the gate':'')+', summon per hand ['+call.log.join(', ')+'], double and wait, dealing cost, daily stream, saves across the switch, journal OK')
}

// Dealing over many hands on the base deck: ten relations and two combinations used far more than the rest.
{
 const DEAL=wear=>[
 "RC.wear*="+wear+";RC.set*="+wear+";",
 "function init(seed,n){",
 " loadPack(0);db.rotation={};db.seen={};db.bad={};db.combo={};",
 " g={seed,clan:seed%3,items:[seed%3],hand:[],gift:[],sel:[],stage:n,study:{},records:[],known:{},rank:1,daily:false,intro:false,nb:0,lv:[0,0,0,0,0,0],counter:0,redraw:3,cash:4,left:4,streak:0,hints:3,right:0,wrong:0};",
 " for(const e of edges)db.seen[markId(e)]={n:worn.includes(e.id)?40:5,ok:0,bad:0};",
 " db.combo[0]={};for(const c of favorite)db.combo[0][c.slice().sort((a,b)=>a-b).join('.')]=8",
 "}",
 "const worn=edges.filter(e=>e.t!==4).filter((e,i)=>i%4===0).slice(0,10).map(e=>e.id),favorite=[[16,17,29],[0,1,24]];",
 "let offers=0,hit=0,fav=0,hands=0;",
 "const count=()=>{const ids=new Set(inHandLinks(g.hand));offers+=ids.size;for(const id of ids)if(worn.includes(id))hit++;hands++;if(favorite.some(c=>c.every(x=>g.hand.includes(x))))fav++};",
 "for(let z=1;z<=240;z++){init(Math.imul(z,2654435761)>>>0,1+z%8);refill(true);count();g.hand=g.hand.slice(0,5);refill(false);count()}",
 "log.push(hit/offers,fav/hands,offers/hands)"
 ].join('\n');
 const [share,sets,links]=play(0,DEAL(1)).log,[share0,sets0,links0]=play(0,DEAL(0)).log;
 assert(share<share0*.6,'worn relations');assert(sets<sets0*.4,'worn combinations');assert(links>links0*.9,'playable hands');
 console.log('Dealing, 480 hands: worn relations '+(100*share0).toFixed(1)+'% -> '+(100*share).toFixed(1)+'% of dealt links, favorite combinations '+(100*sets0).toFixed(1)+'% -> '+(100*sets).toFixed(1)+'% of hands, links per hand '+links0.toFixed(2)+' -> '+links.toFixed(2))
}
