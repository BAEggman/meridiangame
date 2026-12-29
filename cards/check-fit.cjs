// Run with: node cards/check-fit.cjs
// 2.6.0 fitted difficulty on the six card decks, through the same load-time pipeline the hub uses:
// the chosen rule versions in order -> balanceMeridian (deck 1) -> wireChild -> wireStats.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats})',{crypto:require('node:crypto').webcrypto});
const stored={value:null};
const {balanceMeridian,recallRules,rivalRules,focusRules,fitRules,fitSeed,fitAdopt,fitNext,fitKey,FIT,ruleSets,rulesLevel}=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n'+html.slice(html.indexOf('const ruleSets='),html.indexOf('function openGame('))+'\n;({balanceMeridian,recallRules,rivalRules,focusRules,fitRules,fitSeed,fitAdopt,fitNext,fitKey,FIT,ruleSets,rulesLevel})',{localStorage:{getItem:()=>stored.value}});
const raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
assert.equal(raw.length,8);
const same=(a,b,why)=>assert.equal(JSON.stringify(a),JSON.stringify(b),why);

// The chooser: the five versions up to this one, each applied on top of the one before it. The newest is the default
// (check-touch.cjs has 2.7.0).
assert.equal(ruleSets.slice(0,5).map(r=>r[0]).join(),'2.2.0,2.3.0,2.4.0,2.5.0,2.6.0');
assert.equal(ruleSets[3][2],focusRules);assert.equal(ruleSets[4][2],fitRules);
for(const [value,level] of [[null,ruleSets.length-1],['',ruleSets.length-1],['9.9.9',ruleSets.length-1],['2.6.0',4],['2.5.0',3],['2.4.0',2],['on',1],['2.3.0',1],['off',0],['2.2.0',0]]){stored.value=value;assert.equal(rulesLevel(),level,'stored '+value)}
// The fitted difficulty needs the rival of 2.4.0 under it. It is written for the rival as 2.5.0 leaves it.
assert.throws(()=>fitRules(recallRules(raw[0],0),0),/Unrecognized fit rule/);
// The hub: the play log keeps the pack and the multiplier of every gate, and seeds the decks when it opens.
assert(html.includes("rules:window.frameElement.rules||'',recallV:1,pack:activePack,fit:+g.fit||0},"));
assert(html.includes('const past=playStore.all();\npast.then(rows=>fitAdopt(rows,localStorage)).catch(()=>{});'));
assert.equal(fitKey,'hanui.fit.v1');

// 1. The step after a run.
{
 const win=(ease,peek,x=1)=>fitNext(x,{won:true,gate:9,ease,peek}),fail=(gate,x=1)=>fitNext(x,{won:false,gate,ease:0,peek:0});
 const near=(a,b)=>assert(Math.abs(a-b)<.0011,a+' ~ '+b);
 near(win(0,0),1+FIT.win);near(win(9,0),1+FIT.win+9*FIT.ease);near(win(0,9),1+FIT.win-9*FIT.peek);
 near(fail(9),1-FIT.fail);near(fail(1),1-FIT.fail-8*FIT.early);near(win(4,2,2),2*(1+FIT.win+4*FIT.ease-2*FIT.peek));
 // A finished run goes up unless it leaned on shown answers, a failed run always goes down, and earlier is lower.
 assert(win(0,0)>1&&win(9,0)>win(0,0)&&win(8,1)<win(9,0)&&win(0,9)<1);
 for(let gate=1;gate<9;gate++)assert(fail(gate)<fail(gate+1)&&fail(gate+1)<1);
 assert(fail(1)>0);
 // The range.
 assert.equal(win(9,0,FIT.max),FIT.max);assert.equal(fail(1,FIT.min),FIT.min);assert(FIT.min<1&&FIT.max>1);
 // Where the multiplier rests: steps up and down cancel at this share of finished runs.
 const up=Math.log(win(6,0)),down=-Math.log(fail(7));
 assert(down/(up+down)>.5&&down/(up+down)<.75,'rest point');
}

const noop=()=>{},elem={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),getContext:()=>elem,addEventListener:noop,appendChild:noop,querySelector:()=>elem,querySelectorAll:()=>[],setAttribute:noop,style:{}};
const cutoff='resize();paint();requestAnimationFrame(frame)';
// A canvas that accepts every call, for scenarios that also draw the board. Drawn text is kept.
const inked=[];
const ink=name=>new Proxy(function(){},{get:(t,k)=>k==='width'?40:k===Symbol.toPrimitive?()=>0:k==='then'?undefined:ink(k),set:()=>true,apply:(t,me,args)=>{if(name==='fillText')inked.push(String(args[0]));return ink()}});
const canvas={...elem,getContext:()=>ink(),width:1600,height:900};
function build(i,level){
 let s=raw[i];
 for(const [,,rule] of ruleSets.slice(1,level+1))s=rule(s,i);
 if(i===0)s=balanceMeridian(s);
 return wireStats(wireChild(s,i),i)
}
const programs=new Map();
const fitOf=(mem,key)=>JSON.parse(mem[fitKey]||'{}')[key];
const fitMem=(i,x,n=1,pack=0)=>({[fitKey]:JSON.stringify({[i+'/'+pack]:{x,n}})});
// role: the awakening of an awakened run (-1 plays without one).
function play(i,body,{level=4,mem={},draw=false,role=-1}={}){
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
 return {log,hits,mem,segments:[...segments.values()]}
}
const START=[
"db.audio=false;db.pad=false;db.music=false;db.reduced=true;",
"const pairOf=h=>{for(const a of h)for(const b of h)if(a!==b&&bonds[a][b].length)return [a,b];return h.slice(0,2)};",
// The rival's own scoring: first pair declared, no doubles, halves, summon bonus or aura.
"const plain=ids=>{rvPlain=true;const keep=g.aura;g.aura=0;try{const b=bonds[ids[0]][ids[1]];return evaluate(ids,b.length?b[0].t:-1)}finally{rvPlain=false;g.aura=keep}};",
"const saved=()=>{try{return JSON.parse(localStorage.getItem('hanui.fit.v1')||'{}')[fitDeck+'/'+activePack]}catch{}};",
// The goal without the multiplier.
"const bare=()=>{const k=g.fit;g.fit=1;try{return target()}finally{g.fit=k}};",
// One hand that ends the gate. how: ease (a submit to spare), tight (the last submit), peek (the answer is shown first),
// lean (every link was shown before), fail (the last submit falls short), clear (whatever the hand is).
"const hand=how=>{",
// After a shown answer the links are scored as if made alone, so that only the count of shown answers marks the gate.
" if(how==='peek'){handHint();assert.equal(layer,'hint');rcReveal();acceptHint();assert(g.sel.length>=2&&g.shown.length);g.shown=[]}else g.sel=pairOf(g.hand);",
" if(how==='lean')g.shown=inHandLinks(g.hand);",
" if(how==='tight'||how==='fail')g.left=1;",
" g.points=how==='fail'?-1e9:target();g.bet=-1;submit();const v=g.report;",
" if(how==='lean')assert(v.hits.length&&v.scale.every(k=>k<1),'shown links are halved');",
" if(how==='ease'||how==='peek')assert(v.scale.every(k=>!(k<1)));",
" advance(true);return v",
"};",
""].join('\n');

