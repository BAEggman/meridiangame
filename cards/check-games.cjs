// Run with: node cards/check-games.cjs
// The games under games/ write their plays into the hub's play log (games/kit/stats.js).
// This runs that writer against an in-memory store and reads the result back through the hub's own statistics code.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const kit=fs.readFileSync(path.join(__dirname,'../games/kit/stats.js'),'utf8');
const noop=()=>{};

// A store that keeps what IndexedDB would keep: one database, object stores by key path, copies in and out.
function memory(){
 const dbs={};
 return {dbs,open(name,version){
  const rq={};
  setImmediate(()=>{
   let db=dbs[name];const fresh=!db;
   if(fresh)db=dbs[name]={version,stores:{}};
   rq.result={
    createObjectStore(n,o){db.stores[n]={keyPath:o.keyPath,rows:new Map()};return {}},
    transaction(n){const st=db.stores[n];if(!st)throw Error('no store '+n);return {objectStore:()=>({
     put(row){st.rows.set(row[st.keyPath],JSON.parse(JSON.stringify(row)))},
     getAll(){const q={};setImmediate(()=>{q.result=[...st.rows.values()].map(v=>JSON.parse(JSON.stringify(v)));q.onsuccess?.()});return q}
    })}},
    close:noop
   };
   if(fresh)rq.onupgradeneeded?.();
   rq.onsuccess?.()
  });
  return rq
 }}
}
function writer(idb,clock){
 const scope={crypto:require('node:crypto').webcrypto,performance:{now:()=>clock.t},Date:{now:()=>1700000000000+clock.t},setInterval:f=>{clock.park=f},
  window:{addEventListener:noop},document:{hidden:false,addEventListener:noop}};
 if(idb)scope.indexedDB=idb;
 return vm.runInNewContext(kit+'\n;ST',scope)
}

