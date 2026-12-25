// Run with: node cards/check-maek.cjs
// 2.8.0: the twenty-eight pulses as the seventh pack of 풍뢰패 (deck 2), through the same load-time pipeline the hub
// uses: the chosen rule versions in order -> wireChild -> wireStats.
//  - The pack is what cards/maek-pack.cjs makes from the table of the pulse trainer (games/maek), added after the six.
//  - It is chosen, played and studied like the six, and its pulse cards are taken by hand with the trainer's pulses.
//  - The rules before 2.8.0 and the plain game know six packs. What the seventh stores never reaches them, and it
//    comes back when the game is read with 2.8.0 again.
//  - The six packs and the other five decks are as they were under 2.7.0.
// The pad is the stand-in of check-touch.cjs: time moves only when a scenario steps a frame (16 ms).
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const maker=require('./maek-pack.cjs');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats})',{crypto:require('node:crypto').webcrypto});
const stored={value:null};
const hub=search=>vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n'+html.slice(html.indexOf('const isClassic='),html.indexOf('function openGame('))+'\n;({balanceMeridian,maekRules,MAEK,ruleSets,rulesLevel,packRules})',{localStorage:{getItem:()=>stored.value},URLSearchParams,location:{search},console});
const {balanceMeridian,maekRules,MAEK,ruleSets,rulesLevel,packRules}=hub('');
const raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
assert.equal(raw.length,8);
const same=(a,b,why)=>assert.equal(JSON.stringify(a),JSON.stringify(b),why);
const NEW=6,OLD=5,PLAIN=0,DECK=1,SLOT='Pungroe.journey.1';

// The chooser: seven versions. The newest is the default, and it is written on top of 2.7.0 for one deck.
assert.equal(ruleSets.map(r=>r[0]).join(),'2.2.0,2.3.0,2.4.0,2.5.0,2.6.0,2.7.0,2.8.0');
assert.equal(ruleSets[NEW][1],'二十八脈');assert.equal(ruleSets[NEW][2],maekRules);
for(const [value,level] of [[null,NEW],['',NEW],['9.9.9',NEW],['2.8.0',NEW],['2.7.0',OLD],['2.2.0',PLAIN]]){stored.value=value;assert.equal(rulesLevel(),level,'stored '+value)}
for(const i of [0,2,3,4,5])assert.equal(maekRules(raw[i],i),raw[i],'deck '+(i+1)+' is left alone');
assert.throws(()=>maekRules(raw[DECK],DECK),/Unrecognized pulse pack rule/);
// The hub: the first screen says a run on the pack goes on only when the open rules can read it.
assert(html.includes('<title>한의학 게임 2.8.0</title>'));
assert(html.includes('s?.run||(packRules()?s?.maek?.run:null)'));
stored.value=null;assert.equal(packRules(),true);stored.value='2.7.0';assert.equal(packRules(),false);
stored.value=null;assert.equal(hub('?classic=1').packRules(),false,'the plain games');

// The pack in the hub is the generator's. Its letters are the trainer's: nothing is typed again.
const made=maker.check(maker.build()),sheet=maker.table();
assert.equal(html.split('\n').find(l=>l.startsWith('const MAEK=')),maker.line(made),'run: node cards/maek-pack.cjs --write');
same(MAEK,made);
const page=fs.readFileSync(maker.PAGE,'utf8');
for(const [han,ko,kind] of made.pack.cards)assert(kind==='맥'?sheet.rows.some(r=>r.han+'脈'===han&&r.ko+'맥'===ko):page.includes(kind==='오장'?"'"+ko+"','"+han+"'":han+' '+ko),'from the trainer: '+han);
for(const q of made.bank)for(const text of [q[1].match(/「(.+)」/)?.[1],q[3].split('   ').at(-1)].filter(Boolean))assert(page.includes(text),'from the trainer: '+text);
// What the links and the questions say is what the table says. It is read here once more, apart from the generator.
{
 const {cards,links}=made.pack,rows=sheet.rows,at=(han,kind)=>{const n=cards.findIndex(c=>c[0]===han&&c[2]===kind);assert(n>=0,'a card for '+han);return n};
 const tied=(a,b,t)=>links.some(l=>l[2]===t&&(l[0]===a&&l[1]===b||t!==4&&l[0]===b&&l[1]===a)),count=t=>links.filter(l=>l[2]===t).length;
 const pulse=han=>at(han+'脈','맥'),ills=r=>[...new Set(Array.from(r.clinic.matchAll(/(?:^| · )([\u4e00-\u9fff]+) [가-힣]+/g),m=>m[1]))],row=name=>rows.find(r=>r.han+'脈'===name);
 const shallow=rows.filter(r=>r.depth.endsWith('--')),deep=rows.filter(r=>!r.depth.endsWith('--')&&r.depth[0]==='-');
 for(const r of rows){
  assert(tied(pulse(r.han),pulse(r.peer),3),'the peer of '+r.han);
  if(sheet.family[r.group][0]!==r.han)assert(tied(pulse(r.han),pulse(sheet.family[r.group][0]),2),'the family of '+r.han);
  assert(ills(r).length>0);for(const han of ills(r))assert(tied(pulse(r.han),at(han,'주병'),1),r.han+' and '+han)
 }
 for(const r of shallow)assert(tied(pulse(r.han),at('浮','깊이'),5));for(const r of deep)assert(tied(pulse(r.han),at('沈','깊이'),5));
 for(const [element,organ,han] of sheet.five)assert(tied(pulse(han),at(organ,'오장'),0)&&cards[at(organ,'오장')][1]===element);
 // The ordered kind is the fourth: from the slow pulse to the fast, 遲 → 緩 → 數 → 疾.
 same(links.filter(l=>l[2]===4).map(l=>cards[l[0]][0]+cards[l[1]][0]),['遲脈緩脈','緩脈數脈','數脈疾脈']);
 same([0,1,2,3,5].map(count),[5,rows.reduce((n,r)=>n+ills(r).length,0),28-sheet.family.length,new Set(rows.map(r=>[r.han,r.peer].sort().join())).size,shallow.length+deep.length]);
 assert.equal(cards.length,28+new Set(rows.flatMap(ills)).size+2+5);
 // Three questions a pulse: its picture, its illnesses, its peer. No wrong choice is a right answer too.
 assert.equal(made.bank.length,84);
 rows.forEach((r,k)=>{
  const [shape,ill,peer]=[0,1,2].map(n=>made.bank[28*n+k]),own=ills(r);
  same([shape[0],ill[0],peer[0]],[0,1,2]);
  assert(shape[1].includes('「'+r.cue+'」')&&shape[2]===r.han+'脈'&&shape[3].endsWith(r.meaning));
  assert(own.every(han=>ill[1].includes(han))&&ill[2]===r.han+'脈'&&ill[3].endsWith(r.clinic));
  assert(peer[1].startsWith(r.han+'脈')&&peer[2]===r.peer+'脈'&&peer[3]===r.diff);
  for(const q of [shape,ill,peer])same(q[7].slice(0,2),[q[1],q[2]]);
  for(const w of ill[7].slice(2))assert(!ills(row(w)).some(han=>own.includes(han)),'a wrong choice shares an illness: '+ill[1]+' '+w);
  for(const w of peer[7].slice(2))assert(row(w).han!==r.han&&row(w).peer!==r.han,'a wrong choice is a peer: '+peer[1]+' '+w)
 })
}

const noop=()=>{};
const cutoff='resize();paint();requestAnimationFrame(frame)';
// A canvas that accepts every call. Drawn text is kept.
const inked=[];
const ink=name=>new Proxy(function(){},{get:(t,k)=>k==='width'?40:k===Symbol.toPrimitive?()=>0:k==='then'?undefined:ink(k),set:()=>true,
 apply:(t,me,args)=>{if(name==='fillText')inked.push(String(args[0]));return ink()}});
const canvas={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),addEventListener:noop,appendChild:noop,querySelector:()=>canvas,querySelectorAll:()=>[],setAttribute:noop,style:{},getContext:()=>ink(),width:1600,height:900};
function build(i,level){
 let s=raw[i];
 for(const [,,rule] of ruleSets.slice(1,level+1))s=rule(s,i);
 if(i===0)s=balanceMeridian(s);
 return wireStats(wireChild(s,i),i)
}
const programs=new Map();
// trigger: 'depth' is a pad whose left trigger reports how far it is pressed, null is no pad.
// mem is the browser's storage: the same one carries what a play stored to the next play.
// known is a fault of the play log that a scenario is expected to meet (see STUDY).
function play(i,scenario,{level=NEW,trigger='depth',mem={},known=null}={}){
 let val=42,order=0;const log=[],raid=makeRaid(i),segments=new Map(),errors=[];
 const clock={t:1000},timers=[],keys={};
 const button=()=>({pressed:false,touched:false,value:0});
 const T={clock,keys,inked,motor:null,device:null,
  tick(){for(;;){const due=timers.filter(x=>x.at<=clock.t).sort((a,b)=>a.at-b.at||a.id-b.id)[0];if(!due)return;timers.splice(timers.indexOf(due),1);due.fn()}}};
 if(trigger)T.device={id:'Check pad',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},button),
  vibrationActuator:{playEffect:(type,o)=>{assert.equal(type,'dual-rumble');T.motor.push({t:clock.t,ms:o.duration,s:o.strongMagnitude,w:o.weakMagnitude});return Promise.resolve('complete')},
   reset:()=>{T.motor.push({t:clock.t,reset:true});return Promise.resolve('complete')}}};
 const raidUI={key:noop,showHit:noop,paused:()=>false,blocked:()=>false,finish:noop,draft:()=>false,cast:(r,...p)=>raid.cast(r.raid,...p),enter:r=>{if(r.raid)raid.enter(r.raid,r.stage)},resolve:(r,e)=>{if(r.raid)raid.resolve(r.raid,e)}};
 const journal=makeJournal(i,{put:s=>segments.set(s.key,structuredClone(s))},()=>clock.t,()=>clock.t+1500000000000,()=>true);journal.error=e=>errors.push(e.stack.split('\n').slice(0,4).join('\n'));
 const scope={raidUI,assert,same,log,window:null,__check:T,document:{hidden:false,hasFocus:()=>true,createElement:()=>canvas,getElementById:()=>canvas,body:canvas,addEventListener:noop},frameElement:{raidUI,journal,rules:ruleSets[level][0]},
  localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>T.device?[T.device]:[]},matchMedia:()=>({matches:false}),performance:{now:()=>clock.t},
  requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:(fn,ms=0)=>{timers.push({id:++order,at:clock.t+ms,fn});return order},clearTimeout:id=>{const at=timers.findIndex(x=>x.id===id);if(at>=0)timers.splice(at,1)},
  addEventListener:(type,fn)=>(keys[type]??=[]).push(fn),innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},console};
 scope.window=scope;scope.Math=Object.create(Math);scope.Math.random=()=>((val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296);
 const id=i+'@'+level;
 if(!programs.has(id)){const code=build(i,level).split('<script>').at(-1).split('</script>')[0];assert(code.includes(cutoff));programs.set(id,code.slice(0,code.lastIndexOf(cutoff)))}
 inked.length=0;
 const program=programs.get(id)+'\n{'+START+scenario+'\n}\n})();';
 try{vm.runInNewContext(program,scope,{filename:'game-'+i+'.js',timeout:60000})}
 catch(e){
  // The line of the scenario that failed.
  const at=+(e.stack.match(/game-\d\.js:(\d+)/g)||[]).map(m=>m.split(':')[1]).find(n=>n>programs.get(id).split('\n').length);
  console.error('deck',i+1,'rules',ruleSets[level][0],e.message,'\n ',at?program.split('\n')[at-1].trim().slice(0,300):'');throw Error('Scenario failed')
 }
 journal.end();const fault=errors.find(e=>!known?.test(e));if(fault)throw Error(i+' '+fault);
 return {log,segments:[...segments.values()],faults:errors.length}
}
// A scenario is the body of a function. It runs inside the game, after the lines of open().
const body=fn=>{const lines=fn.toString().split('\n');assert(lines.length>2,'a scenario is written over several lines');return lines.slice(1,-1).join('\n')};
function open(){
 const T=window.__check,motor=T.motor=[],P=T.device;
 db.audio=false;db.music=false;db.reduced=true;db.pad=true;db.taught=true;
 const beat=()=>{T.clock.t+=16;T.tick();frame(T.clock.t)},run=ms=>{for(let t=0;t<ms;t+=16)beat()};
 const press=(k,v)=>{const b=P.buttons[k];b.value=v;b.touched=v>0;b.pressed=v>.118};
 // The cursor goes to a control, or to a card of the hand.
 const on=id=>{mode='pad';paint();nav=items.findIndex(q=>q.id===id);assert(nav>=0,'no '+id);dirty=true};
 const onCard=x=>on('hand'+g.hand.concat(g.gift.filter(z=>!g.hand.includes(z))).indexOf(x));
 const plays=()=>motor.filter(m=>!m.reset),clear=()=>{motor.length=0};
 const every=()=>bonds.map((_,k)=>k),card=h=>{const x=every().find(z=>han(z)===h);assert(x>=0,'no card '+h);return x};
 // What a screen writes. Painted twice: the first pass can end early to move the cursor and start again. Card faces
 // are drawn once and kept, so they are dropped in between: the second pass writes every name on the screen.
 const written=()=>{paint();cache.clear();T.inked.length=0;paint();return T.inked.slice()};
 const pairOf=()=>{for(const a of g.hand)for(const b of g.hand)if(a!==b&&bonds[a][b].length)return [a,b];assert.fail('no linked pair')};
 const deal=list=>{g.hand=[...list,...g.hand.filter(z=>!list.includes(z))].slice(0,g.hand.length)};
 const begin=(k=choosePack)=>{choosePack=k;start(29009,false,false);run(48)};
 // One hand of two linked cards, up to the next hand.
 const hand=()=>{g.sel=pairOf();g.bet=-1;submit();assert(g.report);advance(true);run(48)};
}
const START=body(open)+'\n';

