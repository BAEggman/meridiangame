// Run with: node cards/check-rival.cjs
// 2.4.0 rival on the six card decks, and the rule-version chooser, through the same load-time pipeline the hub uses:
// the chosen rule versions in order -> balanceMeridian (deck 1) -> wireChild -> wireStats.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats})',{crypto:require('node:crypto').webcrypto});
const stored={value:null};
const {balanceMeridian,recallRules,rivalRules,ruleSets,rulesLevel}=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n'+html.slice(html.indexOf('const ruleSets='),html.indexOf('function openGame('))+'\n;({balanceMeridian,recallRules,rivalRules,ruleSets,rulesLevel})',{localStorage:{getItem:()=>stored.value}});
const raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
assert.equal(raw.length,8);

// The chooser: each version is applied on top of the one before it. The newest is the default (check-fit.cjs has 2.6.0).
assert.equal(ruleSets.slice(0,4).map(r=>r[0]).join(),'2.2.0,2.3.0,2.4.0,2.5.0');
assert.equal(ruleSets[1][2],recallRules);assert.equal(ruleSets[2][2],rivalRules);
for(const [value,level] of [[null,ruleSets.length-1],['',ruleSets.length-1],['9.9.9',ruleSets.length-1],['2.5.0',3],['2.4.0',2],['on',1],['2.3.0',1],['off',0],['2.2.0',0]]){stored.value=value;assert.equal(rulesLevel(),level,'stored '+value)}
assert(html.includes("if(i<6)try{for(const [name,,rule] of ruleSets.slice(1,rulesLevel()+1)){html=rule(html,i);level=name}}"));
assert(html.includes("frame.rules=i<6&&!isClassic?level:'';"));
// The rival needs the 2.3.0 rules under it.
assert.throws(()=>rivalRules(raw[0],0),/Unrecognized rival rule/);

const noop=()=>{},elem={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),getContext:()=>elem,addEventListener:noop,appendChild:noop,querySelector:()=>elem,querySelectorAll:()=>[],setAttribute:noop,style:{}};
const cutoff='resize();paint();requestAnimationFrame(frame)';
// A canvas that accepts every call, for scenarios that also draw the board.
const ink=()=>new Proxy(function(){},{get:(t,k)=>k==='width'?40:k===Symbol.toPrimitive?()=>0:k==='then'?undefined:ink(),set:()=>true,apply:()=>ink()});
const canvas={...elem,getContext:()=>ink(),width:1600,height:900};
function build(i,level){
 let s=raw[i];
 for(const [,,rule] of ruleSets.slice(1,level+1))s=rule(s,i);
 if(i===0)s=balanceMeridian(s);
 return wireStats(wireChild(s,i),i)
}
const programs=new Map();
// role: the awakening of an awakened run (-1 plays without one).
function play(i,body,level=2,mem={},draw=false,role=-1){
 let val=42,clock=0;const log=[],hits=[],raid=makeRaid(i),segments=new Map(),errors=[],el=draw?canvas:elem;
 const raidUI={key:noop,showHit:noop,paused:()=>false,blocked:()=>false,finish:noop,draft:()=>false,cast:(r,...p)=>raid.cast(r.raid,...p),enter:r=>{if(!r.raid&&role>=0&&!r.daily)r.raid=raid.create(role);if(r.raid)raid.enter(r.raid,r.stage)},resolve:(r,e)=>{hits.push(e.rival);if(r.raid)raid.resolve(r.raid,e)}};
 const journal=makeJournal(i,{put:s=>segments.set(s.key,structuredClone(s))},()=>clock+=100,()=>clock+1500000000000,()=>true);journal.error=e=>errors.push(e.stack.split('\n').slice(0,4).join('\n'));
 const scope={raidUI,assert,log,window:null,document:{hasFocus:()=>true,createElement:()=>el,getElementById:()=>el,body:el,addEventListener:noop},frameElement:{raidUI,journal,rules:ruleSets[level][0]},localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),performance:{now:()=>20},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,addEventListener:noop,innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},console};
 scope.window=scope;scope.Math=Object.create(Math);scope.Math.random=()=>((val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296);
 const id=i+'@'+level;
 if(!programs.has(id)){const code=build(i,level).split('<script>').at(-1).split('</script>')[0];assert(code.includes(cutoff));programs.set(id,code.slice(0,code.lastIndexOf(cutoff)))}
 try{vm.runInNewContext(programs.get(id)+'\n{'+START+body+'\n}\n})();',scope,{filename:'game-'+i+'.js',timeout:30000})}
 catch(e){console.error('deck',i+1,'rules',ruleSets[level][0],e.message,e.stack.split('\n').filter(l=>l.includes(' at ')).slice(0,4));throw Error('Scenario failed')}
 journal.end();if(errors.length)throw Error(i+' '+errors[0]);
 return {log,hits,segments:[...segments.values()]}
}
const START=[
"db.audio=false;db.pad=false;db.music=false;db.reduced=true;",
"const memo=()=>deckRotation(),alone=id=>{const a=memo().items[id];return !!(a&&a.mode===0&&a.level>0)};",
"const pairOf=h=>{for(const a of h)for(const b of h)if(a!==b&&bonds[a][b].length)return [a,b];return h.slice(0,2)};",
// The rival's own scoring: first pair declared, no doubles, halves, summon bonus or aura.
"const plain=ids=>{rvPlain=true;const keep=g.aura;g.aura=0;try{const b=bonds[ids[0]][ids[1]];return evaluate(ids,b.length?b[0].t:-1)}finally{rvPlain=false;g.aura=keep}};",
// The player's scoring of the same cards, first pair declared.
"const own=ids=>{const b=bonds[ids[0]][ids[1]];return evaluate(ids,b.length?b[0].t:-1)};",
"const best=(cards,score)=>{let top=null;(function walk(ids){if(ids.length>=2){const t=score(ids);if(t.hits.length&&t.used===ids.length&&(!top||t.n>top.n))top={ids:ids.slice(),n:t.n}}if(ids.length<maxHand())for(const c of cards)if(!ids.includes(c))walk(ids.concat(c))})([]);return top};",
""].join('\n');

