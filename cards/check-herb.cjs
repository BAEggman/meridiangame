// Run with: node cards/check-herb.cjs
// 2.10.0: the more a card was linked, the less it is dealt, in 백초패 (deck 3), through the same load-time pipeline the hub
// uses: the chosen rule versions in order -> wireChild -> wireStats.
//  - All links since the first run count and never fade. Two halve the weight of a card in a draw, ten leave a sixth.
//  - What was missed among little-linked cards comes back before what was missed among much-linked ones.
//  - Under that, the resting cards and the climbing fit of 2.9.0 (check-rest.cjs) hold on this deck. The goals stay.
//  - The daily challenge and the first gate of the tutorial run are dealt as under 2.9.0. A run goes on between the two
//    versions. The other five decks are the same games under 2.9.0 and 2.10.0.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats})',{crypto:require('node:crypto').webcrypto});
const stored={value:null};
const {balanceMeridian,herbRules,HS,RS,FIT,fitKey,fitNext,ruleSets,rulesLevel}=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n'+html.slice(html.indexOf('const isClassic='),html.indexOf('function openGame('))+'\n;({balanceMeridian,herbRules,HS,RS,FIT,fitKey,fitNext,ruleSets,rulesLevel})',{localStorage:{getItem:()=>stored.value},URLSearchParams,location:{search:''},console});
const raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
const same=(a,b,why)=>assert.equal(JSON.stringify(a),JSON.stringify(b),why);
const NEW=8,OLD=7,DECK=2,SLOT='Baekcho.journey.1';

// The chooser: nine versions. The newest is the default, and it is written on top of 2.9.0 for one deck.
assert.equal(ruleSets.map(r=>r[0]).join(),'2.2.0,2.3.0,2.4.0,2.5.0,2.6.0,2.7.0,2.8.0,2.9.0,2.10.0');
assert.equal(ruleSets[NEW][1],'덜 이은 패');assert.equal(ruleSets[NEW][2],herbRules);
for(const [value,level] of [[null,NEW],['',NEW],['9.9.9',NEW],['2.10.0',NEW],['2.9.0',OLD],['2.2.0',0]]){stored.value=value;assert.equal(rulesLevel(),level,'stored '+value)}
// The numbers that cards/VERSIONS.md gives. The rest of this file reads them from HS.
same(HS,{...RS,goal:[1,1,1,1,1,1],life:.5});
assert.throws(()=>herbRules(raw[DECK],DECK),/Unrecognized rest rule/);
assert(html.includes('<title>한의학 게임 2.10.0</title>')&&html.includes("text('기록판  2.10.0'")&&html.includes("version:'2.10.0'"));

const noop=()=>{};
const cutoff='resize();paint();requestAnimationFrame(frame)';
// A canvas that accepts every call. Drawn text is kept.
const inked=[];
const ink=name=>new Proxy(function(){},{get:(t,k)=>k==='width'?40:k===Symbol.toPrimitive?()=>0:k==='then'?undefined:ink(k),set:()=>true,
 apply:(t,me,args)=>{if(name==='fillText')inked.push(String(args[0]));return ink()}});
const canvas={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),addEventListener:noop,appendChild:noop,querySelector:()=>canvas,querySelectorAll:()=>[],setAttribute:noop,style:{},getContext:()=>ink(),width:1600,height:900};
function ruled(i,level){let s=raw[i];for(const [,,rule] of ruleSets.slice(1,level+1))s=rule(s,i);return i===0?balanceMeridian(s):s}
const programs=new Map();
// mem is the browser's storage: the same one carries what a play stored to the next play.
function play(scenario,{level=NEW,mem={}}={}){
 let val=42,t=1000;const log=[],raid=makeRaid(DECK),segments=new Map(),errors=[],chip={textContent:''};
 const raidUI={key:noop,showHit:noop,paused:()=>false,blocked:()=>false,finish:noop,draft:()=>false,cast:(r,...p)=>raid.cast(r.raid,...p),enter:r=>{if(r.raid)raid.enter(r.raid,r.stage)},resolve:(r,e)=>{if(r.raid)raid.resolve(r.raid,e)}};
 const journal=makeJournal(DECK,{put:s=>segments.set(s.key,structuredClone(s))},()=>t+=10,()=>t+1500000000000,()=>true);journal.error=e=>errors.push(e.stack.split('\n').slice(0,4).join('\n'));
 const scope={raidUI,assert,same,log,chip,window:null,parent:{document:{getElementById:id=>id==='adaptive'?chip:null}},__inked:inked,document:{hidden:false,hasFocus:()=>true,createElement:()=>canvas,getElementById:()=>canvas,body:canvas,addEventListener:noop},frameElement:{id:'collectionGame',raidUI,journal,rules:ruleSets[level][0]},
  localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),performance:{now:()=>t},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,addEventListener:noop,
  innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},console};
 scope.window=scope;scope.Math=Object.create(Math);scope.Math.random=()=>((val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296);
 if(!programs.has(level)){const code=wireStats(wireChild(ruled(DECK,level),DECK),DECK).split('<script>').at(-1).split('</script>')[0];assert(code.includes(cutoff));programs.set(level,code.slice(0,code.lastIndexOf(cutoff)))}
 inked.length=0;
 const program=programs.get(level)+'\n{'+START+scenario+'\n}\n})();';
 try{vm.runInNewContext(program,scope,{filename:'game.js',timeout:60000})}
 catch(e){
  const at=+(e.stack.match(/game\.js:(\d+)/g)||[]).map(m=>m.split(':')[1]).find(n=>n>programs.get(level).split('\n').length);
  console.error('rules',ruleSets[level][0],e.message,'\n ',at?program.split('\n')[at-1].trim().slice(0,300):'');throw Error('Scenario failed')
 }
 journal.end();assert(!errors.length,errors[0]);
 return {log,chip:chip.textContent,segments:[...segments.values()]}
}
// A scenario is the body of a function. It runs inside the game, after the lines of open().
const body=fn=>{const lines=fn.toString().split('\n');assert(lines.length>2,'a scenario is written over several lines');return lines.slice(1,-1).join('\n')};
function open(){
 Object.assign(db,{audio:false,music:false,pad:false,reduced:true,taught:true});
 const begin=(pack,seed)=>{rank=1;school=0;choosePack=pack;daily=false;start(seed,false,false)};
 const written=()=>{paint();cache.clear();window.__inked.length=0;paint();return window.__inked.slice()};
 // A line that grows by cards linked to one of its cards, from the given pair or from the first pair that links.
 const line=(n=maxHand(),from=null)=>{
  const ids=from?from.slice():[];
  if(!ids.length)find:for(const a of g.hand)for(const b of g.hand)if(a!==b&&bonds[a][b].length){ids.push(a,b);break find}
  assert(ids.length>1,'no linked pair in '+g.hand);
  for(const x of g.hand)if(ids.length<n&&!ids.includes(x)&&ids.some(a=>bonds[a][x].length))ids.push(x);
  return ids
 };
 const hand=(ids,bet=-1)=>{g.sel=ids.slice();g.bet=bet;submit();const v=g.report;return [...new Set(v.hits.flatMap(h=>[h.e.a,h.e.b]))]};
 // Plays some hands and clears the gate with the last one. What was shown and what was linked comes back.
 const gate=(hands=2,each=null)=>{
  const shown=new Set(),linked=new Set();
  for(let k=1;k<=hands;k++){
   for(const x of g.hand)shown.add(x);
   assert.equal(new Set(g.hand).size,9);assert(new Set(inHandLinks(g.hand)).size>0,'a hand without a link');
   for(const x of hand(line()))linked.add(x);
   g.points=k<hands?0:target();each?.();advance(true)
  }
  assert.equal(scene,'shop');if(g.stage<8){if(layer)modal();proceed()}
  return {shown:[...shown],linked:[...linked]}
 };
 // A save that was played for long: the ten cards with the most relations of a pack carry forty links or so each.
 const busy=()=>all.slice().sort((a,b)=>near[b].length-near[a].length||a-b).slice(0,10);
 const played=()=>{for(const x of busy())for(const e of near[x].slice(0,20))db.seen[markId(e)]={n:2,ok:0,bad:0};if(typeof lifeLinks==='function')lifeNow=null};
}
const START=body(open)+'\n';


