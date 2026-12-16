// Run with: node cards/check-awakening.cjs
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const logic=html.slice(html.indexOf('function makeRaid('),html.indexOf('function makeCompanion('));
const {wireChild,makeRaid}=vm.runInNewContext(logic+'\n;({wireChild,makeRaid})');
let noop=()=>{},elem={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),getContext:()=>elem,addEventListener:noop,appendChild:noop,querySelector:()=>elem,querySelectorAll:()=>[],setAttribute:noop,style:{}};
let raw=Array.from(html.matchAll(/id="source(\d)">([^<]+)<\/script>/g),v=>Buffer.from(v[2],'base64').toString());
assert.equal(raw.length,8);
function play(i,upgrade,role=1){
 let mem={},log=[],val=42,raid=makeRaid(i),attack=0;
 let raidUI={key:noop,showHit:noop,paused:()=>false,blocked:()=>false,finish:noop,draft:()=>false,cast:(r,...p)=>raid.cast(r.raid,...p),enter:r=>{if(!r.raid&&upgrade&&role>=0&&!r.daily&&!r.free)r.raid=raid.create(role);if(r.raid)raid.enter(r.raid,r.stage)},resolve:(r,e)=>{if(r.raid){let v=raid.resolve(r.raid,e);if(v){assert(Number.isFinite(v.damage));attack++;}}}};
 const scope={raidUI,assert,log,window:null,document:{hasFocus:()=>true,createElement:()=>elem,getElementById:()=>elem,body:elem,addEventListener:noop},frameElement:{raidUI},localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),performance:{now:()=>20},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,addEventListener:noop,innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},out:{},console};
 scope.window=scope;scope.Math=Object.create(Math);scope.Math.random=()=>((val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296);
 const source=upgrade?wireChild(raw[i],i):raw[i];const code=source.split('<script>').at(-1).split('</script>')[0];new vm.Script(code);
 let cutoff=i<6?'resize();paint();requestAnimationFrame(frame)':i===6?"window.addEventListener('resize',paint);paint();render();requestAnimationFrame(poll)":"background();fit();paint();requestAnimationFrame(tick)";
 assert(code.includes(cutoff));
 let run=i<6?BASE:i===6?SKY:SAAM;
 let program=code.slice(0,code.lastIndexOf(cutoff))+run+'\n})();';
 try{vm.runInNewContext(program,scope,{filename:'game-'+i+'.js',timeout:12000})}catch(e){console.error(i,e.message,e.stack.split('\n').filter(l=>l.includes(' at ')).slice(0,4));throw Error('Simulation failed')}
 if(upgrade&&role>=0)assert(attack>5,'attack hook');
 return JSON.stringify({mem:Object.entries(mem).map(([k,v])=>[k,JSON.parse(v)]),log},(k,v)=>k.startsWith('raid')?undefined:v)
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
console.log('Unique relations, assisted summons, failed recall, saved charge and all nine gate boundaries OK');
