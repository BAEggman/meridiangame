// Run with: node cards/check-rest.cjs
// 2.9.0: resting cards and higher goals in 방제패 (deck 6), through the same load-time pipeline the hub uses:
// the chosen rule versions in order -> wireChild -> wireStats.
//  - A card that was linked is hardly dealt in the rest of its gate and in the next two, then it comes back. More links
//    make a longer rest. The ledger goes on from run to run, pack by pack, and starts from the hands the save remembers.
//  - A missed relation waits for the same two gates and is dealt in the third.
//  - Goals are higher by pack from the next run on, and a cleared run raises the fit by every play left over.
//  - The daily challenge and the first gate of the tutorial run are dealt as under 2.8.0. A run saved under 2.8.0 keeps
//    its goals. The other five decks are the same games under 2.8.0 and 2.9.0.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats})',{crypto:require('node:crypto').webcrypto});
const stored={value:null};
const {balanceMeridian,restRules,RS,FIT,fitKey,fitNext,ruleSets,rulesLevel}=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n'+html.slice(html.indexOf('const isClassic='),html.indexOf('function openGame('))+'\n;({balanceMeridian,restRules,RS,FIT,fitKey,fitNext,ruleSets,rulesLevel})',{localStorage:{getItem:()=>stored.value},URLSearchParams,location:{search:''},console});
const raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
const same=(a,b,why)=>assert.equal(JSON.stringify(a),JSON.stringify(b),why);
const NEW=7,OLD=6,DECK=5,SLOT='Bangje.cards.1';

// The chooser: eight versions. The newest is the default, and it is written on top of 2.8.0 for one deck.
assert.equal(ruleSets.map(r=>r[0]).join(),'2.2.0,2.3.0,2.4.0,2.5.0,2.6.0,2.7.0,2.8.0,2.9.0');
assert.equal(ruleSets[NEW][1],'쉬는 패');assert.equal(ruleSets[NEW][2],restRules);
for(const [value,level] of [[null,NEW],['',NEW],['9.9.9',NEW],['2.9.0',NEW],['2.8.0',OLD],['2.2.0',0]]){stored.value=value;assert.equal(rulesLevel(),level,'stored '+value)}
assert.throws(()=>restRules(raw[DECK],DECK),/Unrecognized rest rule/);
assert(html.includes('<title>한의학 게임 2.9.0</title>')&&html.includes("text('기록판  2.9.0'")&&html.includes("version:'2.9.0'"));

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
}
const START=body(open)+'\n';