// 2. A run takes the stored multiplier and keeps it: every gate goal is the plain goal times it. The ninth gate decides
//    the run and moves the stored value one step. Endless gates use the run's multiplier and move nothing.
const RUN=kinds=>[
"start(29009,false,false);const x=g.fit,was=saved();log.push({x,run:!!g.fitRun});",
"for(const [z,how] of "+JSON.stringify(kinds)+".entries()){",
" assert.equal(g.stage,z);assert.equal(scene,'game');assert.equal(g.fit,x);",
" assert(Math.abs(target()-bare()*x)<=5+5*x,'goal '+target()+' '+bare());log.push({goal:target(),bare:bare()});",
" hand(how);",
" if(how==='fail'){assert.equal(g,null);assert.equal(scene,'end');assert.deepEqual(done.fit,{from:x,to:saved().x});break}",
" assert.equal(scene,'shop');",
" if(z<8){same(saved(),was);assert(g.fitRun&&!g.fitRun.now);proceed()}",
"}",
"log.push({saved:saved()});",
"if(g){",
" assert.equal(g.fitRun,null);assert.equal(g.fit,x);const after=saved();assert.deepEqual(g.fitMove,{from:x,to:after.x});assert.equal(layer,'crown');",
" g.extended=true;modal();proceed();assert.equal(g.stage,9);assert.equal(g.fit,x);assert(Math.abs(target()-bare()*x)<=5+5*x);",
" hand('ease');assert.equal(g.stage,9);proceed();hand('fail');assert.equal(g,null);",
" same(saved(),after);log.push('endless')",
"}"
].join('\n').replaceAll('same(','assert.deepEqual(');

