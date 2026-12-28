// Run with: node cards/check-play.cjs
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid,makeJournal,wireStats,summarizePlay,journalRating}=vm.runInNewContext(logic+'\n'+html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('))+'\n;({wireChild,makeRaid,makeJournal,wireStats,summarizePlay,journalRating})',{crypto:require('node:crypto').webcrypto});
let noop=()=>{},elem={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),getContext:()=>elem,addEventListener:noop,appendChild:noop,querySelector:()=>elem,querySelectorAll:()=>[],setAttribute:noop,style:{}};
let raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
assert.equal(raw.length,8);
// Compare the study outcomes for the same deal policy with and without the journal.
const balanceMeridian=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n;balanceMeridian');
raw[0]=balanceMeridian(raw[0]);
// script: played instead of the usual run. look: gets the stored segments, their summary and what the script pushed to log.
function play(i,upgrade,role=1,script='',look=null){
 let mem={},log=[],val=42,raid=makeRaid(i),attack=0;
 let raidUI={key:noop,showHit:noop,paused:()=>false,blocked:()=>false,finish:noop,draft:()=>false,cast:(r,...p)=>raid.cast(r.raid,...p),enter:r=>{if(!r.raid&&upgrade&&role>=0&&!r.daily&&!r.free)r.raid=raid.create(role);if(r.raid)raid.enter(r.raid,r.stage)},resolve:(r,e)=>{if(r.raid){let v=raid.resolve(r.raid,e);if(v){assert(Number.isFinite(v.damage));attack++;}}}};
 let segments=new Map(),errors=[],clock=0;const journal=makeJournal(i,{put:s=>segments.set(s.key,structuredClone(s))},()=>clock+=100,()=>clock+1500000000000,()=>true);journal.error=e=>errors.push(e.stack.split('\n').slice(0,4).join('\n'));
 const scope={raidUI,assert,log,window:null,document:{hasFocus:()=>true,createElement:()=>elem,getElementById:()=>elem,body:elem,addEventListener:noop},frameElement:{raidUI,journal},localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),performance:{now:()=>20},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,addEventListener:noop,innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},out:{},console};
 scope.window=scope;scope.Math=Object.create(Math);scope.Math.random=()=>((val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296);
 const source=upgrade?wireStats(wireChild(raw[i],i),i):raw[i];const code=source.split('<script>').at(-1).split('</script>')[0];new vm.Script(code);
 let cutoff=i<6?'resize();paint();requestAnimationFrame(frame)':i===6?"window.addEventListener('resize',paint);paint();render();requestAnimationFrame(poll)":"background();fit();paint();requestAnimationFrame(tick)";
 assert(code.includes(cutoff));
 let run=script||(i<6?BASE:i===6?SKY:SAAM);
 if(i===2&&!script)run+='\nrelay.enter();relay.input("Digit1");relay.input("KeyF");relay.input("Space");relay.input("Space");relay.input("KeyQ");relay.input("Space");';
 if(i===4&&!script)run+='\ncrossing.enter();crossing.input("KeyF");crossing.input("Space");crossing.input("Space");crossing.input("KeyQ");crossing.input("Space");';
 let program=code.slice(0,code.lastIndexOf(cutoff))+run+'\n})();';
 try{vm.runInNewContext(program,scope,{filename:'game-'+i+'.js',timeout:12000})}catch(e){console.error(i,e.message,e.stack.split('\n').filter(l=>l.includes(' at ')).slice(0,4));throw Error('Simulation failed')}
 if(upgrade){
  journal.end();if(errors.length)throw Error(i+' '+errors[0]);
  const sum=summarizePlay([...segments.values()]);
  if(look)look([...segments.values()],sum,log);
  if(!script&&(i===2||i===4))assert(sum.runs.some(r=>r.extra&&r.gates.some(g=>g.hands.length)),'special views');
  assert(script||sum.hands.length>5);assert(sum.edges.length>0);
  for(let h of sum.hands){
   assert(h.used.every(k=>h.possible.includes(k)),'impossible hit at '+i);
   assert.equal(h.possible.length,h.unused.length+h.used.length);
  }
  for(let edge of sum.edges)assert.equal(edge.used+edge.skipped,edge.chances);
  if(role===0)console.log(i,'gates',sum.gates.length,'hands',sum.hands.length,'links',sum.edges.length,'hints',sum.gates.reduce((v,g)=>v+g.hints,0));
 }
 if(upgrade&&role>=0)assert(attack>5,'attack hook');
 return JSON.stringify({mem:Object.entries(mem).map(([k,v])=>[k,JSON.parse(v)]),log},(k,v)=>k.startsWith('raid')||k==='_playLog'?undefined:v)
}
const BASE=[
"db.audio=false;db.pad=false;db.music=false;db.reduced=true;start(29009,false,false);",
"for(let z=0;z<9;z++){if(z){g.stage=z;newGate()}log.push([g.hand.slice(),g.left,g.magic,g.hints]);assert.equal(g.hints,3);",
"let id=g.hand.find(id=>out[id].length);g.sel=[id];summon();let e=prompts()[choose],correct=other(e,id);",
"if(z===1){callHint()}answer(z===2?all.find(x=>x!==id&&x!==correct):correct);",
"if(g.sel.length<2)g.sel=g.hand.slice(0,2);g.bet=z%4===0?(e.t+1)%6:e.t;submit();log.push(g.report);advance(true);",
"if(!g)break;if(g.shop){if(g.shop.stock.length&&g.items.length<4)buy(0)}else if(g.left>0){g.sel=g.hand.slice(0,3);g.bet=0;submit();log.push(g.report);advance(true)}}",
"daily=true;start(89231,false,false);assert(!g.raid);log.push(g.hand.slice())"
].join('\n');
const SKY=[
"render=()=>{};burst=()=>{};rumble=()=>{};beep=()=>{};db.sound=false;initial(-1);",
"for(let z=0;z<9;z++){if(z){g.stage=z;beginStage()}let n=0;while(g.scene==='play'&&n++<5){",
"let x=active();log.push([x.id,g.hand,g.hints,g.swaps]);if(z===1&&n===1)helpOne();",
"g.sel=[];for(let v of x.ans){let k=g.hand.findIndex((q,i)=>!g.sel.includes(i)&&q.v===v);assert(k>=0);g.sel.push(k)}",
"if(z===2&&n===1)g.sel.reverse();if(n===1)g.bet=true;submit();log.push(g.result);advance()}}"
].join('\n');
const SAAM=[
"paint=()=>{};burst=()=>{};fx=()=>{};create();",
"for(let q=0;q<85;q++){let v=current();log.push([s.stage,s.kind,s.cur,s.hand,s.hints]);",
"if(s.status==='win')break;if(s.status==='reward'){take(0);continue}if(s.status==='fail'){retry();continue}",
"if(q===1)hint();if(!s.kind)s.select=[s.hand.filter(x=>link(s.cur,x).length).sort((a,b)=>chainScore(b).gain-chainScore(a).gain)[0]];",
"else if(s.kind===3)s.select=equiv(s.cur);else {s.a=v.a.slice();s.b=v.b.slice()}submit();assert.equal(s.status,'hit');nextHand()}assert.equal(s.status,'win');create(true,1);assert(!s.raid)"
].join('\n');
// Questions, on the board of a run and alone from the index: one with choices of its own and, where the deck has any, one
// that takes its choices from the other questions. Right, wrong, and both again after a hint, which the board alone has.
// The page of a question alone is left by its button or closed as it is. The run is played on: a hand clears the gate.
const QUIZ=[
"db.audio=false;db.pad=false;db.music=false;db.reduced=true;db.taught=true;start(29009,false,false);",
"for(const id of [bank.findIndex(r=>r[7]),bank.findIndex(r=>!r[7])].filter(n=>n>=0))for(const place of ['board','alone'])for(const how of ['right','wrong','hint','wrong hint']){",
"if(place==='alone'){if(how.includes('hint'))continue;openDrill('pack',id)}else{standalone=false;g.pageDone=0;g.hints=3;g.lesson=makeTask(id,'pack');if(how.includes('hint'))topicHint()}",
"const a=place==='alone'?alone:g.lesson,c=how.includes('wrong')?a.choices.findIndex((n,j)=>n!==id&&j!==a.cut):a.choices.indexOf(id);if(c<0)continue;",
"log.push([place,how,id,how.includes('wrong')?choiceText(a,a.choices[c]):bank[id][2],a.choices.length]);drill(c,place==='alone');assert(a.answered&&a.ok===!how.includes('wrong'));",
"if(place==='alone'){if(how==='right'){const prior=returnStudy;standalone=false;modal(prior)}modal()}}",
"g.sel=g.hand.flatMap(a=>g.hand.filter(b=>b!==a&&bonds[a][b].length).map(b=>[a,b]))[0];g.points=target();submit();advance(true)"
].join('\n');
for(let i=0;i<8;i++){
 const base=play(i,false);
 for(let role of [-1,0,1,2,3,4,5])assert(base===play(i,true,role),'baseline mismatch '+i+' role '+role);
 console.log(i+1,'unchanged hands, scoring, hints, study logs and save format after stripping raid state')
}
for(let i=0;i<8;i++){
 let r=makeRaid(i),a=r.create(0),hit={gain:25,goal:100,stock:2,mark:true,clean:true,direct:true,spell:true,short:true,keys:['a']};
 r.enter(a,0);r.resolve(a,{...hit,clean:false});assert.equal(a.meters[2],0);
 for(let z=1;z<8;z++){
  r.enter(a,z);r.resolve(a,{...hit,gain:0,failed:true,clean:false});r.resolve(a,{...hit,path:z>4,short:z<=4})
 }
 assert.equal(r.fusions(a).length,4);r.enter(a,8);a.armed=true;a.charge=3;
 let win=r.resolve(a,{...hit,path:true,short:false,gain:100,end:true});assert(win.kill&&win.strike&&win.damage>220);assert.equal(a.guard,false);
 assert.equal(r.resolve(a,hit),null);
}
console.log('All 8 raids: evolution, fusion, guard, charge, no-assisted-progression, duplicate settlement OK');
for(let i=0;i<8;i++){
 const r=makeRaid(i);
 const hit={gain:25,goal:100,clean:true,direct:true,mark:true,spell:true,short:true,keys:[4,4],stock:0};
 const a=r.create(2);
 r.enter(a,0);r.cast(a,4,true,true);assert.equal(a.casts.length,0);
 r.cast(a,4,true,false);r.cast(a,4,true,false);assert.equal(a.casts.length,1);
 r.resolve(a,hit);assert.equal(a.unique.length,1);assert.equal(a.casts.length,0);
 r.cast(a,5,false,false);r.resolve(a,{...hit,keys:[5]});assert.equal(a.unique.length,1);assert.equal(a.charge,1);
 const b=r.create(5);r.enter(b,0);b.armed=true;
 const saved=JSON.parse(JSON.stringify(b));r.enter(saved,0);
 assert(saved.armed);assert.equal(r.resolve(saved,{gain:725,goal:1550,clean:true}).damage,89);
 assert.equal(saved.charge,0);assert(!saved.armed);
 for(let n=0;n<9;n++){
  const c=r.create(4);r.enter(c,n);assert(c.max>0);assert.equal(c.boss,(n%3===2));
  let v=r.resolve(c,{...hit,gain:1,end:true});assert(!v.kill);assert(c.ended&&c.resolved);
  assert.equal(r.resolve(c,hit),null);assert.equal(c.history.length,1);
 }
}
// Every answer to a question is logged with the words that were picked, and what the game stores is the same as without a log.
for(let i=0;i<6;i++){
 let count=0;
 const look=(segments,sum,log)=>{
  const events=segments.flatMap(s=>s.events.filter(e=>e.kind===(s.extra?'hand':'quiz')).map(e=>[s,e]));
  assert.equal(events.length,log.length,'questions logged at '+i);count=log.length;
  log.forEach(([place,how,id,text,choices],n)=>{
   const [s,e]=events[n],wrong=how.includes('wrong'),hint=how.includes('hint'),at=place+' '+how+' at '+i,key=s.slot.replace(/-quiz$/,'')+'/study/'+id;
   assert.equal(!!s.extra,place==='alone',at);assert.equal(e.wrong,wrong,at);assert.equal(e.hint,hint,at);
   assert.equal(JSON.stringify([e.direct,e.help,e.errors]),JSON.stringify([!wrong&&!hint?[key]:[],!wrong&&hint?[key]:[],wrong?[key]:[]]),at);
   assert.equal(place==='alone'?e.chosen.join():e.answer,text,at);assert(text&&(wrong?text!==e.expected:true),at);
   if(place==='alone'){assert.equal(e.cards.length,choices,at);assert.equal(new Set(e.cards).size,choices,at);assert(e.cards.every(t=>t)&&e.cards.includes(text),at)}
  });
  const run=sum.gates.filter(q=>!q.extra);
  assert.equal(JSON.stringify(run.map(q=>[q.hands.length,q.outcome])),'[[1,"clear"]]','the run goes on in its own record at '+i);
  for(const id of new Set(log.map(q=>q[2]))){
   const edge=sum.edges.find(v=>v.k.endsWith('/study/'+id)),of=f=>log.filter(q=>q[2]===id&&f(q[1])).length;
   assert.equal(edge.miss,of(h=>h.includes('wrong')));assert.equal(edge.direct,of(h=>h==='right'));assert.equal(edge.help,of(h=>h==='hint'))
  }
 };
 const base=play(i,false,-1,QUIZ);assert(base===play(i,true,-1,QUIZ,look),'questions change the game at '+i);
 console.log(i+1,'questions logged, right and wrong:',count)
}
console.log('Unique relations, assisted summons, failed recall, saved charge and all nine gate boundaries OK');

