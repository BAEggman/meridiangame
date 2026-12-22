// Run with: node cards/check-touch.cjs
// 2.7.0 fingertip clues on the six card decks, through the same load-time pipeline the hub uses:
// the chosen rule versions in order -> balanceMeridian (deck 1) -> wireChild -> wireStats.
// The pad is a stand-in. A scenario sets how far its left trigger is pressed, its motor keeps what it was asked to
// play, and time moves only when the scenario steps a frame (16 ms), so that every rumble can be placed in time.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats,summarizePlay}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats,summarizePlay})',{crypto:require('node:crypto').webcrypto});
const stored={value:null};
const {balanceMeridian,recallRules,touchRules,ruleSets,rulesLevel}=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n'+html.slice(html.indexOf('const ruleSets='),html.indexOf('function openGame('))+'\n;({balanceMeridian,recallRules,touchRules,ruleSets,rulesLevel})',{localStorage:{getItem:()=>stored.value},URLSearchParams,location:{search:''},console});
const raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
assert.equal(raw.length,8);
const same=(a,b,why)=>assert.equal(JSON.stringify(a),JSON.stringify(b),why);

// The chooser: the six versions up to this one, each applied on top of the one before it. The newest is the default
// (check-maek.cjs has 2.8.0).
assert.equal(ruleSets.slice(0,6).map(r=>r[0]).join(),'2.2.0,2.3.0,2.4.0,2.5.0,2.6.0,2.7.0');
assert.equal(ruleSets[5][1],'손끝 단서');assert.equal(ruleSets[5][2],touchRules);
for(const [value,level] of [[null,ruleSets.length-1],['',ruleSets.length-1],['9.9.9',ruleSets.length-1],['2.7.0',5],['2.6.0',4],['2.5.0',3],['2.4.0',2],['on',1],['2.3.0',1],['off',0],['2.2.0',0]]){stored.value=value;assert.equal(rulesLevel(),level,'stored '+value)}
// It is written for the clue and the shown answer of 2.3.0.
assert.throws(()=>touchRules(raw[0],0),/Unrecognized touch rule/);
// The hub: the play log keeps a tremble that tells links as its own event, and the stats desk counts the sweeps by gate.
assert(html.includes("after(\"function tcFelt(ids,opened){\",code(()=>trace('feel',{exposed:ids.map(n=>statsKey(edges[n])),sweep:!!opened})));"));
assert(html.includes("if(e.kind==='feel'&&e.sweep)g.feels++;"));assert(html.includes("(g.feels?'　손 단서 '+g.feels+'회':'')"));

const noop=()=>{};
const cutoff='resize();paint();requestAnimationFrame(frame)';
// A canvas that accepts every call. Drawn text is kept, and so are the circles and rounded boxes.
const inked=[],drawn=[];
const ink=name=>new Proxy(function(){},{get:(t,k)=>k==='width'?40:k===Symbol.toPrimitive?()=>0:k==='then'?undefined:ink(k),set:()=>true,
 apply:(t,me,args)=>{if(name==='fillText')inked.push(String(args[0]));else if(name==='arc'||name==='roundRect')drawn.push([name,...args]);return ink()}});
const canvas={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),addEventListener:noop,appendChild:noop,querySelector:()=>canvas,querySelectorAll:()=>[],setAttribute:noop,style:{},getContext:()=>ink(),width:1600,height:900};
function build(i,level){
 let s=raw[i];
 for(const [,,rule] of ruleSets.slice(1,level+1))s=rule(s,i);
 if(i===0)s=balanceMeridian(s);
 return wireStats(wireChild(s,i),i)
}
const programs=new Map();
// trigger: 'depth' reports every value and, like Chrome, counts as pressed from a light touch. 'deep' reports every
// value and counts as pressed only past the middle. 'ends' reports 0 or 1. No pad at all with trigger null. mem is the browser's storage: the same one carries a saved run to the next play.
function play(i,scenario,{level=5,trigger='depth',mem={}}={}){
 let val=42,order=0;const log=[],raid=makeRaid(i),segments=new Map(),errors=[];
 const clock={t:1000},timers=[],keys={},focus={on:true};
 const button=()=>({pressed:false,touched:false,value:0});
 const T={clock,focus,keys,inked,drawn,motor:null,device:null,
  tick(){for(;;){const due=timers.filter(x=>x.at<=clock.t).sort((a,b)=>a.at-b.at||a.id-b.id)[0];if(!due)return;timers.splice(timers.indexOf(due),1);due.fn()}}};
 if(trigger)T.device={id:'Check pad',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},button),depth:trigger!=='ends',pressedFrom:trigger==='deep'?.5:.118,
  vibrationActuator:{playEffect:(type,o)=>{assert.equal(type,'dual-rumble');T.motor.push({t:clock.t,ms:o.duration,s:o.strongMagnitude,w:o.weakMagnitude});return Promise.resolve('complete')},
   reset:()=>{T.motor.push({t:clock.t,reset:true});return Promise.resolve('complete')}}};
 const raidUI={key:noop,showHit:noop,paused:()=>false,blocked:()=>false,finish:noop,draft:()=>false,cast:(r,...p)=>raid.cast(r.raid,...p),enter:r=>{if(r.raid)raid.enter(r.raid,r.stage)},resolve:(r,e)=>{if(r.raid)raid.resolve(r.raid,e)}};
 const journal=makeJournal(i,{put:s=>segments.set(s.key,structuredClone(s))},()=>clock.t,()=>clock.t+1500000000000,()=>true);journal.error=e=>errors.push(e.stack.split('\n').slice(0,4).join('\n'));
 const scope={raidUI,assert,same,log,window:null,__check:T,document:{hidden:false,hasFocus:()=>focus.on,createElement:()=>canvas,getElementById:()=>canvas,body:canvas,addEventListener:noop},frameElement:{raidUI,journal,rules:ruleSets[level][0]},
  localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>T.device?[T.device]:[]},matchMedia:()=>({matches:false}),performance:{now:()=>clock.t},
  requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:(fn,ms=0)=>{timers.push({id:++order,at:clock.t+ms,fn});return order},clearTimeout:id=>{const at=timers.findIndex(x=>x.id===id);if(at>=0)timers.splice(at,1)},
  addEventListener:(type,fn)=>(keys[type]??=[]).push(fn),innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},console};
 scope.window=scope;scope.Math=Object.create(Math);scope.Math.random=()=>((val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296);
 const id=i+'@'+level;
 if(!programs.has(id)){const code=build(i,level).split('<script>').at(-1).split('</script>')[0];assert(code.includes(cutoff));programs.set(id,code.slice(0,code.lastIndexOf(cutoff)))}
 inked.length=drawn.length=0;
 const program=programs.get(id)+'\n{'+START+scenario+'\n}\n})();';
 try{vm.runInNewContext(program,scope,{filename:'game-'+i+'.js',timeout:60000})}
 catch(e){
  // The line of the scenario that failed.
  const at=+(e.stack.match(/game-\d\.js:(\d+)/g)||[]).map(m=>m.split(':')[1]).find(n=>n>programs.get(id).split('\n').length);
  console.error('deck',i+1,'rules',ruleSets[level][0],e.message,'\n ',at?program.split('\n')[at-1].trim().slice(0,300):'');throw Error('Scenario failed')
 }
 journal.end();if(errors.length)throw Error(i+' '+errors[0]);
 return {log,segments:[...segments.values()]}
}
// A scenario is the body of a function. It runs inside the game, after the lines of open().
const body=fn=>{const lines=fn.toString().split('\n');assert(lines.length>2,'a scenario is written over several lines');return lines.slice(1,-1).join('\n')};
function open(){
 const T=window.__check,motor=T.motor=[],P=T.device;
 db.audio=false;db.music=false;db.reduced=true;db.pad=true;db.taught=true;
 const beat=()=>{T.clock.t+=16;T.tick();frame(T.clock.t)},run=ms=>{for(let t=0;t<ms;t+=16)beat()};
 const press=(k,v)=>{const b=P.buttons[k];b.value=v;b.touched=v>0;b.pressed=P.depth&&(k===6||k===7)?v>P.pressedFrom:v>.5};
 const click=k=>{press(k,1);run(48);press(k,0);run(48)};
 const key=(type,code)=>{for(const fn of T.keys[type]||[])fn({code,repeat:false,preventDefault(){}})};
 // The cursor goes to a control, or to a card of the hand.
 const on=id=>{mode='pad';paint();nav=items.findIndex(q=>q.id===id);assert(nav>=0,'no '+id);dirty=true};
 const onCard=x=>on('hand'+g.hand.concat(g.gift.filter(z=>!g.hand.includes(z))).indexOf(x));
 const plays=()=>motor.filter(m=>!m.reset),clear=()=>{motor.length=0};
 const idsOf=(a,b)=>bonds[a][b].map(e=>e.id),sorted=list=>list.slice().sort((p,q)=>p-q);
 const near=(a,b,why='')=>assert(Math.abs(a-b)<.006,why+' '+a+' ~ '+b);
 const every=()=>bonds.map((_,k)=>k),plain=x=>!tcSpec(x);
 // The first linked pair of the hand without a pulse card, and a card that is linked to neither.
 const pairOf=(ok=plain)=>{for(const a of g.hand)for(const b of g.hand)if(a!==b&&ok(a)&&ok(b)&&bonds[a][b].length)return [a,b];assert.fail('no linked pair')};
 const deal=list=>{g.hand=[...list,...g.hand.filter(z=>!list.includes(z))].slice(0,g.hand.length)};
 // Placing a card plays the game's own tap: it is let out before the motor is watched.
 const lay=x=>{toggle(x);run(160);clear()};
 const begin=()=>{start(29009,false,false);run(48)};
 // The relation a recall asks for. The first deck has no candidate list of its own.
 const recall=()=>typeof candidates==='function'?candidates().edge:prompts()[choose];
}
const START=body(open)+'\n';