// 1. After every hand the rival plays the best combination of the cards that were left. Gate points stay the same,
//    the awakened run and the play log receive the rival's share, and what it showed is marked.
const RIVAL=[
"start(29009,false,false);paint();let played=0;",
"for(let n=0;n<4&&g&&scene==='game';n++){",
" const before=g.points,stage=g.stage,sel=pairOf(g.hand),left=g.hand.filter(c=>!sel.includes(c));",
" const was=Object.fromEntries(inHandLinks(left).map(id=>[id,alone(id)]));",
" g.sel=sel.slice();g.bet=-1;submit();const v=g.report,r=v.rival;paint();",
" assert.equal(g.points,before+v.n,'gate points');",
" if(!r){assert(!v.events.some(e=>e.kind==='rival'));log.push({mine:v.n,rival:0,cut:1});advance(true);continue}",
" played++;assert(r.ids.length>=2&&r.ids.every(c=>left.includes(c)),'only the cards left');",
" const again=plain(r.ids);assert.equal(again.n,r.n,'plain score');assert.equal([...new Set(again.hits.map(h=>h.e.id))].join(),r.hits.join());",
" assert.equal(r.n,best(left,plain).n,'best of the left cards');assert(again.scale.every(k=>k===1));",
" assert.equal(r.cut,v.n>0?Math.max([.8,.6,.4][g.rank],1-r.n/v.n):1);assert(r.cut>=[.8,.6,.4][g.rank]&&r.cut<=1);",
" assert.equal(v.events.at(-1).kind,'rival');assert.equal(v.events.at(-1).n,v.n);assert.equal(r.lines.length,r.hits.length);",
" for(const id of r.visible){",
"  if(was[id]){assert(!r.fresh.includes(id));assert(!g.shown.includes(id));assert(g.told.includes(id));assert.equal(memo().items[id].mode,0)}",
"  else{assert(r.fresh.includes(id));assert(g.shown.includes(id));assert.equal(memo().items[id].mode,2)}",
" }",
// The tally draws the rival's beat and then the panel beside the final score.
" now=seqStart+.13+beatTime()*(seq.events.length-1)+.01;countUpdate();paint();now=seqStart+countTime()+.2;paint();",
" log.push({mine:v.n,rival:r.n,cut:r.cut});",
" const ids=r.ids.slice(),fresh=r.fresh.slice(),hits=r.hits.slice();advance(true);",
// Repeating the rival's play in the same gate: what it showed for the first time is halved, the rest is plain.
" if(g&&scene==='game'&&g.stage===stage&&ids.every(c=>g.hand.includes(c))){",
"  const t=evaluate(ids,-1);for(const [k,h] of t.hits.entries()){if(fresh.includes(h.e.id))assert.equal(t.scale[k],RC.half,'copy is halved');else if(hits.includes(h.e.id))assert.equal(t.scale[k],1,'known stays plain')}",
"  if(fresh.length)log.push('copy halved')",
" }",
"}",
"assert(played>0,'at least one rival play');"
].join('\n');