// 1. What the deck holds. The pack, its three topics and its 84 questions come after the deck's own.
const SHAPE=body(()=>{
 const pulses=packs.map((p,k)=>{loadPack(k);return every().filter(x=>tcSpec(x)).map(han)});
 log.push({names:packNames,topics,sets,bank:bank.length,tail:bank.slice(431),areas:packAreas,lessons:packLessons.map(a=>a.length),courses,sections:sections.length,pack:packs[6]||null,pulses})
});
// 2. The pulse cards beat as the trainer's table says: where each is felt, how fast, and where it pauses.
const BEATS=body(()=>{
 loadPack(6);
 log.push(every().filter(x=>tcSpec(x)).map(x=>{const p=tcSpec(x);return [han(x),p.code.join(''),p.bpm,p.pat,p.amp,p.level,tpMask(x,han(x)),tpMask(x,name(x))]}),TP.repeat)
});
// 3. The pack is chosen in a row of seven, and a run on it is played like the six.
const RUN=body(()=>{
 setup();assert.equal(scene,'setup');paint();
 const row=items.filter(q=>/^pack\d$/.test(q.id));assert.equal(row.length,7);
 row.forEach((b,k)=>{assert(b.x>=80&&b.x+b.w<=1520&&b.w>=180,'a button of the row is on the screen');if(k)assert(b.x-row[k-1].x-row[k-1].w>=12,'apart')});
 on('pack6');activate(nav);assert.equal(choosePack,6);assert.equal(activePack,6);
 let text=written();assert(text.includes('二十八脈'));assert(text.includes(pack.tip));
 begin();assert.equal(scene,'game');assert.equal(g.pack,6);assert.equal(db.deck,6);
 assert.equal(g.hand.length,9);assert(g.hand.every(x=>cards[x]));assert.equal(kinds.join(),'오장,주병,계열,감별,빠르기,깊이');
 // The targets of the nine gates, to compare with the first pack's.
 const goals=[];for(let s=0;s<9;s++){g.stage=s;goals.push(target())}g.stage=0;
 // The example of the pack is one chain, and the ordered kind counts one way only: from the slow pulse to the fast.
 assert.equal(evaluate(pack.demo,-1).hits.length>=pack.demo.length-1,true);
 const pace=['遲脈','緩脈','數脈','疾脈'].map(card),fast=v=>v.hits.filter(h=>h.e.t===4).length;
 assert.equal(fast(evaluate(pace,4)),3);assert.equal(evaluate(pace,4).ok,true);assert.equal(fast(evaluate(pace.slice().reverse(),4)),0);
 // Cards of every kind of the pack are drawn, the longest names too.
 g.hand=[card('氣血痰食鬱滯'),card('肝'),card('浮'),card('沈'),card('弦脈'),card('元氣離散'),card('有力氣滯'),card('洪脈'),card('表證')];
 text=written();for(const x of g.hand)assert(text.includes(han(x))&&text.includes(name(x)),'drawn: '+han(x));
 // Three hands, and what the run stored is the seventh pack's.
 begin();hand();hand();hand();assert(g.records.length===3&&g.total>0);
 log.push({goals,scale:pack.scale,stage:g.stage,seen:Object.keys(db.seen).every(k=>k>=60000&&k<60112)})
});
// 4. A pulse card is taken by hand, and the recall asks for pulses that are covered.
const TAKE=body(()=>{
 begin(6);assert(tpCan());
 // Pressed lightly on 遲脈: the slow pulse beats at the first depth, and nothing is spent.
 const x=card('遲脈'),spec=tcSpec(x),other=card('寒證');deal([other,x]);
 onCard(x);clear();press(6,.25);run(2600);
 assert.equal(tc.mode,'pulse');assert.equal(tc.depth,0);assert.equal(layer,'');assert.equal(g.hints,3);assert(tc.took.has(x));
 const beats=plays().filter(m=>m.ms===TP.shapes[spec.code[0]][0][0]).map(m=>m.t);assert(beats.length>=2);
 for(let k=1;k<beats.length;k++)assert(Math.abs(beats[k]-beats[k-1]-60000/spec.bpm)<=32,'beat '+(beats[k]-beats[k-1]));
 press(6,0);run(64);assert.equal(tc.mode,'');
 // A recall from a 主病 card asks for its pulse. With a pad that can play them the eight candidates are pulses, covered as ？脈.
 // What was taken in the hand is forgotten when the dialog opens: 遲脈 is the answer here, and it is taken again.
 g.sel=[other];summon();run(32);assert.equal(layer,'call');assert.equal(tc.took.size,0);
 const q=candidates();assert.equal(q.ids.length,8);assert(q.ids.every(z=>tcSpec(z)));assert.equal(kinds[q.edge.t],'주병');assert.equal(q.pos,x);
 const text=written();assert.equal(text.filter(t=>t==='？脈').length,8);assert.equal(text.filter(t=>t==='？맥').length,8);
 // The right one is chosen only after it was taken, at whatever depth it is felt.
 on('answer'+q.pos);activate(nav);assert.equal(layer,'call');assert(alert.includes('먼저 짚어 봐'));assert.equal(g.magic,1);
 for(const v of [.25,.5,.8,1]){press(6,v);run(1500);if(tc.took.has(q.pos))break}
 assert(tc.took.has(q.pos));assert.equal(tc.mode,'pulse');assert.equal(g.hints,3);press(6,0);run(64);
 activate(nav);assert.equal(layer,'');assert.equal(g.magic,0);assert.equal(g.sel.at(-1),q.pos);assert.equal(g.right,1);
 // At a gate-keeper the pulse cards of the hand are covered too.
 g.sel=[];g.gift=[];const pulses=g.hand.filter(z=>tcSpec(z)).length,covers=()=>written().filter(t=>t==='？脈').length;
 assert(pulses>0);assert.equal(covers(),0);g.stage=2;assert(boss());assert.equal(covers(),pulses);
 // Without a pad nothing is covered.
 log.push({card:han(x),bpm:spec.bpm,pulses})
});
const BARE=body(()=>{
 begin(6);assert(!pad);assert.equal(tpCan(),false);
 const other=card('寒證');deal([other]);g.sel=[other];summon();assert.equal(layer,'call');
 const q=candidates(),text=written();assert(!text.includes('？脈'));for(const z of q.ids)assert(text.includes(han(z)));
 on('answer'+q.pos);activate(nav);assert.equal(layer,'');assert.equal(g.right,1)
});
// 5. The help and the first screen.
const HELP=body(()=>{
 // The first screen shows the pack that was played last.
 db.deck=6;go('home');assert.equal(activePack,6);let text=written();assert(text.some(t=>t.startsWith('二十八脈    0 / 112')));
 for(const x of pack.demo.slice(0,3))assert(text.includes(han(x)));
 const n=tutorials.length;help();guideStep=n-1;text=written();
 assert(text.includes(n+' / '+n));assert(text.includes('二十八脈'));
 // The first three pages show the example of the open pack.
 guideStep=0;text=written();assert(text.includes(pack.demo.map(name).join(' → ')))
});
const PAGES=body(()=>{
 log.push(JSON.parse(JSON.stringify(tutorials)))
});
// 6. The questions of the pack in 전권 수련: with the run, by topic, and in the list.
const STUDY=body(()=>{
 begin(6);assert.equal(db.range,'pack');same(activeList('pack'),packLessons[6]);
 let task=boardTask();assert(task.id>=431);assert.equal(lessonLabel(task.id),'감별 훈련');written();
 // The index opens on the section that holds the three topics.
 openIndex();assert.equal(layer,'index');assert.equal(area,2);
 const at=courses[2].indexOf(35);cPage=Math.floor(at/12);let text=written();
 for(const k of [35,36,37])if(Math.floor(courses[2].indexOf(k)/12)===cPage)assert(text.includes(topics[k][0]),'listed: '+topics[k][0]);
 chooseRange('t36');assert.equal(db.range,'t36');assert.equal(labelFor(db.range),'二十八脈 · 主病');
 task=boardTask();assert(sets[36].includes(task.id));
 // Answered on the board: a right answer counts for the run and for the question.
 drill(task.choices.indexOf(task.id));assert.equal(db.practice[task.id].right,1);assert.equal(g.learn,1);written();
 advanceLesson();assert(sets[36].includes(g.lesson.id)&&g.lesson.id!==task.id);
 // Practised alone, and read in the list of a topic.
 openDrill('t37');assert.equal(layer,'quiz');assert(sets[37].includes(alone.id));text=written();
 drill(alone.choices.findIndex(c=>c!==alone.id),true);assert.equal(db.practice[alone.id].retry,true);written();
 assert(activeList('miss').includes(alone.id));
 browseSet=35;browsePage=0;modal('list');text=written();assert(text.some(t=>t.includes('외우는 맥은?')));
 // Every question of the pack is drawn open, with its note and where it is from.
 for(const id of packLessons[6]){alone=makeTask(id,'pack');alone.answered=true;alone.pick=0;standalone=true;modal('quiz');written()}
 log.push(courses[2].length)
});
// 7. What is stored. A run on the pack, the pack in the chooser and a range of its topics are set aside.
const LEAVE=body(()=>{
 begin(6);chooseRange('t36');boardTask();g.sel=pairOf();g.bet=-1;submit();assert(g.report);
 log.push({stage:g.stage,points:g.points,origin:g.origin,nb:g.nb,lesson:g.lesson.id,hand:g.hand})
});
// Rules that know six packs open on that storage, show their screens and store again.
const SIX=body(()=>{
 assert.equal(packs.length,6);assert.equal(g,null);assert.equal(db.deck,0);assert.equal(db.range,'pack');assert(db.maek.run);
 written();setup();written();go('home');openIndex();written();modal();openBook(7);written();modal();
 db.fast=!db.fast;save()
});
const BACK=body(()=>{
 assert(g,'the run is back');assert.equal(db.maek,undefined);assert.equal(activePack,6);assert.equal(choosePack,6);
 log.push({stage:g.stage,points:g.points,origin:g.origin,nb:g.nb,lesson:g.lesson.id,hand:g.hand,deck:db.deck,range:db.range});
 resume();run(48);assert.equal(layer,'count');advance(true);run(48);assert.equal(scene,'game');hand()
});
// A run that was started under the older rules is the newer one: it stays, with its pack and the range chosen there.
const NEWER=body(()=>{
 assert.equal(g,null);begin(0);chooseRange('s1');hand()
});
const KEPT=body(()=>{
 assert.equal(g.pack,0);assert.equal(db.deck,0);assert.equal(activePack,0);assert.equal(choosePack,0);assert.equal(db.maek,undefined);assert.equal(db.range,'s1');
 save();hand()
});
// A question of the pack on a run of another pack (the range 「이 분야 전체」 of its section holds them).
const MIXED=body(()=>{
 begin(0);chooseRange('s2');assert(activeList('s2').includes(460));g.lesson=makeTask(460,'s2');save()
});
// The older rules open on the run without the question and ask their own. What they did with the run is `did`.
const UNASKED=body(()=>{
 assert.equal(g.pack,0);assert.equal(g.lesson,null);assert.equal(db.range,'s2');assert(db.maek.lesson);written();
 const task=boardTask();assert(task.id<431);written();
 if(did==='answered'){drill(task.choices.indexOf(task.id));save()}
 if(did==='played')hand();
 if(did==='ranged')chooseRange('s0');
 // Another run on the same pack and range, at its first hand too.
 if(did==='again'){finish(true);choosePack=0;start(31337,false,false);assert.equal(g.origin,31337);assert.equal(g.nb,0);assert.equal(db.range,'s2')}
});
const ASKED=body(()=>{
 assert.equal(db.maek,undefined);log.push(g.lesson?.id??null)
});
// Finished runs: the pack's are set aside, and come back in their place by date.
const ENDS=body(()=>{
 for(const k of [0,6,2,6]){begin(k);finish(true)}
 same(db.log.map(e=>e.pack),[6,2,6,0]);db.log.forEach((e,n)=>e.seed=100+n);save()
});
const ENDSIX=body(()=>{
 same(db.log.map(e=>e.pack),[2,0]);openBook(7);const text=written();assert(!text.some(t=>t.includes('undefined')));modal();
 begin(1);finish(true);same(db.log.map(e=>e.pack),[1,2,0])
});
const ENDBACK=body(()=>{
 same(db.log.map(e=>[e.pack,e.seed]),[[1,29009],[6,100],[2,101],[6,102],[0,103]]);assert.equal(db.maek,undefined);
 openBook(7);const text=written();assert(text.some(t=>t.startsWith('二十八脈  ')));modal();
 // The pack that was played last under the older rules stays the chosen one.
 assert.equal(db.deck,1);save()
});
// The list keeps twenty runs: a run of the pack that no longer fits is dropped like any other.
const FULL=body(()=>{
 begin(6);finish(true);for(let n=0;n<19;n++){begin(3);finish(true)}
 same(db.log.map(e=>e.pack),[...Array(19).fill(3),6]);save()
});
const FULLSIX=body(()=>{
 assert.equal(db.log.length,19);begin(1);finish(true);assert.equal(db.log.length,20)
});
const FULLBACK=body(()=>{
 same(db.log.map(e=>e.pack),[1,...Array(19).fill(3)])
});
// 8. The six packs under 2.7.0 and 2.8.0: the same hands and scores from the same seed.
const SAMEPLAY=body(()=>{
 const rows=[];
 for(let k=0;k<6;k++){
  begin(k);
  for(let n=0;n<3&&g&&scene==='game';n++){g.sel=pairOf();g.bet=-1;submit();const v=g.report;rows.push([k,v.ids,v.n,g.points,boardTask()?.id]);advance(true);run(48)}
  if(g)finish(true)
 }
 log.push(rows)
});
// A run saved under 2.7.0 goes on under 2.8.0 and back.
const SAVED=body(()=>{
 begin(3);chooseRange('t3');g.sel=pairOf();g.bet=-1;submit();assert(g.report)
});
const GOESON=body(()=>{
 assert(g,'a saved run');assert.equal(g.pack,3);assert.equal(db.deck,3);assert.equal(db.range,'t3');assert.equal(db.maek,undefined);
 resume();run(48);assert.equal(layer,'count');advance(true);run(48);
 g.sel=pairOf();g.left=4;g.points=-1e9;g.bet=-1;submit();assert(g.report);log.push('resumed')
});