{
 let t=0,enabled=true,mode='play',mem=new Map(),store={put:v=>mem.set(v.key,structuredClone(v))},run={};
 const now=()=>t,watch=()=>mode,meta={slot:'clock',n:1,goal:200,level:'순행',rank:1,mode:'시계',role:-1};
 let j=makeJournal(0,store,now,now,()=>enabled);
 const advance=n=>{t+=n;j.pulse()};
 j.open(run,meta,watch,'new');advance(5400);
 mode='';j.pulse();advance(60000);mode='play';j.pulse();advance(1200);
 enabled=false;j.suspend();advance(120000);enabled=true;j.input();
 advance(3300);j.log('hand',{dict:{x:'a',y:'b'},possible:['x','x','y'],used:['x'],gain:100,wrong:true,errors:['y']},run);
 j.end();t+=250000;run=structuredClone(run);
 j=makeJournal(0,store,now,now,()=>enabled);j.open(run,meta,watch,'resume');
 advance(2100);j.log('hand',{possible:['x','y'],used:['y'],gain:200,direct:['y']},run,'clear');
 mode='shop';j.pulse();advance(5100);
 for(let n=2;n<=9;n++){
   mode='play';j.open(run,{...meta,n,last:n===9},watch);advance(1000);
   j.log('hand',{possible:[],used:[],gain:210},run,'clear');
 }
 j.end();let a=summarizePlay([...mem.values()]);
 assert.equal(a.runs.length,1);assert.equal(a.gates.length,9);
 assert.equal(a.gates[0].play,12000);assert.equal(a.gates[0].resumes,1);assert.equal(a.gates[0].shop,5100);
 assert.equal(a.runs[0].elapsed,25100);assert.equal(a.runs[0].toWinPlay,20000);
 assert.equal(a.edges.find(x=>x.k==='y').recover,1);
 assert.equal(a.edges[0].chances,2);assert.equal(a.edges[0].skipped,1);
 assert.equal(a.hands[1].think,2100);
 j.open({},meta,watch,'new');advance(125000);j.end();
 let r=summarizePlay([...mem.values()]).runs[0];assert.equal(r.play,90000);assert.equal(r.idle,35000);
 j.open({}, {...meta,n:9,last:true},watch,'resume');advance(4500);j.log('hand',{possible:[],used:[],gain:200},null,'clear');j.end();
 assert.equal(summarizePlay([...mem.values()]).runs[0].elapsed,null);
 console.log('Gate clocks, 9th clear, pause, background, idle, partial legacy runs, resume and recovery OK');
}