// 1. The trigger by depth, on every deck. Light: the pad trembles on a card that is linked to a placed card and
//    nothing is spent. Further: the clue. To the end and held: the shown answer.
const DEPTH=body(()=>{
 begin();assert(pad&&tc.id,'the pad is read');
 const [a,b]=pairOf(),links=idsOf(a,b),lone=g.hand.find(x=>x!==a&&x!==b&&plain(x)&&!bonds[a][x].length&&!bonds[x][a].length);
 // Nothing is placed yet: a light press says so. It plays the notch of the first band and nothing else.
 onCard(b);press(6,.25);run(400);
 assert.equal(tc.analog,true);assert.equal(tc.mode,'hint');assert.equal(tc.band,0);assert.equal(layer,'');
 same(plays().map(m=>[m.ms,m.s,m.w]),[[18,0,.5]]);assert(alert.includes('먼저 한 장을 골라'));
 assert.equal(g.hints,3);assert(!g.felt.length);
 press(6,0);run(48);assert.equal(tc.mode,'');
 // A card is placed. On a card linked to it the pad trembles about every 240 ms, once the cursor has rested there.
 lay(a);onCard(b);const t0=T.clock.t;press(6,.25);run(1100);
 const first=plays(),hums=first.filter(m=>m.ms===46);
 same([first[0].ms,first[0].w],[18,.5]);
 assert(hums.length>=4&&hums.every(m=>m.s===.1&&m.w===.42),'tremble parts');
 assert(hums[0].t-t0>=TC.lead,'the tremble waits for the cursor to rest');
 for(let k=1;k<hums.length;k++)assert(Math.abs(hums[k].t-hums[k-1].t-TC.hum)<=32,'tremble period '+(hums[k].t-hums[k-1].t));
 // It spends no hint and opens nothing. The link was felt: until the hand is played it is not recalled alone.
 assert.equal(g.hints,3);assert.equal(g.aided,false);assert.equal(layer,'');
 same(sorted(g.felt),sorted(links));assert(links.every(id=>g.told.includes(id)));assert(bonds[a][b].every(wasGuided));
 same(g.swept,[String(a)]);assert.equal(tcLeft(),TC.sweeps-1);
 // Not on a card that is linked to nothing placed, and not on the placed card.
 if(lone!==undefined){onCard(lone);run(64);clear();run(520);assert.equal(plays().length,0,'a card without a link is still');assert.equal(feel.key,'')}
 on('slot0');run(64);clear();run(320);assert.equal(plays().length,0);
 // Back on the linked card it trembles again. The link is noted once.
 onCard(b);run(400);assert(plays().some(m=>m.ms===46));assert.equal(g.felt.length,links.length);assert.equal(g.swept.length,1);
 // Further in: the clue of 2.3.0, once, for one hint, with a notch at the crossing.
 clear();press(6,.6);run(160);
 assert.equal(layer,'hint');assert.equal(g.hints,2);assert.equal(solution.step,0);assert(plays().length>=1,'a notch at the clue');
 run(640);assert.equal(g.hints,2);assert.equal(solution.step,0);
 press(6,.3);run(64);press(6,.6);run(64);assert.equal(g.hints,2);assert.equal(layer,'hint');
 // To the end: the answer opens only when the trigger has stayed there. Let go early and nothing is spent.
 press(6,1);run(256);assert(tc.hold>0);assert.equal(solution.step,0);assert.equal(g.hints,2);
 press(6,.6);run(48);assert.equal(tc.hold,0);assert.equal(solution.step,0);
 clear();press(6,1);run(TC.hold*1000+96);
 assert.equal(solution.step,1);assert.equal(g.hints,1);assert(g.shown.length);
 const rise=plays().filter(m=>m.ms===56).map(m=>m.s);assert(rise.length>=3&&rise.every((s,k)=>!k||s>=rise[k-1]),'the hold rises');
 run(900);assert.equal(g.hints,1);assert.equal(layer,'hint');
 press(6,0);run(64);assert.equal(tc.mode,'');assert.equal(tc.lock,false);
 log.push({hums:hums.length,links:links.length})
});
// A card that is linked to two placed cards trembles twice a cycle.
const TWIN=body(()=>{
 begin();
 let t=null;const list=every();
 for(const x of list)if(!t&&plain(x)){const s=list.filter(z=>z!==x&&plain(z)&&bonds[z][x].length);if(s.length>1)t=[s[0],s[1],x]}
 assert(t,'a card linked to two others');const [s1,s2,x]=t;deal(t);
 lay(s1);onCard(x);press(6,.25);run(700);
 assert(plays().some(m=>m.ms===46)&&!plays().some(m=>m.ms===40),'one link, one tap');
 press(6,0);run(48);lay(s2);onCard(x);press(6,.25);run(900);
 const taps=plays().filter(m=>m.ms===40);assert(taps.length>=4&&!plays().some(m=>m.ms===46),'two links, two taps');
 assert(Math.abs(taps[1].t-taps[0].t-98)<=32);
 same(sorted(g.felt),sorted([...idsOf(s1,x),...idsOf(s2,x)]));assert.equal(g.hints,3)
});
// The last hint was spent on the clue: holding the end says so and shows nothing.
const SPENT=body(()=>{
 begin();const [a,b]=pairOf();lay(a);onCard(b);g.hints=1;
 press(6,.6);run(96);assert.equal(layer,'hint');assert.equal(g.hints,0);
 clear();press(6,1);run(1200);assert.equal(solution.step,0);assert.equal(g.hints,0);assert(alert.includes('힌트 세 번을 다 썼어'));
 assert.equal(tc.hold,0);assert(!plays().some(m=>m.ms===56),'nothing rises without a hint left')
});
// Three sweeps a hand. Each new set of placed cards that makes the pad tremble takes one, a set that was swept stays
// open, and a fourth set is refused in the same words on every card.
const CAP=body(()=>{
 begin();same([TC.cuts,TC.hold,TC.sweeps,TC.lead,TC.hum],[[.12,.45,.85],.45,3,90,240]);
 // a has two linked cards, b and d. c1 c2 c3 have no link to b. u has no link to a or to c3.
 const list=every().filter(plain),tied=(p,q)=>bonds[p][q].length>0||bonds[q][p].length>0;
 let t=null;
 for(const a of list)for(const b of list){
  if(t||a===b||!tied(a,b))continue;
  const d=list.find(z=>z!==a&&z!==b&&tied(a,z)),c=list.filter(z=>z!==a&&z!==b&&z!==d&&!tied(z,b));
  const u=c.length>2?list.find(z=>![a,b,d,c[0],c[1],c[2]].includes(z)&&!tied(z,a)&&!tied(z,c[2])):undefined;
  if(d!==undefined&&u!==undefined)t=[a,b,d,c[0],c[1],c[2],u]
 }
 assert(t&&g.hand.length>=t.length,'cards for the sweeps');const [a,b,d,c1,c2,c3,u]=t;deal(t);
 const hums=()=>plays().filter(m=>m.ms===46||m.ms===40).length;
 const sweep=(x=b)=>{onCard(x);clear();press(6,.25);run(500);const n=hums();press(6,0);run(48);return n};
 // The ring around the card under the cursor, and the dots beside the strip: large for a sweep that is left.
 const near0=v=>Math.abs(v)<.01;
 const ring=()=>{const q=items[nav];T.drawn.length=0;paint();return T.drawn.some(k=>k[0]==='roundRect'&&k[5]===16&&near0(k[1]-q.x+9.5)&&near0(k[3]-q.w-19))};
 const dots=()=>{const q=tcSpot(items[nav]);T.drawn.length=0;paint();const row=T.drawn.filter(k=>k[0]==='arc'&&near0(k[2]-q.y-12)&&k[1]>q.x+q.w);return [row.filter(k=>k[3]===4.5).length,row.filter(k=>k[3]===2.5).length]};
 assert.equal(tcLeft(),3);same(g.swept,[]);
 // The cursor passes the linked card before it has rested there: no tremble, no ring, nothing taken.
 lay(a);onCard(b);clear();press(6,.25);run(64);
 assert(feel.key.startsWith('hum'));assert.equal(feel.beats,0);assert.equal(ring(),false,'no ring before the tremble');same(dots(),[3,0]);
 on('slot0');run(240);assert.equal(hums(),0);assert.equal(tcLeft(),3);assert(!g.felt.length);
 // Rested: the tremble plays, the ring shows, one sweep is taken.
 onCard(b);run(240);assert(hums()>0);assert.equal(ring(),true);same(dots(),[2,1]);same(g.swept,[String(a)]);
 press(6,0);run(48);
 // The same set takes nothing more: not on the same card, not on another card that it makes tremble.
 assert(sweep()>0);assert.equal(tcLeft(),2);
 const told=g.felt.length;assert(sweep(d)>0);assert.equal(tcLeft(),2);assert(g.felt.length>told,'the other card tells its own links');
 // A second card makes a new set, in whatever order the two were placed. It takes a sweep though it tells nothing new.
 const known=g.felt.length;
 lay(c1);assert(sweep()>0);assert.equal(tcLeft(),1);assert.equal(g.felt.length,known);
 lay(a);lay(a);same(g.sel,[c1,a]);assert(sweep()>0);assert.equal(tcLeft(),1);
 lay(c1);lay(c2);assert(sweep()>0);assert.equal(tcLeft(),0);assert.equal(g.swept.length,3);
 // A fourth set: nothing trembles and nothing is marked. The words are the same on a card with a link and on one without.
 lay(c2);lay(c3);assert(tcLinks(b).length&&!tcLinks(u).length);
 for(const x of [b,u]){
  alert='';onCard(x);clear();press(6,.25);run(500);
  assert.equal(hums(),0,'a fourth set is still');assert.equal(feel.key,'');assert(alert.includes('한 수에 세 번까지'),'said on every card');assert.equal(ring(),false);same(dots(),[0,3]);
  press(6,0);run(48)
 }
 assert.equal(g.felt.length,known);assert.equal(g.swept.length,3);assert.equal(g.hints,3);
 // The sets that were swept stay open.
 lay(c3);assert(sweep()>0);lay(c2);assert(sweep()>0);assert.equal(g.swept.length,3);
 // Further in, the clue opens as ever.
 lay(c2);lay(c3);onCard(b);press(6,.6);run(96);assert.equal(layer,'hint');assert.equal(g.hints,2);press(6,0);run(48);modal();
 // The next hand has its three again. A placed card does not tremble and takes nothing.
 resetHints();same(g.swept,[]);assert.equal(tcLeft(),3);
 g.sel=[a,b];on('slot1');clear();press(6,.25);run(400);assert.equal(hums(),0,'a placed card is still');assert.equal(tcLeft(),3);press(6,0);run(48);
 assert(sweep(d)>0);assert.equal(tcLeft(),2)
});