// Nothing else moves it: a hand that does not end the gate, leaving the run, a run begun before the rules were on.
const STAY=[
"start(29009,false,false);const was=JSON.stringify(saved());",
"g.sel=pairOf(g.hand);g.bet=-1;g.points=-1e9;submit();advance(true);assert(g&&scene==='game'&&g.left===3);assert.equal(JSON.stringify(saved()),was);",
"finish(true);assert.equal(g,null);assert.equal(JSON.stringify(saved()),was);log.push('stay')"
].join('\n');

// The daily challenge and the tutorial run are played at the plain goals and move nothing.
const PLAINRUN=open=>[
open,
"const was=localStorage.getItem('hanui.fit.v1');assert.equal(g.fit,1);assert.equal(g.fitRun,null);log.push(target());",
"const v=(g.sel=pairOf(g.hand),g.bet=-1,submit(),g.report);if(v.rival)assert(!v.rival.fit);paint();advance(true);",
"if(g&&scene==='game'){hand('clear');proceed();hand('fail')}assert.equal(localStorage.getItem('hanui.fit.v1'),was);log.push('plain')"
].join('\n');
const GOAL="start(29009,false,false);log.push(target())";
// Every pack keeps its own value.
const PACK="if(packNames.length<2)log.push('one pack');else{choosePack=1;start(29009,false,false);assert.equal(activePack,1);log.push(g.fit);hand('fail')}";

// 3. The rival's score is multiplied by the run's multiplier before the damage share is taken.
const RIVAL=[
"start(29009,false,false);paint();g.sel=pairOf(g.hand);g.bet=-1;submit();const v=g.report,r=v.rival;assert(r);",
"const base=plain(r.ids).n;",
"if(g.fit===1){assert.equal(r.n,base);assert(!('fit' in r)&&!('raw' in r))}",
"else{assert.equal(r.raw,base);assert.equal(r.fit,g.fit);assert.equal(r.n,Math.max(1,Math.round(base*g.fit)))}",
"assert.equal(r.cut,v.n>0?Math.max(RV.floors[g.rank],1-r.n/v.n):1);",
"now=seqStart+countTime()+.2;paint();log.push({mine:v.n,base,rival:r.n,cut:r.cut})"
].join('\n');

// The rival goes for a link the player missed before (2.5.0). The multiplier is applied to the score of that choice.
const FOCUS=[
"start(29009,false,false);const move={ids:pairOf(g.hand)},free=rvBest(move);assert.equal(free.priority,0);",
"const ids=[...new Set(inHandLinks(g.hand.filter(x=>!move.ids.includes(x))))],id=ids.find(x=>!free.hits.includes(x))??ids[0];",
"db.bad[markId(edges[id])]=1;const best=rvBest(move);assert.equal(best.target,id);assert.equal(best.priority,2);",
"g.sel=move.ids;g.bet=-1;submit();const r=g.report.rival;assert.equal(r.target,id);assert.equal(r.visible[0],id);assert.equal(r.raw,best.n);assert.equal(r.fit,g.fit);",
"now=seqStart+countTime()+.2;paint();log.push({raw:r.raw,n:r.n})"
].join('\n');
// With the largest multiplier the rival outscores the hand at every difficulty: the damage share rests on its floor.
const CAPS=[
"for(let k=0;k<3;k++){",
" rank=k;start(29009,false,false);g.sel=pairOf(g.hand);g.bet=-1;submit();",
" const r=g.report.rival;assert.equal(r.fit,FIT.max);assert(r.n>=g.report.n);assert.equal(r.cut,RV.floors[k])",
"}"
].join('\n');

