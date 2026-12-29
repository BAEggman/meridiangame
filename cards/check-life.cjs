// Run with: node cards/check-life.cjs [deck ...]   (1 성맥패, 2 풍뢰패, 4 영천패, 5 설한패 상한, 5w 설한패 온병)
// 2.11.0: the rules of 2.10.0 (check-herb.cjs) on the four decks that were left, through the same load-time pipeline the hub
// uses: the chosen rule versions in order -> wireChild -> wireStats.
//  - In each of them the cards that were linked the most are dealt the least, and linked cards rest for two gates.
//  - Every pack has its own goal. The daily challenge and the first gate of the tutorial run are dealt as under 2.10.0.
//  - What only one deck has: the opening pairs of 성맥패, the seventh pack of 풍뢰패, the two saves of 설한패.
//  - A run goes on between the versions. 백초패 and 방제패 are the same games under 2.10.0 and 2.11.0.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats})',{crypto:require('node:crypto').webcrypto});
const stored={value:null};
const {balanceMeridian,lifeRules,LS,HS,FIT,fitKey,fitNext,ruleSets,rulesLevel}=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n'+html.slice(html.indexOf('const isClassic='),html.indexOf('function openGame('))+'\n;({balanceMeridian,lifeRules,LS,HS,FIT,fitKey,fitNext,ruleSets,rulesLevel})',{localStorage:{getItem:()=>stored.value},URLSearchParams,location:{search:''},console});
const raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
const same=(a,b,why)=>assert.equal(JSON.stringify(a),JSON.stringify(b),why);
const NEW=9,OLD=8;
// goals: what cards/VERSIONS.md gives for each pack.
const GAMES=[
 {tag:'1',deck:0,name:'성맥패',slot:'seongmaek.observatory.1',goals:[.9,1,1]},
 {tag:'2',deck:1,name:'풍뢰패',slot:'Pungroe.journey.1',goals:[1,1,1,1.2,1,1,1]},
 {tag:'4',deck:3,name:'영천패',slot:'Yeongcheon.spring.1',goals:[1,.8,.8,1,1,.7]},
 {tag:'5',deck:4,name:'설한패 상한',slot:'Seolhan.cards.1',goals:[1,1,1.2,1.4,1,1]},
 {tag:'5w',deck:4,name:'설한패 온병',slot:'Seolhan.wen.1',goals:[1,.9,1.5,1.5,1.7,1],warm:true},
];

// The chooser: ten versions. The newest is the default, and it is written on top of 2.10.0 for four decks.
assert.equal(ruleSets.slice(0,NEW+1).map(r=>r[0]).join(),'2.2.0,2.3.0,2.4.0,2.5.0,2.6.0,2.7.0,2.8.0,2.9.0,2.10.0,2.11.0');
assert.equal(ruleSets[NEW][1],'네 패 더');assert.equal(ruleSets[NEW][2],lifeRules);
const LAST=ruleSets.length-1;
for(const [value,level] of [[null,LAST],['',LAST],['9.9.9',LAST],['2.11.0',NEW],['2.10.0',OLD],['2.2.0',0]]){stored.value=value;assert.equal(rulesLevel(),level,'stored '+value)}
same(Object.keys(LS),['0','1','3','4']);
for(const i in LS)same(LS[i],{...HS,goal:GAMES.filter(v=>v.deck===+i).flatMap(v=>v.goals)},'the numbers of deck '+i);
assert.throws(()=>lifeRules(raw[1],1),/Unrecognized rest rule/);
const version=ruleSets[LAST][0];assert(html.includes('<title>한의학 게임 '+version+'</title>')&&html.includes("version:'"+version+"'"));

const noop=()=>{};
const cutoff='resize();paint();requestAnimationFrame(frame)';
// A canvas that accepts every call. Drawn text is kept.
const inked=[];
const ink=name=>new Proxy(function(){},{get:(t,k)=>k==='width'?40:k===Symbol.toPrimitive?()=>0:k==='then'?undefined:ink(k),set:()=>true,
 apply:(t,me,args)=>{if(name==='fillText')inked.push(String(args[0]));return ink()}});
const canvas={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),addEventListener:noop,appendChild:noop,querySelector:()=>canvas,querySelectorAll:()=>[],setAttribute:noop,style:{},getContext:()=>ink(),width:1600,height:900};
function ruled(i,level){let s=raw[i];for(const [,,rule] of ruleSets.slice(1,level+1))s=rule(s,i);return i===0?balanceMeridian(s):s}
const programs=new Map();
let GAME=GAMES[0];
// mem is the browser's storage: the same one carries what a play stored to the next play.
function play(scenario,{level=NEW,mem={},game=GAME}={}){
 let val=42,t=1000;const DECK=game.deck,log=[],raid=makeRaid(DECK),segments=new Map(),errors=[],chip={textContent:''},key=DECK+'/'+level;
 const raidUI={key:noop,showHit:noop,paused:()=>false,blocked:()=>false,finish:noop,draft:()=>false,cast:(r,...p)=>raid.cast(r.raid,...p),enter:r=>{if(r.raid)raid.enter(r.raid,r.stage)},resolve:(r,e)=>{if(r.raid)raid.resolve(r.raid,e)}};
 const journal=makeJournal(DECK,{put:s=>segments.set(s.key,structuredClone(s))},()=>t+=10,()=>t+1500000000000,()=>true);journal.error=e=>errors.push(e.stack.split('\n').slice(0,4).join('\n'));
 const scope={raidUI,assert,same,log,chip,window:null,parent:{document:{getElementById:id=>id==='adaptive'?chip:null}},__inked:inked,document:{hidden:false,hasFocus:()=>true,createElement:()=>canvas,getElementById:()=>canvas,body:canvas,addEventListener:noop},frameElement:{id:'collectionGame',raidUI,journal,rules:ruleSets[level][0]},
  __first:!DECK,localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),performance:{now:()=>t},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,addEventListener:noop,
  innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},console};
 scope.window=scope;scope.Math=Object.create(Math);scope.Math.random=()=>((val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296);
 if(!programs.has(key)){const code=wireStats(wireChild(ruled(DECK,level),DECK),DECK).split('<script>').at(-1).split('</script>')[0];assert(code.includes(cutoff));programs.set(key,code.slice(0,code.lastIndexOf(cutoff)))}
 inked.length=0;
 const program=programs.get(key)+'\n{'+(game.warm?'switchExpedition();\n':'')+START+scenario+'\n}\n})();';
 try{vm.runInNewContext(program,scope,{filename:'game.js',timeout:60000})}
 catch(e){
  const at=+(e.stack.match(/game\.js:(\d+)/g)||[]).map(m=>m.split(':')[1]).find(n=>n>programs.get(key).split('\n').length);
  console.error(game.name,'rules',ruleSets[level][0],e.message,'\n ',at?program.split('\n')[at-1].trim().slice(0,300):'');throw Error('Scenario failed')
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
 const played=()=>{for(const x of busy())for(const e of near[x])db.seen[markId(e)]={n:Math.ceil(40/near[x].length),ok:0,bad:0};if(typeof lifeLinks==='function')lifeNow=null};
}
const START=body(open)+'\n';


// 1. The count, and how it weighs in a draw.
const COUNT=body(()=>{
 begin(0,31001);
 const hub=busy()[0],e=near[hub][0],f=near[hub].find(q=>other(q,hub)!==other(e,hub)),set=(e,n)=>{db.seen[markId(e)]={n,ok:0,bad:0};lifeNow=null},own=restBook();
 same(all.filter(x=>lifeOf(x)!==1),[],'nothing was linked yet');assert.equal(lifeTop(),'');
 set(e,6);set(f,4);assert.equal(lifeOf(hub),1/6);assert.equal(lifeOf(other(e,hub)),1/4,'both cards of the relation');assert.equal(all.filter(x=>lifeOf(x)!==1).length,3);
 assert.equal(lifeTop(),name(hub)+' 10번 · '+name(other(e,hub))+' 6번 · '+name(other(f,hub))+' 4번');
 own.t=300;own.c={[hub]:[10,1]};assert(Math.abs(restWeight(own,hub)-1/6)<1e-9,'after three hundred gates');own.t=10;assert.equal(restWeight(own,hub),RS.low/6,'and at rest');
 const free=all.find(x=>!lifeLinks()[x]&&!bonds[hub][x].length&&!bonds[x][hub].length);let n=0;
 own.c={};for(let k=0;k<6000;k++)if(restPick([hub,free])===hub)n++;assert(Math.abs(n/6000-1/7)<.02,'drawn '+n/6000);
 // The count of a hand is there for the next one, and it stays with its pack.
 begin(0,31002);const was=lifeLinks().slice(),laid=hand(line()),now=lifeLinks();
 same(all.filter(x=>now[x]>was[x]),laid.slice().sort((a,b)=>a-b));same(all.filter(x=>now[x]<was[x]),[]);
 begin(2,31003);assert.equal(lifeLinks().length,all.length);same(all.filter(x=>lifeLinks()[x]),[]);begin(0,31004);same(lifeLinks(),now)
});
// 2. What is dealt from a save that was played for long, pack by pack. Nothing rests: the ledger is far behind. The ten busy
// cards, the other cards with links and those with none: how often one of them is dealt, in percent of the hands.
const DEALT=body(()=>{
 for(let p=0;p<packNames.length;p++){
  loadPack(p);played();
  const n=all.map(x=>sum(near[x].map(e=>db.seen[markId(e)]?.n||0))),top=busy(),groups=[top,all.filter(x=>n[x]&&!top.includes(x)),all.filter(x=>!n[x])];
  const dealt=all.map(()=>0);let hands=0,links=[];
  const see=(list=g.hand)=>{hands+=list.length/9;for(const x of list)dealt[x]++};
  for(let s=1;s<=24;s++){
   db.rest={[p]:{t:200,c:{}}};db.rotation={};db.combo={};
   begin(p,9000+s);see();links.push(inHandLinks(g.hand).length);
   for(let k=0;k<2;k++){const laid=line(5),base=g.hand.filter(x=>!laid.includes(x));g.hand=base.slice();refill(false,laid);see(g.hand.filter(x=>!base.includes(x)));links.push(inHandLinks(g.hand).length)}
  }
  log.push([groups.map(list=>list.length?Math.round(1000*sum(list.map(x=>dealt[x]))/list.length/hands)/10:null),links.sort((a,b)=>a-b)[floor(links.length/10)],groups.map(l=>l.length)])
 }
});
// 3. The resting cards: what is dealt after a link, over gates and runs, in every pack.
const DEAL=body(()=>{
 const runs=[];
 for(let pack=0;pack<packNames.length;pack++)for(let s=0;s<2;s++){
  const gates=[];
  for(let r=0;r<2;r++){begin(pack,1000*pack+100*s+r+1);for(let k=0;k<9;k++)gates.push(gate(1+(k+s)%3))}
  runs.push([pack,all.length,gates])
 }
 log.push(runs)
});
// 4. Goals of every gate, by pack.
const GOALS=body(()=>{
 for(let p=0;p<packNames.length;p++){begin(p,29009);const row=[];for(let k=0;k<11;k++){g.stage=k;row.push(target())}log.push(row);g.stage=0}
});
// 5. The daily challenge, hand by hand, and the first gate of the tutorial run, from a save that was played for long.
const DAILY=body(()=>{
 for(let p=0;p<packNames.length;p++){loadPack(p);played()}
 daily=true;start(20261228+(window.__day||0),false,false);assert(g.daily);const rows=[[g.pack,fitOf()],target()];
 rows.push(chip.textContent);
 for(let k=0;k<9;k++){rows.push(g.hand.slice());hand(line());g.points=0;advance(true);rows.push(g.hand.slice());g.sel=g.hand.slice(0,2);if(g.redraw){discard();rows.push(g.hand.slice())}hand(line());g.points=target();advance(true);if(g.stage<8){if(layer)modal();proceed()}}
 log.push(rows)
});
const TEACH=body(()=>{
 for(let p=0;p<packNames.length;p++){loadPack(p);played()}
 for(let p=0;p<packNames.length;p++){
  rank=1;school=0;choosePack=p;daily=false;start(4242+p,true);if(!g.intro){assert(p>0&&window.__first,'only 성맥패 has packs without a tutorial run');continue}if(layer)modal();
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
// 7. What the player sees.
const SEEN=body(()=>{
 setup();assert(!written().some(t=>t.includes('쉬는 패')||t.includes('덜 나와')),'nothing was linked yet');assert.equal(chip.textContent,'맞춤 손패');
 loadPack(0);played();setup();const names=lifeTop();assert.equal(names.split(' · ').length,3);
 assert(written().includes('많이 이은 패일수록 덜 나와.   ·   '+names),'links, and nothing that rests');
 begin(0,29009);gate(2);gate(1);const resting=restCount();assert(resting>0);assert.equal(chip.textContent,'쉬는 패 '+resting+'장');
 log.push(tutorials.map(p=>p.slice()));
 go('home');setup();const later=restCount(1),words=written();assert(later>0);
 assert(words.includes('쉬는 패  '+later+'장   ·   많이 이은 패일수록 덜 나와.   ·   '+lifeTop()),words.join(' | '));
 assert(words.some(t=>t.startsWith('맞춤 난이도  ×')&&t.endsWith('제출을 많이 남기고 완주할수록 크게 올라.')));
 loadPack(2);choosePack=2;assert(!written().some(t=>t.includes('덜 나와')),'a pack without links');
 for(let p=0;p<packNames.length;p++){loadPack(p);played()}
 setup(true);assert(lifeTop()&&!written().some(t=>t.includes('덜 나와')),'the daily challenge');daily=false
});
// 8. A run between the versions, in the last pack.
const SAVED=body(()=>{
 begin(packNames.length-1,777);gate(2);log.push([target(),g.hand.slice(),g.stage]);save()
});
const GOESON=body(()=>{
 assert(g,'a saved run');resume();if(layer)modal();log.push([target(),g.hand.slice(),g.stage]);gate(1);log.push(target());save()
});
// 9. 성맥패: the pair that opens a run, with nothing dealt after it: 십이경맥 (해의 길), 교회혈 (달의 길) and both (별의 길),
// then the meridian of the other two packs. How often the third pair of meridians, the second pair of points and the first
// meridian open, in percent, and how many different ones do: in a new save, then with forty links on them.
const PAIRS=body(()=>{
 const rest=originalRefill;originalRefill=()=>{};
 const share=(clan,pack,mark,first)=>{
  begin(pack,5);g.clan=clan;let n=0;const met=new Set();
  for(let k=0;k<1500;k++){g.hand=[];firstDraw();const at=first(g.hand);met.add(at);n+=at===mark}
  return [Math.round(1000*n/1500)/10,met.size]
 };
 const least=(from,to)=>h=>Math.min(...h.filter(x=>x>=from&&x<to));
 const see=()=>[share(0,0,20,least(16,28)),share(1,0,2,least(0,8)),share(2,0,20,least(16,28)),share(2,0,2,least(0,8)),share(0,1,12,least(12,24)),share(0,2,12,least(12,24))];
 const wear=(pack,list)=>{loadPack(pack);for(const e of list)db.seen[markId(e)]={n:Math.ceil(40/list.length),ok:0,bad:0};lifeNow=null};
 const fresh=see();loadPack(0);
 const between=(x,y)=>edges.filter(e=>e.a===x&&e.b===y||e.a===y&&e.b===x);wear(0,between(20,21));log.push([fresh,see()]);
 loadPack(0);db.seen={};wear(0,between(2,3));loadPack(1);wear(1,near[0]);loadPack(2);wear(2,near[0]);log.push([fresh,see()]);originalRefill=rest
});
// 10. 설한패: 상한 and 온병 keep their links, their ledgers and their goals apart, also when both are open on the same pack.
const COURSES=body(()=>{
 const none=()=>all.filter(x=>lifeLinks()[x]);
 begin(2,1);assert.equal(g.hard,RS.goal[2]);
 loadPack(0);played();begin(0,1);assert.equal(g.hard,RS.goal[0]);gate(1);const cold=lifeLinks().slice(),rest=JSON.stringify(db.rest[0]);assert(sum(cold)>0&&lifeTop());
 switchExpedition();loadPack(0);same(none(),[],'온병 has no links yet');assert.equal(lifeTop(),'');assert(!db.rest?.[0]);
 begin(2,1);assert.equal(g.hard,RS.goal[8]);begin(0,1);assert.equal(g.hard,RS.goal[6]);gate(1);const warmed=lifeLinks().slice();assert(sum(warmed)>0&&sum(warmed)<sum(cold));
 switchExpedition();loadPack(0);same(lifeLinks(),cold);assert.equal(JSON.stringify(db.rest[0]),rest);
 switchExpedition();loadPack(0);same(lifeLinks(),warmed)
});


// 풍뢰패 stores a run on its seventh pack apart (check-maek.cjs).
const kept=(mem,slot)=>{const d=JSON.parse(mem[slot]);return {...d,run:d.run??d.maek?.run}};
const mean=(list,k)=>list.reduce((a,r)=>a+r[k],0)/list.length;
const chosen=process.argv.slice(2),list=chosen.length?GAMES.filter(v=>chosen.includes(v.tag)):GAMES;assert(list.length);
const show=(rows,keys)=>keys.map(k=>mean(rows,k).toFixed(1)).join(' / ');
for(GAME of list){
 const packs=GAME.goals.length,where=GAME.name+': ';
 play(COUNT);
 // 2.
 const dealt=play(DEALT).log,dealtWas=play(DEALT,{level:OLD}).log,rows=dealt.map(([[hub,some,none],thin,sizes],p)=>{
  const [[hubWas,,noneWas],thinWas]=dealtWas[p];
  assert(sizes[2]>0&&hub<none*.45&&hub<hubWas*.75&&some<none&&none>noneWas,where+'pack '+p+' deals '+[hub,some,none]+', 2.10.0 '+dealtWas[p][0]);
  assert(thin>=4&&thin>=thinWas-1,where+'one hand of ten has fewer links than '+thin);
  return {hub,some,none,hubWas,noneWas}
 });
 assert(mean(rows,'hub')<mean(rows,'none')*.25&&mean(rows,'hub')<mean(rows,'hubWas')*.45,where+show(rows,['hub','none','hubWas']));
 // 3. The next two gates, and the third. The cards that are dealt anyway stand beside them.
 const rate=level=>{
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
  assert(r.near<=4&&r.near<was[p].near*.25&&r.second<=7&&r.second<was[p].second*.25,where+'pack '+p+' deals linked cards again: '+JSON.stringify([r,was[p]]));
  assert(r.third>0&&r.third<r.other*.8&&r.other>was[p].other,where+'pack '+p+' brings them back slowly, and the others more: '+JSON.stringify([r,was[p]]))
 });
 assert(mean(now,'run')<2.5&&mean(was,'run')>5,where+'the first gate of the next run '+show(now,['run'])+', 2.10.0 '+show(was,['run']));
 // 4.
 const goals=play(GOALS).log,plain=play(GOALS,{level:OLD}).log;assert.equal(goals.length,packs);
 goals.forEach((row,p)=>row.forEach((v,k)=>assert(Math.abs(v-plain[p][k]*GAME.goals[p])<=5+5*GAME.goals[p],where+'goal of pack '+p+' gate '+(k+1)+': '+v+' of '+plain[p][k])));
 GAME.goals.forEach((x,p)=>assert.equal(goals[p][0]===plain[p][0],x===1));
 // 5. The hands of the daily challenge stay. Its goals follow the pack of the day.
 for(let day=0;day<6;day++){
  const at='window.__day='+day+';\n',a=play(at+DAILY).log[0],b=play(at+DAILY,{level:OLD}).log[0],[pack]=a[0];
  assert(Math.abs(a[1]-b[1]*GAME.goals[pack])<=5+5*GAME.goals[pack],where+'the goal of day '+day);a[1]=b[1];same(a,b,where+'the daily challenge of day '+day);assert.equal(a[2],'오늘의 고정 패')
 }
 same(play(TEACH).log,play(TEACH,{level:OLD}).log,where+'the first gate of the tutorial run, and its goals');
 // 6.
 const fits=x=>({[fitKey]:JSON.stringify({[GAME.deck+'/0']:{x,n:1,at:1}})});
 const climbed=play(CLIMB,{mem:fits(1.06)}).log[0],step=play(CLIMB,{level:OLD,mem:fits(1.06)}).log[0];
 assert(climbed.spare>climbed.gates&&climbed.gates>3);
 assert.equal(climbed.to,fitNext(1.06,{won:true,gate:9,ease:climbed.spare*HS.spare,peek:climbed.peek}));
 assert.equal(step.to,fitNext(1.06,{won:true,gate:9,ease:step.gates,peek:step.peek}));assert(climbed.to>step.to);
 // 7.
 const pages=play(SEEN).log[0],pagesWas=play('log.push(tutorials.map(p=>p.slice()));',{level:OLD}).log[0];
 assert.equal(pages.length,pagesWas.length+1);same(pages.slice(0,-1),pagesWas);
 const page=pages.at(-1);assert.equal(page[0],'덜 이은 패');assert.equal(page.length,pagesWas.at(-1).length);assert(page.every(text=>text));
 // 8. A run goes on under either version. One that began under 2.10.0 keeps its goals, and 2.10.0 leaves the ledger as it is.
 const last=packs-1,mem={};const left=play(SAVED,{level:OLD,mem}).log[0];
 for(const level of [NEW,OLD,NEW]){
  const row=play(GOESON,{level,mem});same(row.log[0],[plain[last][left[2]],...left.slice(1)],where+'a run that goes on under '+ruleSets[level][0]);
  assert(row.segments.every(s=>s.rules===ruleSets[level][0]&&s.goal===plain[last][s.n-1]));left.splice(1,2,...JSON.parse(JSON.stringify([kept(mem,GAME.slot).run.hand,kept(mem,GAME.slot).run.stage])))
 }
 const mine={},stopped=play(SAVED,{mem:mine}).log[0],ledger=JSON.stringify(kept(mine,GAME.slot).rest);
 same(play(GOESON,{level:OLD,mem:mine}).log[0],[plain[last][stopped[2]],...stopped.slice(1)]);assert.equal(JSON.stringify(kept(mine,GAME.slot).rest),ledger,where+'2.10.0 leaves the ledger as it is');
 same(play(GOESON,{mem:mine}).log[1],goals[last][kept(mine,GAME.slot).run.stage],where+'and the goals of 2.11.0 come back');
 // The links of a run count, whichever rules it was played under.
 const long={};play(SAVED,{level:OLD,mem:long});const links=Object.values(kept(long,GAME.slot).seen).reduce((a,t)=>a+t.n,0);
 assert(links>0);assert.equal(play('loadPack(packNames.length-1);log.push(sum(lifeLinks()));',{mem:long}).log[0],2*links,where+'each link counts for two cards')
 // 9, 10.
 if(GAME.deck===0){
  // The worn ones hardly open a run, the others stay where they were.
  play(PAIRS).log.forEach(([fresh,worn],n)=>{
   const count=[6,4,6,4,12,12],hit=n?[0,1,0,1,1,1]:[1,0,1,0,0,0];
   same(fresh.map(r=>r[1]),count);fresh.forEach(([v],k)=>assert(Math.abs(v-100/count[k])<4,'a new save '+fresh));
   worn.forEach(([v,met],k)=>assert(hit[k]?v<fresh[k][0]*.15&&met>=count[k]-1:Math.abs(v-fresh[k][0])<4&&met===count[k],'what opens '+(k+1)+': '+worn+' of a hundred runs, before '+fresh))
  })
 }
 if(GAME.deck===4&&!GAME.warm)play(COURSES);
 console.log(where+'dealt per hundred hands, the 10 busiest cards / other linked cards / cards without a link: '+show(rows,['hub','some','none'])+' (2.10.0: '+show(rows,['hubWas'])+' / – / '+show(rows,['noneWas'])+'); linked cards in the next gate / the one after / the first gate of the next run / the third gate / other cards, %: '+show(now,['near','second','run','third','other'])+' ('+show(was,['near','second','run','third','other'])+'); fit after a cleared run x'+climbed.to+' (x'+step.to+')')
}
// 11. The other two decks. The four decks under 2.10.0 are those of 2.8.0.
for(const i of [2,5])assert.equal(ruled(i,NEW),ruled(i,OLD),'deck '+(i+1)+' is the same game under 2.10.0 and 2.11.0');
for(const i of [0,1,3,4])assert.equal(ruled(i,OLD),ruled(i,OLD-2),'2.9.0 and 2.10.0 leave deck '+(i+1)+' as it was');