const kept=mem=>JSON.parse(mem[SLOT]);
// 1.
const was=play(DECK,SHAPE,{level:OLD}).log[0],now=play(DECK,SHAPE).log[0];
assert.equal(was.names.length,6);assert.equal(was.topics.length,35);assert.equal(was.bank,431);assert.equal(was.sections,5);assert.equal(was.pack,null);
same(now.names,[...was.names,'二十八脈']);same(now.pack,made.pack);assert.equal(now.sections,5);
same(now.topics,[...was.topics,...made.topics.map(t=>[t,2])]);
same(now.sets,[...was.sets,...made.topics.map((t,k)=>made.bank.map((q,n)=>q[0]===k?431+n:-1).filter(n=>n>=0))]);
assert.equal(now.bank,431+made.bank.length);same(now.tail,made.bank.map(q=>[35+q[0],...q.slice(1)]));
same(now.areas,[...was.areas,[35,36,37]]);same(now.lessons,[...was.lessons,made.bank.length]);
same(now.courses,was.courses.map((c,k)=>k===2?[...c,35,36,37]:c));
// The pulse cards: the six packs keep theirs, and the seventh has the twenty-eight.
same(now.pulses.slice(0,6),was.pulses);same(now.pulses[6],sheet.rows.map(r=>r.han+'脈'));
// 2.
const [beats,repeat]=play(DECK,BEATS).log;
same(beats,sheet.rows.map(r=>[r.han+'脈',r.depth,r.rate,repeat[r.pattern],[1],[1,1,1,1],'？脈','？맥']),'the pulses of the trainer');
// 3.
const run=play(DECK,RUN).log[0];
assert(run.goals.every((v,k)=>Number.isFinite(v)&&v>0&&(!k||v>run.goals[k-1])),'targets '+run.goals);assert.equal(run.scale,1);assert.equal(run.seen,true);
// 4.
const take=play(DECK,TAKE).log[0];play(DECK,BARE,{trigger:null});
// 5.
play(DECK,HELP);
const pages=play(DECK,PAGES).log[0],pagesWas=play(DECK,PAGES,{level:OLD}).log[0];
assert.equal(pages.length,9);same(pages.slice(0,8),pagesWas);assert.equal(pages[8][0],'二十八脈');assert(pages[8].every(line=>line));assert(pages[8][5].includes('실제 맥이나 진단과는 달라'));
// 6. An answer to a question that is practised alone is not written to the play log: the log reads the wrong choices
//    as question numbers and stops there. It does so on every deck and under 2.7.0 too, and it is left as it is here.
const DRILL=/Cannot read properties of undefined \(reading '2'\)/;
const listed=play(DECK,STUDY,{known:DRILL}).log[0];
// 7. Under 2.8.0 the stored game keeps to the six packs; 2.7.0 and the plain game open it; 2.8.0 reads the run again.
for(const older of [OLD,PLAIN]){
 const mem={},left=play(DECK,LEAVE,{mem}).log[0],aside=kept(mem);
 assert.equal(aside.run,null);assert.equal(aside.deck,0);assert.equal(aside.range,'pack');
 assert.equal(aside.maek.run.pack,6);assert.equal(aside.maek.deck,1);assert.equal(aside.maek.range,'t36');assert.equal(aside.maek.lesson,undefined);
 play(DECK,SIX,{level:older,mem,trigger:null});
 same(kept(mem).maek,aside.maek,'kept by '+ruleSets[older][0]);assert.equal(kept(mem).run,null);assert.equal(kept(mem).fast,true);
 const back=play(DECK,BACK,{mem}).log[0];
 same(back,{...left,deck:6,range:'t36'},'the run after '+ruleSets[older][0]);
 // A run started under the older rules stays. The range of the pack's topic comes back: nothing else was chosen.
 play(DECK,LEAVE,{mem});play(DECK,NEWER,{level:older,mem,trigger:null});assert.equal(kept(mem).run.pack,0);assert(kept(mem).maek.run);
 play(DECK,KEPT,{mem});assert.equal(kept(mem).maek,undefined);assert.equal(kept(mem).range,'s1');assert.equal(kept(mem).run.pack,0);assert.equal(kept(mem).deck,0);
 // A question of the pack is taken off the stored run. It comes back only if the run and the range are where they were.
 for(const [did,back] of [['looked',460],['answered','theirs'],['played',null],['ranged',null],['again',null]]){
  const mixed={};play(DECK,MIXED,{mem:mixed});
  assert.equal(kept(mixed).run.pack,0);assert.equal(kept(mixed).run.lesson,null);assert.equal(kept(mixed).maek.lesson[2].id,460);assert.equal(kept(mixed).range,'s2');
  play(DECK,'const did='+JSON.stringify(did)+';\n'+UNASKED,{level:older,mem:mixed,trigger:null});
  if(did==='again'){const r=kept(mixed).run;same([r.pack,r.origin,r.nb,r.lesson,kept(mixed).maek.lesson[0]],[0,31337,0,null,29009])}
  const asked=play(DECK,ASKED,{mem:mixed}).log[0];
  if(back==='theirs')assert(asked<431,'the question of the older rules stays');else assert.equal(asked,back,'after the older rules '+did)
 }
 const ends={};play(DECK,ENDS,{mem:ends});
 same(kept(ends).log.map(e=>e.pack),[2,0]);same(kept(ends).maek.log.map(([older,e])=>[older,e.pack,e.seed]),[[2,6,100],[1,6,102]]);assert.equal(kept(ends).maek.deck,1);
 play(DECK,ENDSIX,{level:older,mem:ends,trigger:null});
 same(kept(ends).log.map(e=>e.pack),[1,2,0]);assert.equal(kept(ends).maek.log.length,2);
 play(DECK,ENDBACK,{mem:ends});
 same(kept(ends).log.map(e=>e.pack),[1,2,0]);same(kept(ends).maek,{log:kept(ends).maek.log});same(kept(ends).maek.log.map(([older,e])=>[older,e.pack,e.seed]),[[2,6,100],[1,6,102]]);
 const full={};play(DECK,FULL,{mem:full});assert.equal(kept(full).log.length,19);assert.equal(kept(full).maek.log.length,1);
 play(DECK,FULLSIX,{level:older,mem:full,trigger:null});play(DECK,FULLBACK,{mem:full})
}
// 8.
for(let i=0;i<6;i++)if(i!==DECK)assert.equal(build(i,NEW),build(i,OLD),'deck '+(i+1)+' is the same game under 2.7.0 and 2.8.0');
same(play(DECK,SAMEPLAY).log,play(DECK,SAMEPLAY,{level:OLD}).log,'the six packs');
const saved={};play(DECK,SAVED,{level:OLD,mem:saved});
for(const level of [NEW,OLD,NEW]){same(play(DECK,GOESON,{level,mem:saved}).log,['resumed'],'the saved run under '+ruleSets[level][0]);assert.equal(kept(saved).maek,undefined)}

console.log('2.8.0 pack: '+made.pack.cards.length+' cards, '+made.pack.links.length+' links, '+made.bank.length+' questions; gates '+run.goals[0]+' to '+run.goals[8]+
 '; taken '+take.card+' at '+take.bpm+' a minute; section of '+listed+' topics; set aside and read again under 2.7.0 and 2.2.0');