// 2. What stays as it was: a trigger without depth, the setting turned off, the F key, and a trigger that showed
//    its end before it showed depth.
const ENDS=body(()=>{
 begin();const [a,b]=pairOf();lay(a);onCard(b);
 press(6,1);run(64);assert.equal(tc.analog,false);assert.equal(layer,'hint');assert.equal(g.hints,2);assert.equal(tc.mode,'');
 run(900);assert.equal(solution.step,0);assert.equal(g.hints,2);assert(!g.felt.length);
 press(6,0);run(48);press(6,1);run(64);assert.equal(g.hints,2);assert.equal(solution.step,0)
});
const OFF=body(()=>{
 db.touch=false;begin();const [a,b]=pairOf();lay(a);onCard(b);
 press(6,.25);run(96);assert.equal(layer,'hint');assert.equal(g.hints,2);assert.equal(tc.mode,'');assert(!g.felt.length);
 assert(plays().every(m=>m.ms!==18&&m.ms!==46));
 press(6,1);run(900);assert.equal(solution.step,0);assert.equal(g.hints,2);
 // The setting is one of the seven switches of the settings dialog.
 press(6,0);run(48);modal('opts');paint();assert(items.some(q=>q.id==='opttouch'));
 same(items.filter(q=>q.id.startsWith('opt')).map(q=>q.id),['optaudio','optmusic','optfast','optreduced','optpad','opttouch','optswap'])
});
const FKEY=body(()=>{
 begin();const [a,b]=pairOf();lay(a);onCard(b);
 key('keydown','KeyF');run(64);assert.equal(layer,'hint');assert.equal(g.hints,2);assert(!g.felt.length);key('keyup','KeyF');run(32);assert.equal(layer,'hint')
});
const LATE=body(()=>{
 begin();const [a,b]=pairOf();lay(a);onCard(b);
 press(6,1);run(32);assert.equal(tc.analog,false);assert.equal(layer,'hint');assert.equal(g.hints,2);
 // The same press now shows depth: it stays the plain press it was taken for.
 press(6,.9);run(900);assert.equal(tc.analog,true);assert.equal(tc.lock,true);assert.equal(solution.step,0);assert.equal(g.hints,2);
 press(6,0);run(48);assert.equal(tc.lock,false);modal();
 press(6,.25);run(400);assert.equal(tc.mode,'hint');assert.equal(tc.band,0);assert.equal(layer,'');assert.equal(g.hints,2);assert(g.felt.length)
});
// Away from the window nothing plays, and a trigger held on the way back does nothing until it is let go: no notch,
// no clue, nothing spent, wherever the pad itself starts to call the trigger pressed.
const AWAY=body(()=>{
 begin();const [a,b]=pairOf();lay(a);onCard(b);press(6,.25);run(400);assert(feel.key.startsWith('hum'));
 T.focus.on=false;run(64);clear();run(400);assert.equal(plays().length,0);assert.equal(tc.mode,'');assert.equal(feel.key,'');
 press(6,.5);run(64);T.focus.on=true;clear();run(300);assert.equal(layer,'');assert.equal(g.hints,3);assert.equal(plays().length,0,'still on the way back');
 press(6,1);run(900);assert.equal(layer,'');assert.equal(g.hints,3);
 press(6,0);run(48);press(6,.6);run(64);assert.equal(layer,'hint');assert.equal(g.hints,2)
});
// The game's own accents come first: while one is queued the tremble waits, then goes on.
const ACCENT=body(()=>{
 begin();const [a,b]=pairOf();lay(a);onCard(b);press(6,.25);run(400);clear();
 rum.memory(false);const t0=T.clock.t;run(16);assert(rum.busy());
 let quiet=0;while(rum.busy()&&quiet<2000){run(16);quiet+=16}
 const end=T.clock.t,mine=plays().filter(m=>m.ms===46&&m.t>t0&&m.t<end);assert.equal(mine.length,0,'no tremble over an accent');
 clear();run(600);assert(plays().filter(m=>m.ms===46).length>=2)
});