// 4. The chooser reopens a deck under another rule version. A saved run continues under each of them and the board draws.
//    A run begun under an older version stays plain; a fitted run keeps its multiplier while 2.6.0 is on.
const LEAVE="start(29009,false,false);paint();g.sel=pairOf(g.hand);g.bet=-1;submit();paint();assert(g.report);log.push(g.fit??null)";
const BACK=level=>[
"assert(g,'saved run');resume();paint();assert.equal(layer,'count');advance(true);paint();",
"if(!g||scene!=='game'){log.push('over')}else{",
level?"handHint();paint();if(layer==='hint'){rcReveal();paint();acceptHint()}paint();":"",
" if(g.sel.length<2)g.sel=g.hand.slice(0,2);",
// The gate is kept open so that the same run can be carried through every version.
" g.left=4;const points=g.points=-1e9;submit();paint();assert.equal(g.points,points+g.report.n);",
" assert.equal(typeof fitOpen==='function',"+(level>3)+");",
" log.push(['resumed',g.fit??null,target()])",
"}"
].join('\n');
// The screens that show the multiplier.
const SCREENS="setup(false);paint();start(29009,false,false);paint();hand('ease');paint();";
// Where a run ends, the ninth gate's dialog and the closing screen say how the multiplier moved.
const ENDS="start(29009,false,false);g.stage=8;newGate();hand('ease');assert.equal(layer,'crown');paint();log.push(g.fitMove);finish(false);assert.equal(scene,'end');paint();";
const tell=m=>'맞춤 난이도   ×'+m.from.toFixed(2)+(m.to===m.from?'  그대로':'  →  ×'+m.to.toFixed(2))+'   ·   다음 원정부터';
const DAILY="daily=true;start(89231,false,false);for(let n=0;n<3&&g&&scene==='game';n++){log.push(g.hand.slice());g.sel=g.hand.slice(0,2);g.bet=-1;submit();advance(true)}";