// 2. A relation the player has linked alone before is not treated as a shown answer: no half, and no double right after.
//    The rival is scored without the doubles the player would get for the same cards.
const KNOWN=[
"start(29009,false,false);",
"const sel=pairOf(g.hand),left=g.hand.filter(c=>!sel.includes(c)),ids=[...new Set(inHandLinks(left))];assert(ids.length);",
"for(const id of ids)memo().items[id]={mode:0,level:1.2,at:memo().tick-5,day:Math.floor(Date.now()/86400000)-9,strong:false};",
"rcMemo.k='';const bare=best(left,plain).n;assert(best(left,own).n>bare,'the player would get doubles here');",
"g.sel=sel.slice();g.bet=-1;submit();const r=g.report.rival;assert.equal(r.n,bare,'the rival gets none');",
"assert(r&&!r.fresh.length);assert(r.hits.every(id=>!g.shown.includes(id)&&g.told.includes(id)&&memo().items[id].mode===0));",
"const stage=g.stage,copy=r.ids.slice();advance(true);",
"if(g&&scene==='game'&&g.stage===stage){const t=evaluate(copy,-1);assert(t.scale.every(k=>k===1));log.push('known')}"
].join('\n');

// The best hand keeps most of its damage: the cards it leaves cannot outscore it.
const STRONG=[
"start(29009,false,false);const top=best(g.hand,own),b=bonds[top.ids[0]][top.ids[1]];",
"g.sel=top.ids.slice();g.bet=b.length?b[0].t:-1;submit();const v=g.report,r=v.rival;assert.equal(v.n,top.n);",
"if(r){assert(r.n<=v.n);assert.equal(r.cut,Math.max([.8,.6,.4][g.rank],1-r.n/v.n))}log.push(r?r.cut:1)"
].join('\n');

// 3. A relation the rival showed for the first time comes back doubled once the gate is over and it is linked alone.
const LATER=[
"start(29009,false,false);const sel=pairOf(g.hand);g.sel=sel.slice();g.bet=-1;submit();const r=g.report.rival;assert(r&&r.fresh.length);",
"const id=r.fresh[0];let pair=null;for(let k=0;k+1<r.ids.length;k++)if(bonds[r.ids[k]][r.ids[k+1]].some(e=>e.id===id))pair=[r.ids[k],r.ids[k+1]];assert(pair);",
"const scale=()=>{const v=evaluate(pair,-1);return v.scale[v.hits.findIndex(h=>h.e.id===id)]};",
"advance(true);assert.equal(scale(),RC.half);",
"g.stage++;newGate();resetHints();resetHints();assert(!g.shown.includes(id));assert.equal(scale(),RC.due);log.push('later')"
].join('\n');

// 4. The first gate of the tutorial run has no rival.
const INTRO="start(29009,true,true);if(layer)modal();assert(g.intro&&!g.stage);g.sel=pairOf(g.hand);g.bet=-1;submit();assert(!g.report.rival);assert(!g.report.events.some(e=>e.kind==='rival'));log.push('intro')";

// The daily seed keeps its card stream under every rule version.
const DAILY="daily=true;start(89231,false,false);for(let n=0;n<3&&g&&scene==='game';n++){log.push(g.hand.slice());g.sel=g.hand.slice(0,2);g.bet=-1;submit();advance(true)}";

// The chooser reopens a deck under another rule version. A saved run continues under each of them, also when it was left
// on the tally of a hand played under another version, and the board still draws.
const LEAVE="start(29009,false,false);paint();g.sel=pairOf(g.hand);g.bet=-1;submit();paint();assert(g.report);";
const BACK=level=>[
"assert(g,'saved run');resume();paint();assert.equal(layer,'count');advance(true);paint();",
"if(!g||scene!=='game'){log.push('over')}else{",
level?"handHint();paint();if(layer==='hint'){rcReveal();paint();acceptHint()}paint();":"",
" if(g.sel.length<2)g.sel=g.hand.slice(0,2);",
" const points=g.points;submit();paint();assert.equal(g.points,points+g.report.n);",
" assert.equal(!!g.report.events.some(e=>e.kind==='rival'),!!g.report.rival);assert.equal(typeof rvPlay==='function',"+(level>1)+");",
level>1?"":" assert(!g.report.rival);",
" log.push('resumed')",
"}"
].join('\n');