// 1. The count, and how it weighs in a draw.
const COUNT=body(()=>{
 begin(0,31001);
 const hub=busy()[0],[e,f]=near[hub],set=(e,n)=>{db.seen[markId(e)]={n,ok:0,bad:0};lifeNow=null},own=restBook();
 assert(near[hub].length>20,'a class card');same(all.filter(x=>lifeOf(x)!==1),[],'nothing was linked yet');assert.equal(lifeTop(),'');
 set(e,1);assert.equal(lifeOf(hub),1/1.5);assert.equal(lifeOf(other(e,hub)),1/1.5,'both cards of the relation');assert.equal(lifeTop(),'','one link is not much');
 set(f,1);assert.equal(lifeOf(hub),1/2);assert.equal(lifeOf(other(f,hub)),1/1.5);assert.equal(all.filter(x=>lifeOf(x)!==1).length,3);
 set(e,6);set(f,4);assert.equal(lifeOf(hub),1/6);assert.equal(lifeTop(),name(hub)+' 10번 · '+name(other(e,hub))+' 6번 · '+name(other(f,hub))+' 4번');
 // A relation with a direction counts for both of its cards too.
 const way=edges.find(q=>q.t===4&&![q.a,q.b].some(x=>lifeLinks()[x]));set(way,2);same([lifeOf(way.a),lifeOf(way.b)],[.5,.5]);
 // It multiplies the weight of the ledger and stays when the ledger has forgotten the card.
 own.t=10;own.c={[hub]:[10,1]};assert.equal(restWeight(own,hub),RS.low/6);own.t=300;assert(Math.abs(restWeight(own,hub)-1/6)<1e-9,'after three hundred gates');
 // Draws: a sixth of the weight for cards, and the product of both cards for relations.
 const free=all.find(x=>!lifeLinks()[x]&&!bonds[hub][x].length&&!bonds[x][hub].length),one=near[free].find(q=>!lifeLinks()[other(q,free)]);
 const share=(p,q)=>{let n=0;for(let k=0;k<6000;k++)if(restPick([p,q])===p)n++;return n/6000};
 const card=share(hub,free),pair=share(e,one);
 assert(Math.abs(card-1/7)<.02,'drawn '+card);assert(Math.abs(pair-1/25)<.012,'relation drawn '+pair);
 // What a relation adds to a hand: a gain shrinks by both cards, a loss does not.
 assert(Math.abs(lifeValue(e,2)-2*Math.sqrt(1/6*1/4))<1e-9);assert.equal(lifeValue(e,-2),-2);assert.equal(lifeValue(one,2),2);
 // The daily draw and the first gate of the tutorial run know nothing of it.
 const plain=()=>{const s=[1,2,3,4,5,6,7,8].every(n=>{g.seed=n*7919;const u=restPick(all);g.seed=n*7919;return u===pick(all)});return [s,lifeValue(e,2)===2]};
 same(plain(),[false,false]);g.daily=true;same(plain(),[true,true]);g.daily=false;g.intro=true;same(plain(),[true,true]);g.stage=1;same(plain(),[false,false]);
 // The count of a hand is there for the next one, and it stays with its pack.
 begin(0,31002);const was=lifeLinks().slice(),laid=hand(line()),now=lifeLinks();
 same(all.filter(x=>now[x]>was[x]),laid.slice().sort((a,b)=>a-b));same(all.filter(x=>now[x]<was[x]),[]);
 begin(2,31003);assert.equal(lifeLinks().length,cards.length);same(all.filter(x=>lifeLinks()[x]),[]);begin(0,31004);same(lifeLinks(),now)
});
// 2. What is dealt from a save that was played for long. Nothing rests: the ledger is far behind. For the ten busy cards,
// the other cards with links and those with none: how often one of them is dealt, in percent of the hands.
const DEALT=body(()=>{
 loadPack(0);played();
 const n=all.map(x=>sum(near[x].map(e=>db.seen[markId(e)]?.n||0))),top=busy(),groups=[top,all.filter(x=>n[x]&&!top.includes(x)),all.filter(x=>!n[x])];
 const dealt=all.map(()=>0);let hands=0,without=0,links=[];
 const see=(list=g.hand)=>{hands+=list.length/9;for(const x of list)dealt[x]++};
 for(let s=1;s<=70;s++){
  db.rest={0:{t:200,c:{}}};db.rotation={};db.combo={};
  begin(0,9000+s);see();without+=!g.hand.some(x=>top.includes(x));links.push(inHandLinks(g.hand).length);
  for(let k=0;k<2;k++){const laid=line(5),base=g.hand.filter(x=>!laid.includes(x));g.hand=base.slice();refill(false,laid);see(g.hand.filter(x=>!base.includes(x)));links.push(inHandLinks(g.hand).length)}
 }
 log.push(groups.map(list=>Math.round(1000*sum(list.map(x=>dealt[x]))/list.length/hands)/10),Math.round(100*without/70),links.sort((a,b)=>a-b)[floor(links.length/10)],groups.map(l=>l.length))
});
// 3. The review. Twelve relations were missed among the busy cards and twelve among cards without a link. How many of the
// two kinds the opening hands bring back.
const REVIEW=body(()=>{
 loadPack(0);played();
 const n=all.map(x=>sum(near[x].map(e=>db.seen[markId(e)]?.n||0))),top=busy(),some=list=>list.filter((e,k)=>k%Math.floor(list.length/12)===0).slice(0,12);
 const old=some(edges.filter(e=>top.includes(e.a)||top.includes(e.b))),fresh=some(edges.filter(e=>!n[e.a]&&!n[e.b]));same([old.length,fresh.length],[12,12]);
 const back=[0,0];
 for(let s=1;s<=120;s++){
  db.rest={0:{t:200,c:{}}};db.combo={};
  db.rotation={0:{tick:20,items:Object.fromEntries(old.concat(fresh).map(e=>[e.id,{mode:1,level:0,at:5,day:1}])),recent:[]}};
  begin(0,12000+s);const ids=inHandLinks(g.hand);
  back[0]+=old.filter(e=>ids.includes(e.id)).length;back[1]+=fresh.filter(e=>ids.includes(e.id)).length
 }
 log.push(back)
});
// 4. The resting cards on this deck: what is dealt after a link, over gates and runs.
const DEAL=body(()=>{
 const runs=[];
 for(const pack of [0,1,2,3,4,5])for(let s=0;s<4;s++){
  const gates=[];
  for(let r=0;r<2;r++){begin(pack,1000*pack+100*s+r+1);for(let k=0;k<9;k++)gates.push(gate(1+(k+s)%3))}
  runs.push([pack,cards.length,gates])
 }
 log.push(runs)
});
// The same under stress, part by part: two cards of three rest, every relation among them was missed, and so were three
// relations among the others. The numbers are percent: resting cards among the opening cards and among the refilled ones,
// hands that hold a relation which should wait, hands that hold a missed relation which may come back.
const CROWD=body(()=>{
 const n=[[0,0],[0,0],[0,0],[0,0]],add=(k,part,of=1)=>{n[k][0]+=+part;n[k][1]+=of};
 for(let s=1;s<=80;s++){
  loadPack(0);
  const set=new Set(all.filter((x,k)=>(k*7+s*5+floor(k/3))%3<2)),among=edges.filter(e=>set.has(e.a)&&set.has(e.b)),
        awake=edges.filter(e=>!set.has(e.a)&&!set.has(e.b)).filter((e,k)=>k%5===s%5).slice(0,3);
  db.rest={0:{t:10,c:Object.fromEntries([...set].map(x=>[x,[10,1]]))}};
  db.rotation={0:{tick:20,items:Object.fromEntries(among.concat(awake).map(e=>[e.id,{mode:1,level:0,at:5,day:1}])),recent:[]}};
  const holds=list=>list.some(e=>g.hand.includes(e.a)&&g.hand.includes(e.b)),both=()=>{add(2,holds(among));add(3,holds(awake))};
  begin(0,9000+s);add(0,g.hand.filter(x=>set.has(x)).length,9);both();
  if(s%2)for(const e of among)g.study[e.id]={id:e.id,miss:true,due:0};
  for(let k=0;k<2;k++){
   const laid=g.hand.filter(x=>!set.has(x)).slice(0,5),base=g.hand.filter(x=>!laid.includes(x)&&!awake.some(e=>e.a===x||e.b===x)).slice(0,4);
   g.hand=base.slice();refill(false,laid);add(1,g.hand.filter(x=>!base.includes(x)&&set.has(x)).length,9-base.length);both()
  }
 }
 log.push(n.map(([a,b])=>Math.round(1000*a/b)/10))
});
// A missed relation. The pair is laid first and named with a kind it does not have.
const MISS=body(()=>{
 for(const pack of [0,2,4])for(let s=1;s<=5;s++){
  begin(pack,7000+s);gate(1);
  const [a,b]=line(2),kinds=bonds[a][b].map(e=>e.t),wrong=[0,1,2,3,4,5].find(t=>!kinds.includes(t));
  hand([a,b],wrong);const missed=Object.values(g.study).filter(o=>o.miss).map(o=>edges[o.id]);
  assert.equal(missed.length,1);const e=missed[0],rested=[a,b].filter(x=>x===e.a||x===e.b).length;
  g.points=0;advance(true);
  // Hands until both cards of the relation are dealt together.
  const here=()=>g.hand.includes(e.a)&&g.hand.includes(e.b);let back=here()?0:null;
  for(let k=1;k<=5&&back===null;k++){
   for(let n=0;n<2&&back===null;n++){
    // A pair that leaves the cards of the relation alone.
    let two=null;for(const p of g.hand)for(const q of g.hand)if(!two&&p!==q&&bonds[p][q].length&&![p,q].includes(e.a)&&![p,q].includes(e.b))two=[p,q];
    hand(two||line(2));g.points=n?target():0;advance(true);
    if(n){if(layer)modal();proceed()}
    if(here())back=n?k:k-1
   }
  }
  log.push([pack,s,rested,back])
 }
});
// 5. Goals of every gate, by pack.
const GOALS=body(()=>{
 for(let p=0;p<6;p++){begin(p,29009);const row=[];for(let k=0;k<11;k++){g.stage=k;row.push(target())}log.push(row);g.stage=0}
});
// 6. The daily challenge, hand by hand, and the first gate of the tutorial run, from a save that was played for long.
const DAILY=body(()=>{
 for(let p=0;p<6;p++){loadPack(p);played()}
 daily=true;start(20261228+(window.__day||0),false,false);assert(g.daily);const rows=[[g.pack,target(),fitOf()]];
 rows.push(chip.textContent);
 for(let k=0;k<9;k++){rows.push(g.hand.slice());hand(line());g.points=0;advance(true);rows.push(g.hand.slice());g.sel=g.hand.slice(0,2);if(g.redraw){discard();rows.push(g.hand.slice())}hand(line());g.points=target();advance(true);if(g.stage<8){if(layer)modal();proceed()}}
 log.push(rows)
});
const TEACH=body(()=>{
 for(let p=0;p<6;p++){loadPack(p);played()}
 for(let p=0;p<6;p++){
  rank=1;school=0;choosePack=p;daily=false;start(4242+p,true);assert(g.intro);if(layer)modal();
  const rows=[g.hand.slice()];
  for(let n=0;n<2;n++){hand(line());g.points=0;advance(true);rows.push(g.hand.slice())}
  hand(line());g.points=target();advance(true);const goals=[target()];if(layer)modal();proceed();goals.push(target());log.push([rows,goals])
 }
});
// 7. A cleared run and the fit.
const CLIMB=body(()=>{
 begin(0,31337);const plan=[1,2,3,4,1,2,3,1,2];let spare=0,gates=0,peek=0;
 for(const n of plan)gate(n,()=>{
  if(g.points<target())return;
  const a=g.fitRun?.now;if(!a)return;
  if(a.peek>0||a.links>0&&a.alone/a.links<FIT.share)peek++;else if(g.left>0){gates++;spare+=g.left}
 });
 assert.equal(g.stage,8);assert(g.fitMove);log.push({spare,gates,peek,from:g.fitMove.from,to:g.fitMove.to})
});
// 8. What the player sees.
const SEEN=body(()=>{
 setup();assert(!written().some(t=>t.includes('쉬는 패')||t.includes('덜 나와')),'nothing was linked yet');assert.equal(chip.textContent,'맞춤 손패');
 loadPack(0);played();setup();const names=lifeTop();assert.equal(names.split(' · ').length,3);assert.equal(names.split(' · ')[0],name(busy()[0])+' '+Math.max(...lifeLinks())+'번');
 assert(written().includes('많이 이은 패일수록 덜 나와.   ·   '+names),'links, and nothing that rests');
 begin(0,29009);gate(2);gate(1);const resting=restCount();assert(resting>0);assert.equal(chip.textContent,'쉬는 패 '+resting+'장');
 log.push(tutorials.map(p=>p.slice()));
 go('home');setup();const later=restCount(1),words=written();assert(later>0);
 assert(words.includes('쉬는 패  '+later+'장   ·   많이 이은 패일수록 덜 나와.   ·   '+lifeTop()),words.join(' | '));
 assert(words.some(t=>t.startsWith('맞춤 난이도  ×')&&t.endsWith('제출을 많이 남기고 완주할수록 크게 올라.')));
 loadPack(3);choosePack=3;assert(!written().some(t=>t.includes('덜 나와')),'a pack without links');
 for(let p=0;p<6;p++){loadPack(p);played()}
 setup(true);assert(lifeTop()&&!written().some(t=>t.includes('덜 나와')),'the daily challenge');daily=false
});
// 9. A run between the versions.
const SAVED=body(()=>{
 begin(0,777);gate(2);log.push([target(),g.hand.slice(),g.stage]);save()
});
const GOESON=body(()=>{
 assert(g,'a saved run');resume();if(layer)modal();log.push([target(),g.hand.slice(),g.stage]);gate(1);log.push(target());save()
});