// 1. The ledger: what a link adds, how long a card rests, how it weighs in a draw.
const LEDGER=body(()=>{
 begin(0,29009);
 const b={t:10,c:{}},left=()=>[0,1,2,3,4,5,6].map(k=>{b.t=b.c[3][0]+k;const v=restLeft(b,3);b.t=b.c[3][0];return v});
 restAdd(b,[3]);same(b.c,{3:[10,1]});same(left(),[3,2,1,0,0,0,0],'the first link: this gate and two more');
 b.t=13;same([restLeft(b,3),Math.round(restLoad(b,3)*1000)],[0,Math.round(1000*RS.fade**3)]);
 assert.equal(restWeight(b,3),1/(1+RS.slow*RS.fade**3));assert(restWeight(b,3)<.5,'awake, and still behind the others');assert.equal(restWeight(b,4),1);
 restAdd(b,[3]);same(b.c[3],[13,1.73]);same(left(),[4,3,2,1,0,0,0],'linked again');assert.equal(restWeight(b,3),RS.low);
 restAdd(b,[3]);same(b.c[3],[13,2.73]);same(left(),[5,4,3,2,1,0,0]);
 for(let k=0;k<9;k++)restAdd(b,[3]);same(left(),[6,5,4,3,2,1,0],'five gates at the most');
 // The draw: a card that rests comes up about RS.low as often as one that was never linked. Relations weigh by both cards.
 const own=restBook(),[x,y]=all;own.c={};own.t=50;own.c[x]=[50,1];
 let hits=0;for(let k=0;k<4000;k++)if(restPick([x,y])===x)hits++;
 assert(hits>4000*.03&&hits<4000*.07,'drawn '+hits);
 const e=edges.find(q=>q.a===x||q.b===x),f=edges.find(q=>![q.a,q.b].includes(x));hits=0;
 for(let k=0;k<4000;k++)if(restPick([e,f])===e)hits++;
 assert(hits>4000*.03&&hits<4000*.07,'relation drawn '+hits);
 same(restLast([x,y,all[2]]),[y,all[2],x]);assert(restHeld(e)&&!restHeld(f));
 assert.equal(restCost([x,y],[]),RS.cost);assert.equal(restCost([x,y],[x]),0,'a card that is kept costs nothing');
 own.t=52;assert(restHeld(e));own.t=53;assert(!restHeld(e),'review waits for the shortest rest');assert.equal(restCost([x],[]),RS.soft*RS.fade**3);assert(restCost([x],[])>0);
 own.c[x]=[53,3];own.t=56;assert(restLeft(own,x)>0&&!restHeld(e),'and no longer, however long the card rests');
 // One number of the stream for a draw, as before.
 const seed=g.seed;restPick([x,y]);const after=g.seed;g.seed=seed;pick([x,y]);assert.equal(g.seed,after);
 own.t=53;
 const plain=()=>{const s=[seed,seed+1,seed+2,seed+3].every(n=>{g.seed=n;const u=restPick(all);g.seed=n;return u===pick(all)});return [s,!restHeld(e),!restCost([x],[]),restLast([x,y])[0]===x]};
 same(plain(),[false,false,false,false]);
 g.daily=true;same(plain(),[true,true,true,true],'the daily draw');g.daily=false;
 g.intro=true;same(plain(),[true,true,true,true],'the first gate of the tutorial run');g.stage=1;same(plain(),[false,false,false,false],'and only that one')
});
// 2. What is dealt after a link, over gates and runs.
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
// 3. A missed relation. The pair is laid first and named with a kind it does not have.
const MISS=body(()=>{
 for(const pack of [0,3,5])for(let s=1;s<=5;s++){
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
// 4. Goals of every gate, by pack.
const GOALS=body(()=>{
 for(let p=0;p<6;p++){begin(p,29009);const row=[];for(let k=0;k<11;k++){g.stage=k;row.push(target())}log.push(row);g.stage=0}
});
// 5. The daily challenge, hand by hand, and the first gate of the tutorial run.
const DAILY=body(()=>{
 daily=true;start(20261228+(window.__day||0),false,false);assert(g.daily);const rows=[[g.pack,target(),fitOf()]];
 rows.push(chip.textContent);
 for(let k=0;k<9;k++){rows.push(g.hand.slice());hand(line());g.points=0;advance(true);rows.push(g.hand.slice());g.sel=g.hand.slice(0,2);if(g.redraw){discard();rows.push(g.hand.slice())}hand(line());g.points=target();advance(true);if(g.stage<8){if(layer)modal();proceed()}}
 log.push(rows)
});
const TEACH=body(()=>{
 for(let p=0;p<6;p++){
  rank=1;school=0;choosePack=p;daily=false;start(4242+p,true);assert(g.intro);if(layer)modal();
  const rows=[g.hand.slice()];
  for(let n=0;n<2;n++){hand(line());g.points=0;advance(true);rows.push(g.hand.slice())}
  hand(line());g.points=target();advance(true);const goals=[target()];if(layer)modal();proceed();goals.push(target());log.push([rows,goals])
 }
});
// 6. A cleared run and the fit.
const CLIMB=body(()=>{
 begin(0,31337);const plan=[1,2,3,4,1,2,3,1,2];let spare=0,gates=0,peek=0;
 for(const n of plan)gate(n,()=>{
  if(g.points<target())return;
  const a=g.fitRun?.now;if(!a)return;
  if(a.peek>0||a.links>0&&a.alone/a.links<FIT.share)peek++;else if(g.left>0){gates++;spare+=g.left}
 });
 assert.equal(g.stage,8);assert(g.fitMove);log.push({spare,gates,peek,from:g.fitMove.from,to:g.fitMove.to})
});
// 7. The ledger starts from the hands the save remembers, counts gates and stays with its pack.
const BOOK=body(()=>{
 loadPack(0);log.push(JSON.parse(JSON.stringify(restBook())));
 begin(0,5);log.push(db.rest[0].t,restCount());begin(1,5);log.push(db.rest[1].t,db.rest[0].t,Object.keys(db.rest[1].c).length);
 const linked=hand(line());same(Object.keys(db.rest[1].c).map(Number).sort((a,b)=>a-b),linked.slice().sort((a,b)=>a-b));
 assert(Object.values(db.rest[1].c).every(v=>v[0]===1&&v[1]===1));assert.equal(chip.textContent,'쉬는 패 '+linked.length+'장');log.push(linked.length);
 // A card that is laid with a pair and linked to nothing does not rest.
 begin(2,6);let laid=null;
 for(const a of g.hand)for(const b of g.hand)for(const c of g.hand)if(!laid&&new Set([a,b,c]).size===3&&bonds[a][b].length&&![[a,c],[b,c],[c,a],[c,b]].some(([p,q])=>bonds[p][q].length))laid=[a,b,c];
 assert(laid);hand(laid);same(Object.keys(db.rest[2].c).map(Number).sort((a,b)=>a-b),laid.slice(0,2).sort((a,b)=>a-b))
});
// 8. What the player sees.
const SEEN=body(()=>{
 setup();assert(!written().some(t=>t.includes('쉬는 패')),'nothing rests yet');assert.equal(chip.textContent,'맞춤 손패');
 begin(0,29009);assert.equal(chip.textContent,'맞춤 손패');const one=gate(2);
 same(all.filter(x=>restLeft(restBook(),x)>0),one.linked.slice().sort((a,b)=>a-b));gate(1);gate(1);
 const resting=all.filter(x=>restLeft(restBook(),x)>0);
 assert.equal(chip.textContent,'쉬는 패 '+resting.length+'장');
 log.push(tutorials.map(p=>p.slice()));
 go('home');assert.equal(chip.textContent,'맞춤 손패');
 setup();const later=all.filter(x=>restLeft(restBook(),x)>1).length,words=written();assert(later>0&&later<resting.length);
 assert(words.includes('쉬는 패  '+later+'장   ·   이은 패는 두 관문을 쉬고 돌아와. 자주 이은 패는 더 오래 쉬어.'),words.join(' | '));
 assert(words.some(t=>t.startsWith('맞춤 난이도  ×')&&t.endsWith('제출을 많이 남기고 완주할수록 크게 올라.')));
 go('home');resume();assert.equal(chip.textContent,'쉬는 패 '+resting.length+'장','a run that goes on');
 for(let p=0;p<6;p++)db.rest[p]={t:5,c:{3:[5,1]}};
 setup();assert(written().some(t=>t.startsWith('쉬는 패  1장')));setup(true);assert(restCount(1)===1&&!written().some(t=>t.includes('쉬는 패')));daily=false
});
// 9. A run between the versions.
const SAVED=body(()=>{
 begin(0,777);gate(2);log.push([target(),g.hand.slice(),g.stage]);save()
});
const GOESON=body(()=>{
 assert(g,'a saved run');resume();if(layer)modal();log.push([target(),g.hand.slice(),g.stage]);gate(1);log.push(target());save()
});

const kept=mem=>JSON.parse(mem[SLOT]);
play(LEDGER);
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
 assert(r.near<=4&&r.second<=5,'pack '+p+' deals linked cards again: '+JSON.stringify(r));
 assert(r.third>=5&&r.other>=12,'pack '+p+' does not bring them back: '+JSON.stringify(r));
});
const mean=(list,k)=>list.reduce((a,r)=>a+r[k],0)/list.length;
assert(mean(was,'near')>8&&mean(was,'second')>12,'2.8.0 deals them '+JSON.stringify(was));assert(mean(now,'near')<2&&mean(now,'second')<3&&mean(now,'run')<3);
assert(mean(now,'third')<mean(now,'other')*.75,'a card that was linked comes back slowly '+JSON.stringify(now));
const crowd=play(CROWD).log[0];
assert(crowd[0]<14&&crowd[1]<14.5&&crowd[2]<37&&crowd[3]>65,'the crowded draw '+crowd);
// 3.
const missed=play(MISS).log,before=play(MISS,{level:OLD}).log;
assert(missed.every(r=>r[3]===null||r[3]>=3),'a missed relation came back early '+JSON.stringify(missed));
assert(missed.filter(r=>r[3]===3).length>=missed.length*.8,'and is dealt in the third gate '+JSON.stringify(missed));
assert(before.filter(r=>r[3]!==null&&r[3]<=1).length>=before.length*.5,'2.8.0 brings it back at once '+JSON.stringify(before));
// 4.
const goals=play(GOALS).log,plain=play(GOALS,{level:OLD}).log;
goals.forEach((row,p)=>row.forEach((v,k)=>assert(Math.abs(v-plain[p][k]*RS.goal[p])<=10*RS.goal[p],'goal of pack '+p+' gate '+(k+1)+': '+plain[p][k]+' to '+v)));
assert.equal(RS.goal.length,6);assert(RS.goal[0]>1&&RS.goal.every(x=>x>=1));
// 5.
for(let day=0;day<6;day++){
 const at='window.__day='+day+';\n',a=play(at+DAILY).log[0],b=play(at+DAILY,{level:OLD}).log[0];
 assert(Math.abs(a[0][1]-b[0][1]*RS.goal[a[0][0]])<=13);same(a[0][2],1);same(a.slice(1),b.slice(1),'the daily challenge of day '+day);assert.equal(a[1],'오늘의 고정 패')
}
same(play(TEACH).log,play(TEACH,{level:OLD}).log.map(r=>r),'the first gate of the tutorial run, and its goals');
// 6.
const fits=x=>({[fitKey]:JSON.stringify({'5/0':{x,n:1,at:1}})});
const climbed=play(CLIMB,{mem:fits(1.06)}).log[0],step=play(CLIMB,{level:OLD,mem:fits(1.06)}).log[0];
assert(climbed.spare>climbed.gates&&climbed.gates>3);
assert.equal(climbed.to,fitNext(1.06,{won:true,gate:9,ease:climbed.spare*RS.spare,peek:climbed.peek}));
assert.equal(step.to,fitNext(1.06,{won:true,gate:9,ease:step.gates,peek:step.peek}));assert(climbed.to>step.to);
// 7.
const sets=list=>({[SLOT]:JSON.stringify({combo:{0:Object.fromEntries(list.map(k=>[k,1]))},taught:true})});
const book=play(BOOK,{mem:sets(['1.2','3.4.5','2.6','7.900'])}).log;
same(book[0],{t:2,c:{1:[1,1],2:[2,1.9],3:[1,1],4:[1,1],5:[1,1],6:[2,1],7:[2,1]}});same(book.slice(1,3),[3,7]);same(book.slice(3,6),[1,3,0]);
// Ninety sets: the first thirty are of the cards 0 to 6, the rest of the cards above them.
const many=Array.from({length:90},(_,k)=>k<30?[k%6,k%6+1,100+k].join('.'):(k-23)%50+7+'.'+(k-22+7)),long=play(BOOK,{mem:sets(many)}).log[0];
assert.equal(long.t,30);assert(Math.min(...Object.keys(long.c).map(Number))>=7,'the last sixty sets');
same(play(BOOK).log[0],{t:0,c:{}});
// 8.
const pages=play(SEEN).log[0],pagesWas=play('log.push(tutorials.map(p=>p.slice()));',{level:OLD}).log[0];
assert.equal(pages.length,pagesWas.length+1);same(pages.slice(0,-1),pagesWas);
assert.equal(pages.at(-1)[0],'쉬는 패');assert.equal(pages.at(-1).length,pagesWas.at(-1).length);assert(pages.at(-1).every(text=>text));
assert.equal(RS.rest,2,'the pages say two gates');assert.equal(RS.most,5,'and five at the most');assert(pages.at(-1)[2].includes('두 관문')&&pages.at(-1)[3].includes('다섯 관문'));
// 9. A run of 2.8.0 keeps its goals under 2.9.0. A run of 2.9.0 has the old goals only while it is open under 2.8.0.
const mem={};const left=play(SAVED,{level:OLD,mem}).log[0];
for(const level of [NEW,OLD,NEW]){
 const row=play(GOESON,{level,mem});same(row.log[0].slice(0,1),[play(GOALS,{level:OLD}).log[0][row.log[0][2]]],'goals of the older run under '+ruleSets[level][0]);
 same(row.log[0].slice(1),left.slice(1));assert(row.segments.every(s=>s.rules===ruleSets[level][0]&&s.goal===plain[0][s.n-1]));left.splice(1,2,...JSON.parse(JSON.stringify([kept(mem).run.hand,kept(mem).run.stage])))
}
assert.equal(kept(mem).run.hard,undefined);
const mine={},hard=play(SAVED,{mem:mine}).log[0],ledger=JSON.stringify(kept(mine).rest);assert.equal(kept(mine).run.hard,RS.goal[0]);
const back=play(GOESON,{level:OLD,mem:mine}).log;same(back[0],[plain[0][1],...hard.slice(1)]);assert(hard[0]>back[0][0]);
assert.equal(JSON.stringify(kept(mine).rest),ledger,'2.8.0 leaves the ledger as it is');
const again=play(GOESON,{mem:mine}).log;assert.equal(again[0][0],goals[0][again[0][2]]);assert.equal(kept(mine).rest[0].t,3);
// 10. The other five decks.
for(let i=0;i<6;i++)if(i!==DECK)assert.equal(ruled(i,NEW),ruled(i,OLD),'deck '+(i+1)+' is the same game under 2.8.0 and 2.9.0');

const show=list=>['near','second','run','third','other'].map(k=>mean(list,k).toFixed(1)).join(' / ');
console.log('2.9.0: linked cards dealt in the next gate / the one after / the first gate of the next run / the third gate / other cards, %: '+show(now)+' (2.8.0: '+show(was)+')');
console.log('two cards of three resting: '+crowd[0]+'% of the opening cards, '+crowd[1]+'% of the refilled ones; hands with a relation that waits '+crowd[2]+'%, with one that is back '+crowd[3]+'%');
console.log('missed relations back in the third gate '+missed.filter(r=>r[3]===3).length+' of '+missed.length+'; goals x'+RS.goal.join(' ')+'; fit after a cleared run x'+climbed.to+' (2.8.0 x'+step.to+')');