for(let i=0;i<6;i++){
 new vm.Script(rivalRules(recallRules(raw[i],i),i).split('<script>').at(-1).split('</script>')[0]);
 const rival=play(i,RIVAL,2,{},true,2);
 const shares=rival.log.filter(x=>typeof x==='object');
 // The awakened run receives the share of the damage each hand keeps, and the play log the rival's score.
 assert.equal(rival.hits.join(),shares.map(x=>x.cut).join(),'raid share '+i);
 const hands=rival.segments.flatMap(s=>s.events).filter(e=>e.kind==='hand');
 assert.equal(hands.map(h=>h.rival).join(),shares.map(x=>x.rival).join(),'journal '+i);
 assert(hands.every(h=>!h.boosts.some(b=>b.startsWith('상대'))));
 assert(rival.segments.every(s=>s.rules==='2.4.0'),'gate rules '+i);
 const known=play(i,KNOWN),later=play(i,LATER),intro=play(i,INTRO),strong=play(i,STRONG).log[0];
 assert(strong>=.4&&strong<=1);
 assert.equal(known.log.join(),'known');assert.equal(later.log.join(),'later');assert.equal(intro.log.join(),'intro');
 const daily=[2,1,0,3].map(level=>JSON.stringify(play(i,DAILY,level).log));
 assert.equal(daily[0],daily[1],'daily stream '+i);assert.equal(daily[0],daily[2],'daily stream '+i);assert.equal(daily[0],daily[3],'daily focus '+i);
 // Switch across all four versions on one saved run.
 // A gate has only four turns. Open a second run for the new round trip.
 for(const [first,...back] of [[2,1,0,2,0],[3,2,1,0,3],[0,3,2,1]]){
  const mem={};play(i,LEAVE,first,mem,true);
  for(const level of back){
   const result=play(i,BACK(level),level,mem,true).log[0];
   if(result==='over')break; // Entering a shop or ending the run finishes the tally.
   assert.equal(result,'resumed');
  }
 }
 assert.equal(play(i,LEAVE,1,{},true,2).hits.join(),'1','2.3.0 sends no rival share');
 console.log(i+1,'rival plays the left cards ['+shares.map(x=>x.mine+' vs '+x.rival+' x'+Number(x.cut.toFixed(2))).join(', ')+'], best hand keeps x'+Number(strong.toFixed(2))+', first-seen halves'+(rival.log.includes('copy halved')?' (copied)':'')+', known waits, doubles later, no rival in the first tutorial gate, daily stream, saves across four versions, raid and journal OK')
}