for(let i=0;i<6;i++){
 new vm.Script(fitRules(focusRules(rivalRules(recallRules(raw[i],i),i),i),i).split('<script>').at(-1).split('</script>')[0]);
 const key=i+'/0';

 // A finished run: five gates with a submit to spare, two that leaned on shown answers, two on the last submit.
 const kinds=['ease','peek','ease','tight','lean','ease','ease','tight','ease'];
 const won=play(i,RUN(kinds),{mem:fitMem(i,1.5,2)});
 same(won.log[0],{x:1.5,run:true});assert.equal(won.log.at(-1),'endless');
 const step=fitNext(1.5,{won:true,gate:9,ease:5,peek:2});
 assert.equal(won.log.at(-2).saved.x,step,'finished run '+i);assert.equal(won.log.at(-2).saved.n,3);assert.equal(fitOf(won.mem,key).x,step);
 const goals=won.log.filter(x=>x.goal);assert.equal(goals.length,9);assert(goals.every(x=>x.goal>x.bare));
 // The play log: every gate carries the pack, the multiplier and the rule version, and the goal it was played at.
 const gates=won.segments.filter(s=>s.n<=9);
 assert(won.segments.every(s=>s.pack===0&&s.fit===1.5&&s.rules==='2.6.0'&&s.recallV===1),'gate log '+i);
 assert.deepEqual(gates.map(s=>s.goal),goals.map(x=>x.goal));
 // Read back from that log, the seed sees the same run except for the gate that leaned on links shown earlier:
 // the log does not say which links were halved, so that gate reads as one with a submit to spare.
 assert.equal(fitSeed(won.segments)[key],fitNext(1.5,{won:true,gate:9,ease:6,peek:1}),'seed of a finished run '+i);

 // Failed runs: at the first gate, and at the fifth after four easy ones. Read back from the log they give the same value.
 for(const [list,gate] of [[['fail'],1],[['ease','ease','peek','ease','fail'],5]]){
  const lost=play(i,RUN(list),{mem:fitMem(i,2,7)}),to=fitNext(2,{won:false,gate,ease:0,peek:0});
  assert.equal(fitOf(lost.mem,key).x,to,'failed run '+i);assert.equal(fitOf(lost.mem,key).n,8);assert(to<2);
  assert.equal(fitSeed(lost.segments)[key],to,'seed of a failed run '+i)
 }
 // The range holds, an unreadable value is 1, and another pack keeps its own value.
 assert.equal(fitOf(play(i,RUN(['fail']),{mem:fitMem(i,FIT.min)}).mem,key).x,FIT.min);
 assert.equal(fitOf(play(i,RUN(Array(9).fill('ease')),{mem:fitMem(i,FIT.max)}).mem,key).x,FIT.max);
 for(const text of ['junk','[1]','7',JSON.stringify({[key]:{x:99}}),JSON.stringify({[key]:{x:'a'}}),JSON.stringify({[i+'/1']:{x:2,n:4}})]){
  const r=play(i,RUN(['fail']),{mem:{[fitKey]:text}});
  assert.equal(r.log[0].x,1,'unreadable '+text);assert.equal(fitOf(r.mem,key).x,fitNext(1,{won:false,gate:1,ease:0,peek:0}))
 }
 assert.equal(fitOf(play(i,RUN(['fail']),{mem:fitMem(i,2,4,1)}).mem,i+'/1').x,2,'other pack');
 const packs={[fitKey]:JSON.stringify({[key]:{x:1.3,n:1},[i+'/1']:{x:2,n:4}})},pack=play(i,PACK,{mem:packs}).log[0];
 if(pack!=='one pack'){assert.equal(pack,2,'second pack '+i);same(fitOf(packs,key),{x:1.3,n:1});assert.equal(fitOf(packs,i+'/1').x,fitNext(2,{won:false,gate:1}));assert.equal(fitOf(packs,i+'/1').n,5)}
 assert.equal(play(i,STAY,{mem:fitMem(i,1.3)}).log.join(),'stay');

 // Daily challenge and tutorial run: plain goals, nothing moves. The daily card stream is the same under every version.
 const plain=play(i,GOAL,{level:3}).log[0];assert.equal(play(i,GOAL,{level:2}).log[0],plain);
 assert.equal(play(i,GOAL).log[0],plain,'no record yet');assert(play(i,GOAL,{mem:fitMem(i,1.5)}).log[0]>plain);
 for(const level of [2,3])assert.equal(play(i,GOAL,{level,mem:fitMem(i,1.5)}).log[0],plain,ruleSets[level][0]+' ignores it');
 const daily=play(i,PLAINRUN("daily=true;start(89231,false,false);"),{mem:fitMem(i,1.5),draw:true});
 assert.equal(daily.log.at(-1),'plain');assert.equal(daily.log[0],play(i,"daily=true;start(89231,false,false);log.push(target())",{level:3}).log[0],'daily goal '+i);
 assert(daily.segments.every(s=>s.fit===1));
 const intro=play(i,PLAINRUN("start(29009,true,true);if(layer)modal();assert(g.intro&&!g.stage);"),{mem:fitMem(i,1.5),draw:true});
 assert.equal(intro.log.at(-1),'plain');
 const streams=[4,3,2,1,0].map(level=>JSON.stringify(play(i,DAILY,{level,mem:fitMem(i,1.7)}).log));
 assert(streams.every(s=>s===streams[0]),'daily stream '+i);

 // Rival: the same cards and the same plain score, multiplied.
 const rivals=[1,2,.5].map(x=>{const r=play(i,RIVAL,{mem:fitMem(i,x),draw:true,role:2});assert.equal(r.hits.join(),String(r.log[0].cut),'raid share '+i);
  assert.equal(r.segments.flatMap(s=>s.events).find(e=>e.kind==='hand').rival,r.log[0].rival,'journal '+i);return r.log[0]});
 assert.equal(rivals[1].base,rivals[0].base);assert.equal(rivals[2].base,rivals[0].base);assert.equal(rivals[1].mine,rivals[0].mine);
 assert(rivals[1].rival>rivals[0].rival&&rivals[2].rival<rivals[0].rival&&rivals[1].cut<=rivals[0].cut&&rivals[2].cut>=rivals[0].cut);

 // Screens: the setup screen, the board and the rival's panel name the multiplier; 2.4.0 and 2.5.0 draw none of it.
 inked.length=0;play(i,SCREENS+RIVAL,{mem:fitMem(i,1.25),draw:true});
 assert(inked.some(t=>t.startsWith('맞춤 난이도  ×1.25')),'setup screen '+i);assert(inked.some(t=>t.includes('점   ·   맞춤 ×1.25')),'board '+i);
 assert(inked.some(t=>t.endsWith('장을 이었어 · 맞춤 ×1.25')),'panel '+i);
 for(const level of [2,3]){
  inked.length=0;play(i,SCREENS.replace("hand('ease')","g.sel=pairOf(g.hand);submit()")+"now=seqStart+countTime()+.2;paint();",{level,mem:fitMem(i,1.25),draw:true});
  assert(inked.some(t=>t.includes('장을 이었어'))&&!inked.some(t=>t.includes('맞춤')),ruleSets[level][0]+' screens '+i)
 }
 // The rival of 2.5.0 under the multiplier: it still goes for the link missed before, its score is multiplied
 // after the choice, and the damage share stops at the floor of each difficulty.
 inked.length=0;const focus=play(i,FOCUS,{mem:fitMem(i,1.25),draw:true}).log[0];
 assert.equal(focus.n,Math.max(1,Math.round(focus.raw*1.25)),'focused rival '+i);
 assert(inked.includes('첫 줄 · 이전에 틀린 연결 · 맞춤 ×1.25'),'focus panel '+i);
 assert.equal(play(i,CAPS,{mem:fitMem(i,FIT.max),role:2}).hits.join(),'0.8,0.6,0.4','floors '+i);
 inked.length=0;const end=play(i,ENDS,{mem:fitMem(i,1.25),draw:true}).log[0];
 assert(end.to>1.25);assert.equal(inked.filter(t=>t===tell(end)).length,2,'dialog and closing screen '+i);
 inked.length=0;play(i,RUN(['ease','fail'])+"paint();",{mem:fitMem(i,1.25),draw:true});
 assert(inked.includes(tell({from:1.25,to:fitNext(1.25,{won:false,gate:2})})),'closing screen of a failed run '+i);
 inked.length=0;play(i,RUN(['fail'])+"paint();",{mem:fitMem(i,FIT.min),draw:true});assert(inked.includes(tell({from:FIT.min,to:FIT.min})),'at the lower end '+i);
 inked.length=0;play(i,"daily=true;start(89231,false,false);hand('fail');paint();",{mem:fitMem(i,1.25),draw:true});
 assert(inked.some(t=>t.includes('관 통과'))&&!inked.some(t=>t.includes('맞춤')),'daily closing screen '+i);

 // 2.6.0 -> 2.5.0 -> 2.4.0 -> 2.3.0 -> 2.2.0 -> 2.6.0 -> 2.2.0 -> 2.6.0 on one saved run: it keeps its multiplier.
 const mem=fitMem(i,1.4);assert.equal(play(i,LEAVE,{mem,draw:true}).log[0],1.4);
 for(const level of [3,2,1,0,4,0,4]){
  const r=play(i,BACK(level),{level,mem,draw:true}).log[0];
  assert(r[0]==='resumed'&&r[1]===1.4,'saved run '+i+' under '+ruleSets[level][0]);
  if(level<4)assert.equal(r[2],plain,'plain goal under '+ruleSets[level][0]);else assert(r[2]>plain,'fitted goal again')
 }
 // A run begun under 2.5.0 stays plain under 2.6.0 and moves nothing when it fails.
 const old=fitMem(i,1.4);assert.equal(play(i,LEAVE,{level:3,mem:old,draw:true}).log[0],null);
 const cont=play(i,"resume();advance(true);assert.equal(g.fit,undefined);assert.equal(target(),"+plain+");for(let n=0;n<4&&g;n++){g.sel=g.hand.slice(0,2);g.points=-1e9;submit();advance(true)}assert.equal(g,null);log.push('old')",{mem:old});
 assert.equal(cont.log.join(),'old');assert.equal(fitOf(old,key).x,1.4);assert.equal(fitOf(old,key).n,1);

 console.log(i+1,'goals x1.5 ['+goals.slice(0,3).map(x=>x.bare+' -> '+x.goal).join(', ')+', ...], finished run 1.5 -> '+step+', failed at gate 1 and 5: 2 -> '+fitNext(2,{won:false,gate:1})+' and '+fitNext(2,{won:false,gate:5})+', rival '+rivals[0].rival+' -> '+rivals[1].rival+' (x2) and '+rivals[2].rival+' (x0.5), daily and tutorial plain, log, seed, screens, the focused rival and saves across five versions OK')
}