// 3. A felt link in the score, the review and the play log.
const SCORE=body(()=>{
 begin();const mem=deckRotation(),day=Math.floor(Date.now()/86400000),fresh=()=>{rcMemo.k=''};
 const [a,b]=pairOf(),e=bonds[a][b][0],at=v=>v.hits.findIndex(h=>h.e.id===e.id),scale=()=>{const v=evaluate([a,b],-1);return v.scale[at(v)]};
 // The link is due for its double.
 mem.items[e.id]={at:mem.tick-5,day:day-1,level:1,mode:0,strong:true};fresh();
 assert.equal(scale(),RC.due);const alone=evaluate([a,b],-1).n;
 lay(a);onCard(b);press(6,.25);run(400);press(6,0);run(48);assert(g.felt.includes(e.id));
 // Felt: no double in this hand.
 assert.equal(scale(),1);const now=evaluate([a,b],-1);assert(now.n<alone);
 const felt=g.felt.slice();g.sel=[a,b];g.bet=-1;submit();const v=g.report;assert.equal(v.scale[at(v)],1);
 // The review keeps it as hinted, and the fitted difficulty does not count it as made alone.
 assert.equal(mem.items[e.id].mode,2);
 const fit=g.fitRun.now;assert.equal(fit.links,v.hits.length);
 assert.equal(fit.alone,v.hits.filter((h,k)=>!(v.scale[k]<1)&&!felt.includes(h.e.id)).length);assert(fit.alone<fit.links);
 log.push({alone,felt:v.n,links:v.hits.length,key:statsKey(e)});
 advance(true);
 // The next hand: nothing is felt any more, the link waits two hands like a clue, then it is due as a hinted one.
 if(g&&scene==='game'){
  same(g.felt,[]);same(g.swept,[]);assert(g.past.includes(e.id));assert(!wasGuided(e));
  resetHints();resetHints();mem.tick+=2;fresh();assert.equal(rcDue().get(e.id),2)
 }
});