const kept=mem=>JSON.parse(mem[SLOT]);
play(COUNT);
// 2.
const [[hub,some,none],without,thin,sizes]=play(DEALT).log,[[hubWas,someWas,noneWas],withoutWas]=play(DEALT,{level:OLD}).log;
assert(hubWas>noneWas*1.1,'2.9.0 deals the busy cards the most: '+[hubWas,someWas,noneWas]);
assert(hub<none*.12&&hub<hubWas*.15,'busy cards '+hubWas+' to '+hub+', others '+none);assert(some<none&&none>noneWas,'the fewer links, the more: '+[hub,some,none]);
assert(without>60&&withoutWas<30,'opening hands without a busy card '+withoutWas+' to '+without);assert(thin>=2,'one hand of ten has fewer links than '+thin);
// 3.
const [oldBack,freshBack]=play(REVIEW).log[0],[oldWas,freshWas]=play(REVIEW,{level:OLD}).log[0];
assert(freshBack>oldBack*6,'missed relations back, busy and fresh: '+[oldBack,freshBack]);assert(freshBack/oldBack>2*freshWas/oldWas,'2.9.0: '+[oldWas,freshWas]);assert(oldBack>0,'they still come back');
// 4.
// The next two gates, and the third. The cards that are dealt anyway stand beside them.
const rate=(level)=>{
 const by={};
 for(const [pack,count,gates] of play(DEAL,{level}).log[0]){
  const r=by[pack]??={near:[0,0],second:[0,0],third:[0,0],other:[0,0],run:[0,0]};
  gates.forEach((now,k)=>{
   if(!k)return;
   const past=n=>new Set(gates.slice(Math.max(0,k-n),k).flatMap(q=>q.linked)),one=past(1),two=past(2),three=past(3);
   for(let x=0;x<count;x++){const c=now.shown.includes(x),add=v=>{v[0]+=c;v[1]++};if(one.has(x))add(k===9?r.run:r.near);else if(two.has(x))add(r.second);else if(three.has(x))add(r.third);else if(k>3)add(r.other)}
  })
 }
 return Object.values(by).map(r=>Object.fromEntries(Object.entries(r).map(([k,[a,n]])=>[k,Math.round(1000*a/n)/10])))
};
const was=rate(OLD),now=rate(NEW);
now.forEach((r,p)=>{
 assert(r.near<=1&&r.second<=2&&r.run<=1,'pack '+p+' deals linked cards again: '+JSON.stringify(r));
 assert(r.third>0&&r.third<r.other*.6&&r.other>was[p].other,'pack '+p+' brings them back slowly, and the others more: '+JSON.stringify([r,was[p]]))
});
const mean=(list,k)=>list.reduce((a,r)=>a+r[k],0)/list.length;
assert(mean(was,'near')>5&&mean(was,'second')>9,'2.9.0 deals them '+JSON.stringify(was));
const crowd=play(CROWD).log[0];
assert(crowd[0]<12&&crowd[1]<12&&crowd[2]<25&&crowd[3]>70,'the crowded draw '+crowd);
const missed=play(MISS).log,before=play(MISS,{level:OLD}).log;
assert(missed.every(r=>r[3]===null||r[3]>=3),'a missed relation came back early '+JSON.stringify(missed));
assert(missed.filter(r=>r[3]===3).length>=missed.length*.8,'and is dealt in the third gate '+JSON.stringify(missed));
assert(before.filter(r=>r[3]!==null&&r[3]<=1).length>=before.length*.5,'2.9.0 brings it back at once '+JSON.stringify(before));
// 5. The goals are those of 2.9.0 in every pack.
const goals=play(GOALS).log,plain=play(GOALS,{level:OLD}).log;same(goals,plain);
// 6.
for(let day=0;day<6;day++){
 const at='window.__day='+day+';\n',a=play(at+DAILY).log[0];
 same(a,play(at+DAILY,{level:OLD}).log[0],'the daily challenge of day '+day);assert.equal(a[1],'오늘의 고정 패')
}
same(play(TEACH).log,play(TEACH,{level:OLD}).log,'the first gate of the tutorial run, and its goals');
// 7.
const fits=x=>({[fitKey]:JSON.stringify({'2/0':{x,n:1,at:1}})});
const climbed=play(CLIMB,{mem:fits(1.06)}).log[0],step=play(CLIMB,{level:OLD,mem:fits(1.06)}).log[0];
assert(climbed.spare>climbed.gates&&climbed.gates>3);
assert.equal(climbed.to,fitNext(1.06,{won:true,gate:9,ease:climbed.spare*HS.spare,peek:climbed.peek}));
assert.equal(step.to,fitNext(1.06,{won:true,gate:9,ease:step.gates,peek:step.peek}));assert(climbed.to>step.to);
// 8.
const pages=play(SEEN).log[0],pagesWas=play('log.push(tutorials.map(p=>p.slice()));',{level:OLD}).log[0];
assert.equal(pages.length,pagesWas.length+1);same(pages.slice(0,-1),pagesWas);
const page=pages.at(-1);assert.equal(page[0],'덜 이은 패');assert.equal(page.length,pagesWas.at(-1).length);assert(page.every(text=>text));
assert.equal(HS.rest,2,'the page says two gates');assert.equal(HS.most,5,'and five at the most');assert(page[2].includes('두 관문')&&page[3].includes('다섯 관문'));
assert.equal(1/(1+HS.life*2),1/2,'the page says half after two links');assert.equal(1/(1+HS.life*10),1/6,'and a sixth after ten');assert(page[3].includes('두 번이면 절반, 열 번이면 6분의 1'));
// 9. A run goes on under either version with the same goals, and 2.9.0 leaves the ledger as it is.
const mem={};const left=play(SAVED,{level:OLD,mem}).log[0];
for(const level of [NEW,OLD,NEW]){
 const row=play(GOESON,{level,mem});same(row.log[0],[plain[0][left[2]],...left.slice(1)],'a run that goes on under '+ruleSets[level][0]);
 assert(row.segments.every(s=>s.rules===ruleSets[level][0]&&s.goal===plain[0][s.n-1]));left.splice(1,2,...JSON.parse(JSON.stringify([kept(mem).run.hand,kept(mem).run.stage])))
}
const mine={},stopped=play(SAVED,{mem:mine}).log[0],ledger=JSON.stringify(kept(mine).rest);
same(play(GOESON,{level:OLD,mem:mine}).log[0],stopped);assert.equal(JSON.stringify(kept(mine).rest),ledger,'2.9.0 leaves the ledger as it is');
play(GOESON,{mem:mine});assert.equal(kept(mine).rest[0].t,3);
// The links of a run count, whichever rules it was played under.
const long={};play(SAVED,{level:OLD,mem:long});const links=Object.values(kept(long).seen).reduce((a,t)=>a+t.n,0);
assert(links>0);assert.equal(play('loadPack(0);log.push(sum(lifeLinks()));',{mem:long}).log[0],2*links,'each link counts for two cards');
// 10. The other five decks, and this one under 2.9.0.
for(let i=0;i<6;i++)if(i!==DECK)assert.equal(ruled(i,NEW),ruled(i,OLD),'deck '+(i+1)+' is the same game under 2.9.0 and 2.10.0');
assert.equal(ruled(DECK,OLD),ruled(DECK,OLD-1),'2.9.0 leaves this deck as it was');

const show=list=>['near','second','run','third','other'].map(k=>mean(list,k).toFixed(1)).join(' / ');
console.log('2.10.0: dealt per hundred hands, the '+sizes[0]+' busiest cards / other linked cards / cards without a link: '+[hub,some,none].join(' / ')+' (2.9.0: '+[hubWas,someWas,noneWas].join(' / ')+'); opening hands without a busy card '+without+'% ('+withoutWas+'%)');
console.log('missed relations brought back, among busy cards / among fresh ones: '+oldBack+' / '+freshBack+' ('+oldWas+' / '+freshWas+')');
console.log('linked cards dealt in the next gate / the one after / the first gate of the next run / the third gate / other cards, %: '+show(now)+' ('+show(was)+')');
console.log('missed relations back in the third gate '+missed.filter(r=>r[3]===3).length+' of '+missed.length+'; fit after a cleared run x'+climbed.to+' (x'+step.to+')');