// 5. First values from the play log.
{
 let stamp=0;
 const seg=(id,n,outcome,o={})=>({i:0,id,gate:id+'#'+n,n,start:++stamp,rules:'2.4.0',outcome,
  events:[...(o.hints||[]).map(source=>({kind:'hint',source})),{kind:'hand',left:o.left??2,possible:['meridian/'+(o.deck??0)+'/3']}],...o.meta});
 const run=(id,last,outcome,o)=>Array.from({length:last},(_,k)=>seg(id,k+1,k+1<last?'clear':outcome,o));
 const win=(ease,peek,x=1)=>fitNext(x,{won:true,gate:9,ease,peek}),fail=(gate,x=1)=>fitNext(x,{won:false,gate});
 assert.deepEqual({...fitSeed([])},{});assert.deepEqual({...fitSeed(null)},{});
 assert.deepEqual({...fitSeed(run('a',9,'clear'))},{'0/0':win(9,0)});
 assert.deepEqual({...fitSeed(run('a',4,'loss'))},{'0/0':fail(4)});
 // Runs are replayed in the order they were played, whatever order the rows come in.
 const two=[...run('a',9,'clear'),...run('b',6,'loss')];
 assert.equal(fitSeed(two)['0/0'],fail(6,win(9,0)));assert.equal(fitSeed(two.slice().reverse())['0/0'],fail(6,win(9,0)));
 // Shown answers: 2.2.0 hints placed the answer, later versions log the clue as "hand" and the answer as "hint".
 assert.equal(fitSeed(run('a',9,'clear',{hints:['hand','call','lesson']}))['0/0'],win(9,0));
 assert.equal(fitSeed(run('a',9,'clear',{hints:['hand','hint']}))['0/0'],win(0,9));
 assert.equal(fitSeed(run('a',9,'clear',{hints:['hand'],meta:{rules:'2.2.0'}}))['0/0'],win(0,9));
 assert.equal(fitSeed(run('a',9,'clear',{hints:['hand'],meta:{rules:''}}))['0/0'],win(0,9));
 // A gate cleared on the last submit is neither.
 assert.equal(fitSeed(run('a',9,'clear',{left:0}))['0/0'],win(0,0));
 // A gate played over two sittings is one gate, and its last hand counts.
 const sit=run('a',9,'clear');sit.splice(3,0,{...seg('a',4,''),start:sit[3].start-.5,events:[{kind:'hand',left:3}]});sit[4].events[0].left=0;
 assert.equal(fitSeed(sit)['0/0'],win(8,0));
 // Left out: the daily challenge, the tutorial run, runs the log saw only in part, side games, other games,
 // runs that were left or are still going. Endless gates are not read.
 for(const meta of [{daily:true},{intro:true},{partial:true},{extra:true},{i:6},{i:7}])assert.deepEqual({...fitSeed(run('a',9,'clear',{meta}))},{},JSON.stringify(meta));
 assert.deepEqual({...fitSeed(run('a',5,'quit'))},{});assert.deepEqual({...fitSeed(run('a',5,''))},{});
 assert.equal(fitSeed([...run('a',9,'clear'),seg('a',10,'clear'),seg('a',11,'loss')])['0/0'],win(9,0));
 // Decks and packs keep their own values. Older logs name the pack only in their relation keys.
 assert.deepEqual({...fitSeed([...run('a',9,'clear',{meta:{pack:2}}),...run('b',3,'loss',{meta:{i:4}}),...run('c',2,'loss',{deck:1})])},{'0/2':win(9,0),'4/0':fail(3),'0/1':fail(2)});
 // A run played under 2.6.0 carries its multiplier: the seed continues from the latest one.
 assert.equal(fitSeed([...run('a',9,'clear'),...run('b',9,'clear',{meta:{fit:1.4,rules:'2.6.0'}})])['0/0'],win(9,0,1.4));
 assert.equal(fitSeed([...run('b',9,'clear',{meta:{fit:1.4,rules:'2.6.0'}}),...run('c',2,'loss',{meta:{fit:0}})])['0/0'],fail(2,win(9,0,1.4)));
 // Only the latest runs count, and the range holds.
 let twelve=1;for(let k=0;k<FIT.last;k++)twelve=win(9,0,twelve);
 const many=Array.from({length:FIT.last+8},(_,k)=>run('r'+k,k<8?1:9,k<8?'loss':'clear')).flat();
 assert.equal(fitSeed(many)['0/0'],twelve);assert.equal(fitSeed(many.slice().reverse())['0/0'],twelve,'latest by time, not by row order');
 assert.equal(fitSeed(Array.from({length:FIT.last},(_,k)=>run('r'+k,1,'loss')).flat())['0/0'],FIT.min);

 // The hub hands the seed only to decks that have not finished a run under these rules.
 const box=text=>{const m={[fitKey]:text};return {m,getItem:k=>m[k],setItem:(k,v)=>m[k]=v,read:()=>JSON.parse(m[fitKey])}};
 const rows=[...run('a',9,'clear'),...run('b',3,'loss',{meta:{i:4}})];
 let b=box(undefined);assert.equal(fitAdopt(rows,b),true);assert.deepEqual(b.read(),{'0/0':{x:win(9,0),n:0},'4/0':{x:fail(3),n:0}});
 assert.equal(fitAdopt(rows,b),false,'nothing new');
 b=box(JSON.stringify({'0/0':{x:1.8,n:2,at:5},'4/0':{x:1.1,n:0}}));assert.equal(fitAdopt(rows,b),true);
 assert.deepEqual(b.read(),{'0/0':{x:1.8,n:2,at:5},'4/0':{x:fail(3),n:0}});
 for(const text of ['junk','[1]','7','null']){b=box(text);assert.equal(fitAdopt(rows,b),true);assert.equal(b.read()['0/0'].x,win(9,0))}
 b=box(undefined);assert.equal(fitAdopt([],b),false);assert.equal(b.m[fitKey],undefined);
 assert.doesNotThrow(()=>fitAdopt(rows,{getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('full')}}));
 console.log('Play log: finished 1 -> '+win(9,0)+', leaning on answers 1 -> '+win(0,9)+', failed at gate 4: 1 -> '+fail(4)+', twelve finished runs 1 -> '+twelve+', seed handed to decks without a 2.6.0 run')
}