// Check each boundary, unsorted segments, earlier anchors outside the period, and isolation by game.
{
 const measure=vm.runInNewContext(html.slice(html.indexOf('function recallHistory('),html.indexOf('function summarizePlay('))+';recallHistory');
 const d=86400000,at=1700000000000;
 const probe=(gap,keys,extra={})=>({at:at+gap,kind:'hand',direct:keys,...extra});
 const row=(events,i=0,rest={})=>({events,i,dict:{a:'폐경'},...rest});
 const base=row([probe(0,['a','b','c','d','e','f','h','i','j','k','m','n','p','q'])]);
 const tests=row([
  probe(d-1,['a']),probe(d,['b','b']),probe(7*d-1,['c']),probe(7*d,[],{errors:['d','d']}),
  probe(30*d-1,['e']),probe(30*d,['f']),probe(30*d+100,['f']),
  probe(2*d,['h'],{hint:true}),probe(2*d+1,['h']),probe(3*d,[],{errors:['i'],hint:true}),
  probe(d,[],{rivalLinks:['j']}),probe(d+1,['j']),probe(4*d,[],{exposed:['k']}),probe(4*d+300,['k']),
  probe(4*d,[],{help:['m']}),probe(4*d+1,['m']),probe(9*d,['n'],{reveal:true})
 ]);
 const got=measure([tests,base,row([probe(d,['p'])],1),row([probe(d,['q'])],0,{rules:'2.4.0'})],at+d);
 assert.equal(got.map(v=>v.k).sort().join(),'b,c,d,e,f');
 const band=k=>got.find(v=>v.k===k).bands.findIndex(v=>v.tried);
 assert.deepEqual(['b','c','d','e','f'].map(band),[0,0,1,1,2]);
 assert.equal(got.find(v=>v.k==='d').kept,0);
 assert.equal(got.find(v=>v.k==='b').delayed,1);assert.equal(got.find(v=>v.k==='f').kept,1);
 const filtered=measure([base,row([probe(31*d,['a'])],0,{mode:'test'})],at+30*d,s=>s.mode==='test');
 assert.equal(filtered[0].bands[2].correct,1);
 console.log('Recall windows OK · 24h / 7d / 30d, no duplicates, no assisted or legacy rival answers, earlier anchors')
}