(async()=>{
 // 1. Same database, same store, same numbers on both sides.
 const idb=memory(),clock={t:0},ST=writer(idb,clock);
 assert(html.includes("indexedDB.open('"+ST.DB+"',"+ST.VER+")"),'database name and version');
 assert(html.includes("createObjectStore('"+ST.STORE+"',{keyPath:'key'})"),'object store');
 const logic=html.slice(html.indexOf('function journalStore('),html.indexOf('function playDesk('));
 const hub=vm.runInNewContext(logic+'\n;({sideGames,sideSay,summarizePlay,recallHistory,makeJournal})',{crypto:require('node:crypto').webcrypto});
 assert.deepEqual(Object.keys(hub.sideGames).map(Number).sort(),Object.values(ST.GAMES).sort(),'game numbers');
 const sides=vm.runInNewContext(html.slice(html.indexOf('const books=[\n'),html.indexOf('const get=id=>document.getElementById(id);\n'))+'\n;sides');
 for(const [i,name] of Object.entries(hub.sideGames))assert.equal(sides[i]?.title,name,'a card on the first screen for '+name),assert.equal(ST.GAMES[sides[i].dir],+i,name+' goes by the number of its folder');
 for(const [id,i] of Object.entries(ST.GAMES))assert(fs.existsSync(path.join(__dirname,'../games',id,'index.html')),id+' exists'),assert(fs.readFileSync(path.join(__dirname,'../games',id,'index.html'),'utf8').includes(id==='maek'?'../kit/stats.js':"ST.begin('"+id+"'"),id+' writes its plays ('+i+')');

 // 2. Two plays of one game two days apart, one unfinished play of another, one play with nothing in it.
 const day=86400000;
 ST.begin('hwatu',{mode:'맞고',name:'太陽 <판>',n:1});
 clock.t+=4000;ST.ask({right:[['a','當歸 = 補血藥']],q:'當歸',a:'熟地黃'});
 clock.t+=3000;ST.ask({wrong:[['b','麻黃 = 發散風寒藥']],shown:[['e','桂枝 = 發散風寒藥']],q:'麻黃',a:'내려놓음'});
 clock.t+=2000;ST.hint('이름표 보기');ST.ask({right:[['c','人蔘 = 補氣藥']],hint:true,q:'人蔘',a:'黃芪'});
 clock.t+=1000;ST.show([['d','半夏 = 化痰藥']]);
 clock.t+=200000;ST.ask({miss:true,q:'헛손',a:'헛불'});                    // 조작이 없은 지 90초가 넘은 뒤의 시간은 세지 않는다
 ST.end('clear',{points:7});
 assert.equal(ST.peek(),null);
 ST.begin('danro',{mode:'닷새 장사',name:'화로 여덟'});clock.t+=6000;clock.park();ST.end('quit');   // 아무것도 안 한 판은 남기지 않는다(열어 둔 채 시간이 가도)
 clock.t+=2*day;
 ST.begin('hwatu',{mode:'맞고',name:'少陽 판',n:2});
 for(const k of ['a','b','c'])ST.ask({right:[[k,k]],q:k,a:k});
 ST.ask({wrong:[['d','半夏 = 化痰藥']],q:'半夏',a:'陳皮'});
 ST.ask({right:[['e','e']],hint:true});
 ST.begin('mulle',{mode:'열 해',name:'물레 둘'});                              // 닫지 않고 새 판을 열면 앞의 판은 그만둔 것으로 닫힌다
 ST.ask({right:[['un/甲','甲 → 土運']],wrong:[['qi/子','子 → 司天 少陰君火']],q:'甲子年 물레',a:'土運 · 太陰濕土'});
 clock.t+=3000;clock.park();                                                  // 판이 열린 동안에는 5초마다 흐른 시간을 적어 둔다
 const rows=await ST.all();
 assert.equal(rows.length,3,'three plays stored');
 for(const s of rows){
  assert.equal(s.version,1);assert.equal(s.unit,'판');assert.equal(s.extra,true);assert(s.i>=100);assert(s.id&&s.gate&&s.key);
  assert(s.events.every(e=>Number.isFinite(e.at)&&Number.isFinite(e.ms)));
  for(const e of s.events)for(const k of [...(e.direct||[]),...(e.help||[]),...(e.errors||[]),...(e.exposed||[])])assert(s.dict[k],'label for '+k);
 }
 const first=rows.find(s=>s.name.includes('太陽'));
 assert.equal(first.outcome,'clear');assert.equal(first.points,7);assert(first.finish>=first.start);
 assert(first.play>=10000&&first.play<=101000,'active time stops 90 s after the last input: '+first.play);assert(first.idle>=100000);
 assert.equal(rows.find(s=>s.name.includes('少陽')).outcome,'quit');
 assert.equal(rows.find(s=>s.i===102).outcome,'');assert.equal(Math.round(rows.find(s=>s.i===102).play),3000,'time kept while the play is open');

 // 3. The hub reads them: runs, links and recall.
 const sum=hub.summarizePlay(rows);
 assert.equal(sum.runs.length,3);
 assert.deepEqual(Array.from(sum.runs,r=>r.status).sort(),['그만둠','이김','진행 중'].sort());
 const edge=k=>sum.edges.find(e=>e.k===k&&e.i===100);
 assert.deepEqual([edge('a').chances,edge('a').used,edge('a').skipped,edge('a').direct],[2,2,0,2]);
 assert.deepEqual([edge('b').chances,edge('b').used,edge('b').miss,edge('b').recover],[2,1,1,1]);
 assert.deepEqual([edge('c').help,edge('c').direct],[1,1]);
 for(const e of sum.edges)assert.equal(e.used+e.skipped,e.chances,'chances add up for '+e.k);
 const g0=sum.gates.find(g=>g.name.includes('太陽'));
 assert.deepEqual([g0.turns,g0.direct,g0.miss,g0.hints,g0.points],[4,1,2,1,2]);
 const recall=k=>sum.history.find(e=>e.k===k);
 assert.deepEqual([recall('a').delayed,recall('a').kept],[1,1],'right, then right two days later');
 assert.deepEqual([recall('b').delayed,recall('b').kept],[1,1],'wrong, then right');
 assert.deepEqual([recall('c').delayed,recall('c').kept],[1,1],'helped, then right alone');
 assert.deepEqual([recall('d').delayed,recall('d').kept],[1,0],'shown, then wrong');
 assert.equal(recall('e'),undefined,'a helped answer is not a retest');
 assert.equal(hub.sideSay(100,'loss'),'짐');assert.equal(hub.sideSay(103,'clear'),'마침');assert.equal(hub.sideSay(101,''),'진행 중');
 for(const [i,win,lose] of [[107,'마침','실패'],[108,'마침','실패'],[109,'이김','짐'],[110,'이김','짐'],[111,'마침','실패'],[112,'마침','실패'],[113,'마침','실패'],[116,'마침','실패']])assert.deepEqual([hub.sideSay(i,'clear'),hub.sideSay(i,'loss')],[win,lose],hub.sideGames[i]);
 assert.equal(hub.sideSay(110,'draw'),'비김');

 // 3b. Time by calendar day: nothing lost, and a play over midnight falls on both days.
 {const {playDays}=vm.runInNewContext(html.slice(html.indexOf('function playDays('),html.indexOf('// User-facing statistics.'))+'\n;({playDays})',{}),M=60000,at=(d,h,m)=>new Date(2026,11,d,h,m).getTime();
  const seg=(i,start,updated,play,events=[],more={})=>({i,start,updated,play,study:0,show:0,shop:0,events,...more});
  const plain=list=>JSON.parse(JSON.stringify(list.map(d=>[new Date(d.day).getDate(),Math.round(d.total/M),[...d.games].map(([k,v])=>[k,Math.round(v/M)])])));
  assert.deepEqual(plain(playDays([seg(0,at(30,10,0),at(30,10,20),10*M,[],{show:2*M,shop:3*M,study:M}),seg(100,at(30,20,0),at(30,20,9),9*M),seg(100,at(31,0,0),at(31,0,5),5*M)])),[[31,5,[[100,5]]],[30,25,[[0,16],[100,9]]]]);
  assert.deepEqual(plain(playDays([seg(100,at(30,23,50),at(31,0,20),30*M,[{at:at(30,23,55),ms:5*M},{at:at(31,0,15),ms:25*M}])])),[[31,20,[[100,20]]],[30,10,[[100,10]]]]);
  // Put away at 22:10 and taken up again in the morning: the evening keeps its ten minutes.
  assert.deepEqual(plain(playDays([seg(100,at(30,22,0),at(31,9,5),15*M,[{at:at(30,22,10),ms:10*M},{at:at(31,9,0),ms:10*M}])])),[[31,5,[[100,5]]],[30,10,[[100,10]]]]);
  // Left open overnight, and more time than the clock allows: no day after the last one appears.
  assert.deepEqual(plain(playDays([seg(100,at(29,23,0),at(31,8,0),4*M,[])])),[[29,4,[[100,4]]]]);
  assert.deepEqual(plain(playDays([seg(0,at(30,23,57),at(30,23,59),2*M,[],{show:8*M})])),[[30,10,[[0,10]]]]);
  assert.deepEqual(plain(playDays([seg(0,at(30,1,0),at(30,1,0),0)])),[]);
  const whole=playDays(rows).reduce((n,d)=>n+d.total,0);assert(Math.abs(whole-rows.reduce((n,s)=>n+s.play,0))<1,'the days add up to the active time')}

 // 4. Nowhere to write: nothing thrown, nothing kept.
 const mute=writer(null,{t:0});
 mute.begin('hwatu',{});mute.ask({right:[['a','a']]});mute.end('clear');
 assert.equal(mute.on(),false);assert.equal((await mute.all()).length,0);
 const refused=writer({open(){throw Error('denied')}},{t:0});
 refused.begin('gogae',{});refused.ask({wrong:[['a','a']]});refused.end('loss');assert.equal((await refused.all()).length,0);

 // 5. The statistics screen, with a hub run beside them.
 const all=html.slice(html.indexOf('function journalStore('),html.indexOf('const playStore=journalStore('));
 const output=[],read={},fake=id=>({id,options:[],value:'',classList:{toggle:noop},appendChild:noop,querySelectorAll:()=>[],addEventListener:noop,scrollBy:noop,click:noop,remove:noop,focus:noop,showModal(){this.open=true},close(){this.open=false}}),get=id=>read[id]??=fake(id);
 const b={get,active:null,books:['성맥패','풍뢰패','백초패','영천패','설한패','방제패','천기패','사암패'].map(title=>({title})),document:{createElement:()=>fake('a')},URL:{createObjectURL:x=>(output.push(x),'dummy'),revokeObjectURL:noop},setTimeout:noop,Blob,crypto:require('node:crypto').webcrypto};
 const scope=vm.runInNewContext(all.replace('return {key,padKey,open,report()','return {file,change,inspect,open,report()')+'\n;({playDesk,makeJournal})',b);
 const kept=new Map(rows.map(s=>[s.key,s])),store={put:v=>kept.set(v.key,structuredClone(v)),all:async()=>[...kept.values()].sort((p,q)=>p.start-q.start),status:()=>'ready',warn:()=>false};
 {let t=0,obj={},track=scope.makeJournal(0,store,()=>t,()=>1700000000000+t,()=>true);
  track.open(obj,{slot:'x',n:9,last:true,level:'순행',mode:'기본패',role:3,goal:500},()=>'play','new');t+=1200;
  track.log('hand',{dict:{a:'手太陰 → 手陽明'},possible:['a'],used:['a'],cards:['폐경','대장경'],chosen:['폐경','대장경'],gain:600,direct:['a']},obj,'clear');track.end()}
 const desk=scope.playDesk(store);get('logPeriod').value='0';get('logGame').value='*';await desk.open();
 const page=()=>get('logContent').innerHTML,clean=(h,where)=>{assert(!/NaN|undefined|\[object/.test(h),'clean text at '+where);assert(h.length>40,'something at '+where)};
 for(const value of ['*','0','100','101','102','103','106','111','112','113','116']){
  get('logGame').value=value;
  for(let j=0;j<6;j++){desk.change(j);clean(page(),value+'/'+j);if(j===2)clean(get('jList').innerHTML,value+'/list')}
 }
 get('logGame').value='*';
 desk.change(0);assert(page().includes('약령시 화투'));assert(page().includes('성맥패'));assert(page().includes('천기 물레'));
 assert(page().includes('하루 플레이 시간'));assert(page().includes('날짜별로 보기'));
 desk.change(1);assert(page().includes('다른 게임 · 한 판씩'));assert(page().includes('1관'),'the nine gates stay');
 desk.change(2);assert(get('jList').innerHTML.includes('當歸 = 補血藥'));
 desk.change(3);assert(page().includes('이김'));assert(page().includes('그만둠'));assert(page().includes('太陽 &lt;판&gt;'));assert(!page().includes('<판>'));
 const runs=await store.all();
 {const seen=new Set(),order=[];for(const s of [...runs].reverse())if(!seen.has(s.id)){seen.add(s.id);order.push(s)}
  const index=order.findIndex(s=>s.name?.includes('太陽'));desk.inspect(index,get('row'));
  const h=get('row').innerHTML;assert(h.includes('맞힘'));assert(h.includes('틀림'));assert(h.includes('도움'));assert(h.includes('當歸 = 補血藥'));assert(h.includes('답을 본 것'));clean(h,'inspect');assert(!h.includes('9관 완주'))}
 desk.change(5);assert(page().includes('약령시 화투'));assert(page().includes('半夏 = 化痰藥'),'the missed retest is listed');
 get('logGame').value='100';desk.change(1);assert(page().includes('다른 게임 · 한 판씩'));assert(!page().includes('1관'));
 get('logGame').value='103';desk.change(1);assert(page().includes('아직 기록한 판이 없어'));
 get('logGame').value='*';desk.change(0);
 for(const type of ['json','runs','gates','links','recall'])desk.file(type);
 const json=JSON.parse(await output[0].text());assert.equal(json.sideGames['100'],'약령시 화투');assert.equal(json.segments.length,4);
 assert((await output[1].text()).includes('약령시 화투'));assert((await output[2].text()).includes('"판"'));assert((await output[3].text()).includes('當歸 = 補血藥'));assert((await output[4].text()).includes('약령시 화투'));
 console.log('games: same store as the hub ('+ST.DB+' v'+ST.VER+'), '+Object.keys(ST.GAMES).length+' games write; plays, helped and shown answers, recall after two days, 6 pages by 8 filters, detail and 5 exports');
})().catch(e=>{console.error(e);process.exitCode=1});