// 4. Cards that name a pulse (decks 2 and 5). Which they are, and how a written pulse is put together.
const NAMES=body(()=>{
 const read=()=>packs.map((p,k)=>{loadPack(k);return every().filter(x=>tcSpec(x)).map(han)});
 log.push(read());
 if(typeof switchExpedition==='function'){switchExpedition();log.push(read());switchExpedition()}
 loadPack(0);
 // 脈 as a vessel, a formula or a sign is not a pulse.
 for(const name of ['舒經脈','通脈四逆湯','筋脈拘急','生脈散','任脈虛','其脈空虛','寒凝血脈','氣血不榮經脈','經脈失養','筋脈失養','脈凝變色','加減復脈湯','脈中','脈','肺朝百脈'])assert.equal(tpName.test(name),false,name);
 // Every pulse of the table alone is the trainer's own entry.
 for(const [ch,[code,bpm,pat]] of Object.entries(TP.table)){
  const p=tpCompose(ch);same([p.code.join(''),p.bpm,p.pat,p.amp],[code,bpm,TP.repeat[pat],[1]]);assert(p.level.every(x=>x===1));
  for(const letter of code)assert(letter==='-'||TP.shapes[letter],'shape '+letter)
 }
 assert.equal(Object.keys(TP.table).length,28);same(TP.cuts,[.12,.35,.70,.95]);
 log.push(JSON.stringify([TP.table,TP.repeat,TP.shapes,TP.thin]));
 // Several characters: 浮 沈 伏 say where, the first other character how it feels, 遲 數 疾 how fast, 結 代 促 where it pauses.
 let p=tpCompose('浮緊');assert.equal(p.code.join(''),'JJJJ');assert.equal(p.bpm,78);near(p.level[0],1);assert(p.level[1]<1&&p.level[2]<p.level[1]&&p.level[2]>0);
 p=tpCompose('沈緊');assert.equal(p.code.join(''),'-JJJ');assert.equal(p.level[0],0);near(p.level[2],1);near(p.level[3],1);assert(p.level[1]<p.level[2]);
 p=tpCompose('沈遲有力');assert.equal(p.bpm,49);near(Math.max(...p.level),1.25);assert.equal(p.level[0],0);
 p=tpCompose('沈細數');assert.equal(p.bpm,102);assert.equal(p.code.join(''),'-FFF');
 p=tpCompose('沈結');assert.equal(p.bpm,54);same(p.pat,TP.repeat[3]);
 p=tpCompose('結代');same(p.pat,[1,1,2.05,1,1,2.65]);assert.equal(p.bpm,54);
 p=tpCompose('微欲絶');same(p.amp,[1,.7,.45,.22,0,0]);assert.equal(p.code.join(''),'uui-');
 p=tpCompose('緩弱');assert.equal(p.code.join(''),'lBbL');near(p.level[0],.65);
 p=tpCompose('弱無力');near(p.level[2],.6);p=tpCompose('實有力');near(p.level[0],1.25);p=tpCompose('洪大');near(p.level[0],1.2);
 p=tpCompose('洪數');assert.equal(p.code.join(''),'HHbd');assert.equal(p.bpm,102);
 assert.equal(tpCompose('澁').bpm,59);assert.equal(tpCompose('力'),null);
 // What stays readable when the pulse is covered.
 const keep=name=>{const m=name.match(tpName)||name.match(/^壯熱(滑數)$/);return name.length-m[1].length};
 same(['脈浮緊','其脈浮','乏力脈弱','壯熱滑數','舌紫脈澁'].map(keep),[1,2,3,2,3])
});
// A press that starts on a pulse card plays its pulse by depth and spends nothing.
const TAKE=body(()=>{
 choosePack=packs.findIndex((p,k)=>{loadPack(k);return every().some(x=>tcSpec(x))});begin();
 const x=every().find(z=>tcSpec(z)&&tcSpec(z).pat.length===1&&tcSpec(z).amp.length===1),spec=tcSpec(x),other=g.hand.find(plain);deal([other,x]);
 const shapeAt=d=>spec.code[d]==='-'||!spec.level[d]?[]:TP.shapes[spec.code[d]].map(([ms,lo,hi])=>[ms,Math.min(1,lo*spec.level[d]),Math.min(1,hi*spec.level[d])]);
 const matches=(got,d)=>{const s=shapeAt(d);assert(got.length>=s.length,'parts at depth '+d);s.forEach((q,k)=>{near(got[k].ms,q[0]);near(got[k].s,q[1],'strong');near(got[k].w,q[2],'weak')});return s.length};
 onCard(x);clear();press(6,.25);run(2600);
 assert.equal(tc.mode,'pulse');assert.equal(tc.depth,0);assert.equal(layer,'');assert.equal(g.hints,3);assert(!g.felt.length);
 const got=plays(),n=matches(got,0);assert(n>0,'felt at the first depth');
 const beats=got.filter((m,k)=>k%n===0).map(m=>m.t);assert(beats.length>=3);
 for(let k=1;k<beats.length;k++)assert(Math.abs(beats[k]-beats[k-1]-60000/spec.bpm)<=32,'beat '+(beats[k]-beats[k-1]));
 assert(tc.took.has(x));
 // Deeper: the same card at the other three depths.
 for(const [v,d] of [[.5,1],[.8,2],[1,3]]){clear();press(6,v);run(1300);assert.equal(tc.depth,d);const deep=plays();if(shapeAt(d).length)matches(deep,d);else assert.equal(deep.length,0)}
 assert.equal(layer,'');assert.equal(g.hints,3);
 // The press stays a pulse press on any card: off the pulse card it is still, and it never opens a clue.
 onCard(other);run(64);clear();run(600);assert.equal(plays().length,0);assert.equal(layer,'');assert.equal(g.hints,3);
 press(6,0);run(64);assert.equal(tc.mode,'');assert.equal(feel.key,'');
 // A press that starts on another card stays a hint press on the pulse card.
 onCard(other);press(6,.25);run(64);assert.equal(tc.mode,'hint');onCard(x);run(600);assert.equal(tc.mode,'hint');assert(!feel.key.startsWith('pulse'));
 press(6,0);run(64);log.push({card:han(x),bpm:spec.bpm})
});
// A trigger without depth holds the pulse, and up and down step the depth while it is held.
const HOLD=body(()=>{
 choosePack=packs.findIndex((p,k)=>{loadPack(k);return every().some(x=>tcSpec(x))});begin();
 const x=every().find(z=>tcSpec(z)),other=g.hand.find(plain);deal([other,x]);
 onCard(x);const at=nav;clear();press(6,1);run(900);
 assert.equal(tc.analog,false);assert.equal(tc.dig,true);assert.equal(tc.mode,'pulse');assert.equal(tc.depth,0);assert.equal(layer,'');assert.equal(g.hints,3);
 click(13);assert.equal(tc.depth,1);assert.equal(nav,at);
 for(let k=0;k<4;k++)click(13);assert.equal(tc.depth,3);
 click(12);assert.equal(tc.depth,2);assert.equal(nav,at);
 press(6,0);run(64);assert.equal(tc.dig,false);assert.equal(tc.mode,'');assert.equal(g.hints,3);assert.equal(layer,'');
 click(13);assert.notEqual(nav,at,'down moves the cursor again');
 onCard(other);press(6,1);run(64);assert.equal(layer,'hint');assert.equal(g.hints,2)
});
// The F key does the same without a pad, and the parts sound as two tones when there is no motor.
const KEYS=body(()=>{
 const heard=[];tone=(f,d,v)=>{heard.push([f,v])};db.audio=true;
 choosePack=packs.findIndex((p,k)=>{loadPack(k);return every().some(x=>tcSpec(x))});begin();assert(!pad);
 const x=every().find(z=>tcSpec(z)),other=g.hand.find(plain);deal([other,x]);onCard(x);
 heard.length=0;key('keydown','KeyF');run(900);
 assert.equal(tc.key,true);assert.equal(tc.mode,'pulse');assert.equal(tc.depth,0);assert.equal(layer,'');assert.equal(g.hints,3);
 assert(heard.length&&heard.every(h=>h[0]===132||h[0]===352),'two tones');
 key('keydown','ArrowDown');run(32);assert.equal(tc.depth,1);key('keydown','ArrowUp');run(32);assert.equal(tc.depth,0);
 key('keyup','KeyF');run(32);assert.equal(tc.key,false);assert.equal(tc.mode,'');
 const at=nav;key('keydown','ArrowDown');run(32);assert.notEqual(nav,at);
 onCard(other);key('keydown','KeyF');run(32);assert.equal(layer,'hint');assert.equal(g.hints,2);
 // Nothing is covered without a pad.
 assert.equal(tpCan(),false);
 // With the sound off there is nothing to take a pulse with: F on the pulse card is the plain clue.
 modal();db.audio=false;onCard(x);key('keydown','KeyF');run(32);assert.equal(tc.key,false);assert.equal(tc.mode,'');assert.equal(layer,'hint');key('keyup','KeyF')
});
// The tremble of the light clue sounds too when the motor is switched off.
const TONES=body(()=>{
 const heard=[];tone=(f,d,v)=>{heard.push([f,v])};db.audio=true;db.pad=false;
 begin();const [a,b]=pairOf();lay(a);onCard(b);heard.length=0;press(6,.25);run(700);
 assert.equal(plays().length,0);assert(heard.filter(h=>h[0]===352).length>=2);assert(g.felt.length)
});
// 5. The cover. With a pad that can play them, pulse cards among the recall candidates are dealt covered and are
//    chosen only after their pulse was taken. At a gate-keeper the pulse cards of the board are covered too.
const VEIL=body(()=>{
 choosePack=packs.findIndex((p,k)=>{loadPack(k);return every().some(x=>tcSpec(x))});begin();assert(tpCan());
 // A question whose candidates hold a pulse card.
 const seek=()=>{
  for(const a of every())if(plain(a)){g.sel=[a];const ps=prompts();for(let k=0;k<ps.length;k++){choose=k;if(candidates().ids.some(z=>tcSpec(z)))return [a,k]}}
  return null
 };
 const found=seek();assert(found,'a recall with a pulse candidate');
 const a=found[0];deal([a]);g.sel=[a];summon();assert.equal(layer,'call');choose=found[1];
 T.inked.length=0;paint();
 const v=candidates().ids.find(z=>tcSpec(z)),mask=tpMask(v,han(v));
 assert(mask.endsWith('？')&&mask.length===tcSpec(v).keep+1);assert(T.inked.includes(mask),'the cover is drawn');
 // It is not chosen before its pulse was taken, and taking it spends nothing.
 on('answer'+v);activate(nav);assert.equal(layer,'call');assert(alert.includes('먼저 짚어 봐'));assert.equal(g.sel.length,1);assert.equal(g.magic,1);
 clear();press(6,.25);run(1500);assert.equal(tc.mode,'pulse');assert(tc.took.has(v));assert.equal(g.hints,3);assert.equal(layer,'call');press(6,0);run(48);
 activate(nav);assert.equal(layer,'');assert.equal(g.magic,0);
 // What was taken is forgotten when the dialog closes.
 run(32);assert.equal(tc.took.size,0);
 // A gate-keeper: the pulse cards of the hand, of the placed cards and of the recall question are covered.
 // It is the only pulse card of the hand, so that its cover can be counted.
 g.sel=[];g.gift=[];g.magic=1;const x=every().find(z=>tcSpec(z)&&out[z].length),m=tpMask(x,han(x));
 g.hand=[x,...every().filter(z=>plain(z)&&z!==x)].slice(0,g.hand.length);assert.equal(g.hand.filter(z=>tcSpec(z)).length,1);
 // Painted twice: the first pass can end early to move the cursor and start again.
 const drawn=()=>{paint();T.inked.length=0;paint();return T.inked.filter(t=>t===m).length};
 assert.equal(drawn(),0,'an ordinary gate shows it');
 g.stage=2;assert(boss());assert.equal(tpGate(x),true);assert.equal(drawn(),1,'covered in the hand');
 g.sel=[x];assert.equal(drawn(),2,'covered in the hand and in its slot');
 summon();assert.equal(layer,'call');assert(cue(prompts()[choose],x).startsWith(m+'  ·  '));modal();
 // The clue and the tally show it.
 layer='hint';assert(cue(prompts()[0],x).startsWith(han(x)+'  ·  '));layer='';
 g.intro=true;assert.equal(tpGate(x),false);g.intro=false;
 // Without the setting nothing is covered and a candidate is chosen at once.
 db.touch=false;assert.equal(tpGate(x),false);assert.equal(drawn(),0);
 g.stage=0;const again=seek();assert(again);deal([again[0]]);g.sel=[again[0]];g.magic=1;summon();assert.equal(layer,'call');choose=again[1];
 const w=candidates().ids.find(z=>tcSpec(z));T.inked.length=0;paint();assert(!T.inked.includes(tpMask(w,han(w))),'no cover among the candidates');
 tpAnswer(w);assert.equal(layer,'');
 log.push({covered:han(v),as:mask})
});
// 6. Without the trigger 2.7.0 plays as 2.6.0: the same hands, scores, hints and play log.
const SAMEPLAY=body(()=>{
 begin();const rows=[];
 for(let n=0;n<4&&g&&scene==='game';n++){
  if(n===1){handHint();assert.equal(layer,'hint');rcReveal();acceptHint()}
  else if(n===2){const a=g.hand.find(z=>out[z].length);g.sel=[a];summon();if(layer==='call')answer(other(recall(),a))}
  if(g.sel.length<2)g.sel=pairOf(()=>true);
  g.bet=-1;submit();const v=g.report;rows.push([v.ids,v.n,v.scale,g.hints,g.points]);advance(true)
 }
 log.push(rows)
});
// 7. The help: the six pages of 2.6.0, then a page for the trigger and, where pulses are taken, one for them.
const HELP=body(()=>{
 begin();log.push(JSON.parse(JSON.stringify(tutorials)));
 const n=tutorials.length;help();T.inked.length=0;paint();assert(T.inked.includes('1 / '+n));
 on('이전');activate(nav);assert.equal(guideStep,n-1);T.inked.length=0;paint();
 assert(T.inked.includes(n+' / '+n));assert(T.inked.includes(tutorials[n-1][0]));
 assert(items.some(q=>q.id==='완료')&&!items.some(q=>q.id==='다음'));
 on('완료');activate(nav);assert.equal(layer,'');
 help();guideStep=n-2;paint();on('다음');activate(nav);assert.equal(guideStep,n-1)
});
// 8. A run saved under 2.6.0 goes on under 2.7.0 and back, and the trigger works on it.
const LEAVE=body(()=>{
 begin();g.sel=pairOf(()=>true);g.bet=-1;submit();assert(g.report);log.push(g.stage)
});
const BACK=body(()=>{
 assert(g,'a saved run');resume();run(48);assert.equal(layer,'count');advance(true);run(48);
 if(!g||scene!=='game')log.push('over');
 else{
  if(typeof tcRead==='function'){
   // What 2.6.0 never wrote is not missed.
   delete g.felt;delete g.swept;
   const [a,b]=pairOf();lay(a);onCard(b);press(6,.25);run(400);press(6,0);run(48);
   assert(g.felt.length);assert.equal(g.swept.length,1);toggle(a);run(160)
  }
  // The gate is kept open so that the same run can be carried on.
  g.sel=pairOf(()=>true);g.left=4;g.points=-1e9;g.bet=-1;submit();assert(g.report);log.push('resumed')
 }
});