// The same copied link must be assisted in the codex, training, combat and the journal.
const COPY=`
start(29009,false,false);
g.sel=pairOf(g.hand);g.bet=-1;submit();
const r=g.report.rival, pair=r.ids.slice(0,2), e=bonds[pair[0]][pair[1]][0];
assert(r.visible.includes(e.id));assert(r.fresh.includes(e.id));assert.equal(g.raid.charge,0);
now=seqStart+countTime()+.1;countUpdate();paint();advance();
assert(wasGuided(e));
g.sel=pair;g.bet=e.t;submit();paint();
assert.equal(g.report.scale[0],.5);assert.equal(db.seen[markId(e)].ok,0);
assert.equal(db.seen[markId(e)].assisted,1);assert.equal(memo().items[e.id].mode,2);
assert.equal(g.raid.charge,0);assert.equal(g.raid.combo,0);assert(!g.raid.unique.includes(e.id));
log.push(statsKey(e))`;
const COPY_CAST=`
start(29009,false,false);
g.sel=pairOf(g.hand);g.bet=-1;submit();const r=g.report.rival;
now=seqStart+countTime()+.1;countUpdate();paint();advance();
g.sel=[r.ids[0]];summon();choose=prompts().findIndex(e=>r.visible.includes(e.id));
assert(choose>=0);const e=prompts()[choose];assert(wasGuided(e));answer(other(e,g.sel[0]));
assert(!g.raid.casts.includes(e.id));assert(!g.called?.some(c=>c.e===e.id));
assert.equal(db.seen[markId(e)].ok,0);assert.equal(db.seen[markId(e)].assisted,1);
g.bet=-1;submit();assert.equal(g.raid.charge,0);log.push(statsKey(e))`;
for(const level of [2,3]){
 const copy=play(0,COPY_CAST,level,{},true,2),cast=copy.segments.flatMap(s=>s.events).find(e=>e.kind==='cast');
 assert(cast.hint&&cast.help.includes(copy.log[0])&&!cast.direct.length)
}
const CAPS=`
for(let k=0;k<3;k++){
 rank=k;start(29009,false,false);g.sel=pairOf(g.hand);g.bet=-1;submit();
 const r=g.report.rival;assert(r.n>=g.report.n);
 assert.equal(r.cut,[.8,.6,.4][k]);assert.equal(g.points,g.report.n);
}`;
const TARGET=`
start(29009,false,false);
const move={ids:pairOf(g.hand)},original=rvBest(move);
assert.equal(original.priority,0);
const ids=[...new Set(inHandLinks(g.hand.filter(x=>!move.ids.includes(x))))];
const id=ids.find(x=>!original.hits.includes(x))??ids[0];
memo().items[id]={mode:2,level:0,at:-3};
assert.equal(rvBest(move).target,id);assert.equal(rvBest(move).priority,1);
memo().items[id].rivalOnly=true;assert.equal(rvBest(move).target,null);
g.guided=[id];reviewSignal(memo(),id,'hint');g.guided=[];
assert.equal(rvBest(move).target,id);assert(!memo().items[id].rivalOnly);
db.bad[markId(edges[id])]=1;
const otherId=ids.find(x=>x!==id);
if(otherId!=null)memo().items[otherId]={mode:2,level:0,at:-3};
const strong=rvBest(move);assert.equal(strong.target,id);assert.equal(strong.hits[0],id);assert.equal(strong.priority,2);
assert(strong.ids.every(c=>g.hand.includes(c)&&!move.ids.includes(c)));
g.daily=true;assert.equal(rvBest(move).target,null);assert.equal(rvBest(move).n,original.n);g.daily=false;
g.sel=move.ids;g.bet=-1;submit();paint();
assert.equal(g.report.rival.visible[0],id);assert(g.rvTargets.includes(id));assert.notEqual(rvBest(move).target,id);
log.push(statsKey(edges[id]),!original.hits.includes(id))`;
let changed=0;
for(let i=0;i<6;i++){
 for(const level of [2,3]){
  const copy=play(i,COPY,level,{},true,2),hand=copy.segments.flatMap(s=>s.events).filter(e=>e.kind==='hand').at(-1);
  assert(hand.hint&&hand.help.includes(copy.log[0])&&!hand.direct.length);
  assert.equal(play(i,CAPS,level,{},false,2).hits.join(),'0.8,0.6,0.4');
 }
 const target=play(i,TARGET,3,{},true);
 assert.equal(target.segments.flatMap(s=>s.events).find(e=>e.kind==='hand').rivalTarget,target.log[0]);
 if(target.log[1])changed++;
 play(i,INTRO,3);
}
assert(changed>0,'a real choice changed');
const HIDDEN=`
school=0;rank=1;start(1401181316,false,false);
g.sel=['황련','청열조습약'].map(t=>g.hand.find(x=>name(x)===t));g.bet=bonds[g.sel[0]][g.sel[1]][0].t;
submit();const r=g.report.rival;assert.equal(r.hits.length,7);assert.equal(r.visible.length,5);
now=seqStart+countTime()+.2;paint();
const hidden=r.hits.slice(5);assert(hidden.every(id=>!g.shown.includes(id)&&!g.told.includes(id)&&!memo().items[id]));
advance();const e=edges[hidden[1]];
assert.equal(fact(e).replace(/\\s+/g,''),'대분류청열약·서각');
g.sel=[e.a,e.b];g.bet=e.t;assert(!wasGuided(e));submit();assert.equal(g.report.scale[0],1);
log.push(statsKey(e))`;
for(const level of [2,3]){
 const result=play(2,HIDDEN,level,{},true,2);
 const hands=result.segments.flatMap(s=>s.events).filter(e=>e.kind==='hand');
 assert.equal(hands[0].rivalLinks.length,5);assert(!hands[0].rivalLinks.includes(result.log[0]));
 assert(hands[1].direct.includes(result.log[0])&&!hands[1].hint)
}
console.log('Copied answers, hidden rows, all three difficulty caps, adaptive targeting and daily exclusions OK');

// Awakened run: a hand keeps the share of its damage that the rival left.
{
 const raid=makeRaid(0),fresh=()=>{const a=raid.create(2);raid.enter(a,0);return a};
 const hand={gain:500,goal:1000,end:false,clean:true,direct:true,mark:true,spell:false,path:false,short:true,failed:false,stock:0,equipped:[],keys:[]};
 const full=raid.resolve(fresh(),{...hand}),one=raid.resolve(fresh(),{...hand,rival:1}),cut=raid.resolve(fresh(),{...hand,rival:.6});
 assert.equal(full.damage,one.damage);assert.equal(cut.damage,Math.round(full.damage*.6));
 assert(cut.log.includes('상대 ×0.6'));assert(!full.log.some(l=>l.startsWith('상대')));assert(!one.log.some(l=>l.startsWith('상대')));
 console.log('Awakened run: damage '+full.damage+' -> '+cut.damage+' when the rival scores 40% of the hand')
}