// Exercise rendering functions with synthetic records and in-memory export targets.
(async()=>{
 const all=html.slice(html.indexOf('function journalStore('),html.indexOf('const playStore=journalStore('));
 const output=[],read={},fake=(id)=>({id,options:[],value:'',classList:{toggle:noop},appendChild:noop,querySelectorAll:()=>[],addEventListener:noop,scrollBy:noop,click:noop,remove:noop,focus:noop,showModal(){this.open=true},close(){this.open=false}}),get=id=>read[id]??=fake(id);
 const b={get,active:null,books:['성맥패','풍뢰패','백초패','영천패','설한패','방제패','천기패','사암패'].map(title=>({title})),document:{createElement:()=>fake('a')},URL:{createObjectURL:b=>(output.push(b),'dummy'),revokeObjectURL:noop},setTimeout:noop,Blob,crypto:require('node:crypto').webcrypto};
 const scope=vm.runInNewContext(all.replace('return {key,padKey,open,report()', 'return {file,change,inspect,open,report()')+'\n;({playDesk,makeJournal,summarizePlay})',b);
 let stamps=new Map(),store={put:v=>stamps.set(v.key,structuredClone(v)),all:async()=>[...stamps.values()],status:()=>'ready',warn:()=>false};
 let t=0;
 for(let n=0;n<2;n++){
  let obj={},track=scope.makeJournal(0,store,()=>t,()=>1700000000000+t,()=>true);
  const active=()=> 'play';track.open(obj,{slot:'x',n:9,last:true,level:'순행',mode:'기본패',role:3,goal:500},active,'new');t+=1200;
  track.log('hand',{dict:{a:'상세 <test> [1]',b:'미사용'},possible:['a','b'],used:['a'],cards:['폐경','대장경'],chosen:['폐경','대장경'],gain:600,direct:['a']},obj,'clear');track.end();t+=86401000
 }
 let rows=await store.all(),sum=scope.summarizePlay(rows);
 assert.equal(sum.edges[0].delayed,1);assert.equal(sum.edges[0].kept,1);
 const desk=scope.playDesk(store);get('logGame').value='*';get('logPeriod').value='0';await desk.open();
 for(let j=0;j<6;j++){desk.change(j);assert(!get('logContent').innerHTML.includes('NaN'));assert(get('logContent').innerHTML.length>70)}
 assert(get('logContent').innerHTML.includes('무힌트 회상률'));assert(get('logContent').innerHTML.includes('100%'));
 desk.inspect(0,get('row'));assert(get('row').innerHTML.includes('가능했지만 남긴 연결 1'));assert(get('row').innerHTML.includes('&lt;test&gt;'));
 for(let type of ['json','runs','gates','links','recall'])desk.file(type);
 assert.equal(output.length,5);assert.equal(JSON.parse(await output[0].text()).segments.length,2);
 for(let f of output.slice(1,4))assert((await f.text()).split('\n').length>=3);
 const csv=await output[4].text();assert.equal(csv.split('\n').length,2);assert(csv.includes('30일 이상 회상률'));assert(csv.includes('"1","1","100%"'));
 get('logGame').value='1';desk.change(5);
 assert(get('logContent').innerHTML.includes('아직 재시험 기록이 없어'));assert(!get('logContent').innerHTML.includes('NaN'));
 console.log('6 dashboard pages, empty state, detail, recall history, JSON and 4 CSV exports OK');
})().catch(e=>{console.error(e);process.exitCode=1});