const PULSES={
 1:[[[],['脈實有力','脈弱無力','乏力脈弱','壯熱滑數','乏力脈微','熱退脈緩','脈遲無力','脈微欲絶'],['舌紫脈澁'],['脈洪數'],[],[]]],
 4:[[['脈浮緩','脈浮緊','脈結代'],['脈沈結','脈浮','脈沈緊','脈浮滑'],['脈弦','脈洪大','脈沈遲有力'],['脈緩弱','脈沈微細','脈微欲絶','脈沈','脈沈細數'],['脈細欲絶'],['其脈浮','脈微細']],
    [['脈浮數','脈洪大'],[],['脈浮數','脈洪大','脈虛'],['脈洪大'],[],[]]]
};
// The first sixteen hex digits of the SHA-256 of JSON.stringify([TP.table,TP.repeat,TP.shapes,TP.thin]).
const TRAINER='7984174a60438d2d';
const events=(r,kind)=>r.segments.flatMap(s=>s.events).filter(e=>e.kind===kind);
for(let i=0;i<6;i++){
 const taking=i===1||i===4,script=build(i,5).split('<script>').at(-1).split('</script>')[0];
 new vm.Script(script);
 assert.equal(script.includes('function tpCompose('),taking,'pulse code only where pulse cards are');

 const depth=play(i,DEPTH);
 // The play log of that scenario: one felt event with the link, then one clue and one shown answer.
 const feels=events(depth,'feel');
 assert.equal(feels.length,1,'felt once '+i);assert.equal(feels[0].exposed.length,depth.log[0].links);assert.equal(feels[0].sweep,true);
 same(events(depth,'hint').map(e=>e.source),['hand','hint']);
 const gate=summarizePlay(depth.segments).gates[0];assert.equal(gate.feels,1);assert.equal(gate.hints,2);
 play(i,TWIN);play(i,SPENT);
 // Three sweeps in that hand and one in the next. The play log has the four, the tremble that told links without
 // taking a sweep, the two sweeps that told nothing new, and no clue but the one that was asked for.
 const cap=play(i,CAP);
 same(events(cap,'feel').map(e=>[e.sweep,e.exposed.length>0]),[[true,true],[false,true],[true,false],[true,false],[true,true]],'sweeps in the play log '+i);
 assert.equal(summarizePlay(cap.segments).gates[0].feels,4);assert.equal(events(cap,'hint').length,1);
 play(i,ENDS,{trigger:'ends'});play(i,OFF);play(i,FKEY,{trigger:null});play(i,LATE,{trigger:'ends'});play(i,AWAY);play(i,AWAY,{trigger:'deep'});play(i,DEPTH,{trigger:'deep'});play(i,ACCENT);play(i,TONES);

 const score=play(i,SCORE),felt=events(score,'feel');
 assert.equal(felt.length,1);assert(felt[0].exposed.includes(score.log[0].key));assert.equal(events(score,'hint').length,0);
 // The hand in the play log: the felt link is a helped one, so it is no hint-free answer for the recall rate.
 const hand=events(score,'hand')[0];assert(hand.help.includes(score.log[0].key));assert(!hand.direct.includes(score.log[0].key));assert.equal(hand.hint,true);
 assert(score.log[0].felt<score.log[0].alone);

 // The same scripted hands under 2.6.0 and 2.7.0, with and without a pad.
 const old=play(i,SAMEPLAY,{level:4,trigger:null});
 same(play(i,SAMEPLAY,{trigger:null}).log,old.log,'2.7.0 without a pad '+i);same(play(i,SAMEPLAY).log,old.log,'2.7.0 with a pad at rest '+i);
 same(play(i,SAMEPLAY,{trigger:null}).segments.map(s=>s.events.map(e=>e.kind)),old.segments.map(s=>s.events.map(e=>e.kind)));

 const saved={};play(i,LEAVE,{level:4,mem:saved});
 for(const level of [5,4,5])same(play(i,BACK,{level,mem:saved}).log,['resumed'],'the saved run under '+ruleSets[level][0]);

 // The help pages.
 const was=play(i,HELP,{level:4}).log[0],pages=play(i,HELP).log[0];
 assert.equal(was.length,6);assert.equal(pages.length,taking?8:7);
 same(pages.slice(0,6).map((p,k)=>p.filter((_,j)=>!(taking&&k===3&&j===3))),was.map((p,k)=>p.filter((_,j)=>!(taking&&k===3&&j===3))),'the six pages of 2.6.0');
 assert.equal(pages[6][0],'손끝 단서');assert(pages[6][4].includes('한 수에 세 번까지'));assert(pages[6].every(line=>line));
 if(taking){assert.equal(pages[7][0],'맥 짚기');assert(pages[7][1].includes('실제 맥이나 진단과는 달라'));assert(pages[3][3].startsWith(was[3][3]))}

 if(taking){
  const names=play(i,NAMES).log,values=names.pop();
  same(names,PULSES[i],'pulse cards of deck '+(i+1));
  // The 28 pulses are the pulse trainer's own numbers. A change to any of them has to be meant.
  assert.equal(createHash('sha256').update(values).digest('hex').slice(0,16),TRAINER,'pulse values of deck '+(i+1));
  const take=play(i,TAKE);assert.equal(events(take,'hint').length,0);assert.equal(events(take,'feel').length,0);
  play(i,HOLD,{trigger:'ends'});play(i,KEYS,{trigger:null});
  const veil=play(i,VEIL);
  console.log(i+1,'trigger by depth, felt links, pulse cards ('+PULSES[i].flat(2).length+', taken '+take.log[0].card+' at '+take.log[0].bpm+' a minute), cover ('+veil.log[0].covered+' as '+veil.log[0].as+')')
 }else console.log(i+1,'trigger by depth, felt links ('+depth.log[0].hums+' trembles in 1.1 s), plain presses, score '+score.log[0].alone+' -> '+score.log[0].felt)
}
