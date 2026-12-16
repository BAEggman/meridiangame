// Run with node cards/test-flow.cjs [runs]. Values are per hand, in this order:
 // flows, has flow, Lung-to-Large-Intestine, other links, total links, multiple flows, counts by kind.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const original=Buffer.from(html.match(/id="source0">([^<]+)/)[1],'base64').toString();
const balance=vm.runInNewContext(html.slice(html.indexOf('function balanceMeridian('),html.indexOf('function journalStore('))+'\n;balanceMeridian');
function deck(source){
 let noop=()=>{},elem={classList:{add:noop,remove:noop,toggle:noop},getBoundingClientRect:()=>({}),getContext:()=>elem,addEventListener:noop,appendChild:noop,querySelector:()=>elem,querySelectorAll:()=>[],setAttribute:noop,style:{}};
 const scope={assert,window:null,document:{hasFocus:()=>true,createElement:()=>elem,getElementById:()=>elem,body:elem,addEventListener:noop},frameElement:null,localStorage:{getItem:k=>mem[k],setItem:(k,v)=>mem[k]=v},navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),performance:{now:()=>20},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,addEventListener:noop,innerWidth:1440,innerHeight:900,devicePixelRatio:1,scrollTo:noop,Image:function(){},Path2D:function(){},out:{},console};
scope.window=scope;
 const js=source.split('<script>').at(-1).split('</script>')[0],cutoff='resize();paint();requestAnimationFrame(frame)';
 assert(js.includes(cutoff));
 const probe=function(){
  function init(pack,clan,n,seed,mode){
   loadPack(pack);db.rotation={};db.seen={};db.bad={};
   g={seed,clan,items:[clan],hand:[],gift:[],sel:[],stage:n,study:{},records:[],known:{},rank:1,daily:mode==='daily',intro:mode==='tutorial',nb:0,lv:[0,0,0,0,0,0],counter:0,redraw:3,cash:4,left:4,streak:0};
   if(mode==='played'){
    for(const e of edges)if(e.t===4)db.seen[markId(e)]={n:6,ok:0,bad:0};
    g.records=[{ls:[26,27,28,29,30,31]}]
   }
  }
  function deal(){
   refill(true,[],g.stage?null:firstDraw);
   return g.hand.slice()
  }
  function describe(){
   const h=g.hand,ids=inHandLinks(h),f=ids.filter(id=>edges[id].t===4);
   assert.equal(h.length,9);assert.equal(new Set(h).size,9);assert(ids.length);
   return [f.length,Number(!!f.length),Number(f.includes(26)),ids.length-f.length,ids.length,Number(f.length>=2),...R(6,t=>ids.filter(id=>edges[id].t===t).length)]
  }
  function sample(count,mode){
   const groups={};
   function log(key){
    const v=describe(),row=groups[key]??={n:0,values:v.map(()=>0)};
    row.n++;v.forEach((x,i)=>row.values[i]+=x)
   }
   for(let z=1;z<=count;z++){
    const clan=z%3;init(0,clan,0,Math.imul(z,2654435761)>>>0,mode);
    for(let n=0;n<9;n++){
     g.stage=n;g.hand=[];deal();log('all');log(n?'later':'opening'+clan)
    }
   }
   return groups
  }
  function fixtures(){
   const a=[];
   for(let seed=1;seed<=25;seed++)for(let pack=0;pack<3;pack++)for(let kind of ['daily','tutorial','regular']){
    if(!pack&&kind==='regular')continue;
    init(pack,seed%3,0,seed,kind);a.push(deal().join(','));
    if(kind!=='tutorial'){g.hand=g.hand.slice(0,6);refill(false);a.push(g.hand.join(','))}
   }
   return a.join('|')
  }
  function score(){init(0,0,0,51,'regular');return [[16,17,29],[17,16],[27,16]].map(v=>[evaluate(v,4).n,evaluate(v,3).n]).join('|')}
  function review(){
   init(0,1,1,2,'regular');
   const mem=deckRotation(),flow=edges.find(e=>e.a===16&&e.b===17&&e.t===4),partner=bonds[16][17].find(e=>e.t===3);
   if(typeof courseCost==='function'){
    const normal=courseCost([flow.id],mem);
    assert(normal>0);assert.equal(courseCost([partner.id],mem),0);
    db.seen[flow.id]={n:7};assert(courseCost([flow.id],mem)>normal);
    mem.items[partner.id]={mode:2};assert.equal(courseCost([flow.id],mem),0);
    mem.items={};g.study[flow.id]={id:flow.id,miss:true,due:0};
    assert.equal(courseCost([flow.id],mem),0);
    g.nb=4;deal();assert(g.hand.includes(16)&&g.hand.includes(17));
   }
  }
  function partial(count){
   let opportunities=0,nonflow=0;
   for(let n=1;n<=count;n++){
    init(0,n%3,n%8+1,Math.imul(n,2246822519)>>>0,'regular');
    let kept=[0,8,16,1,32,20],avoid=[18,26,28];
    g.hand=kept.slice();refill(false,avoid);
    assert(kept.every(x=>g.hand.includes(x)));assert(!avoid.some(x=>g.hand.includes(x)));
    const v=describe();opportunities+=v[0];nonflow+=v[3];
   }
   return {opportunities,nonflow}
  }
  window.test={sample,fixtures,score,review,partial}
 };
 vm.runInNewContext(js.slice(0,js.indexOf(cutoff))+ ';('+probe.toString()+')();})();',scope);
 return scope.test
}
const before=deck(original),after=deck(balance(original));
assert.equal(before.fixtures(),after.fixtures());
assert.equal(before.score(),after.score());
console.log('Daily, tutorial, other packs and original scores OK');
before.review();after.review();
const count=Number(process.argv[2])||300;
let pa=before.partial(count),pb=after.partial(count);
console.log('Partial refills, flow opportunities',pa.opportunities,'->',pb.opportunities);
assert(pb.opportunities<pa.opportunities);
let normalRatio=1;
for(const mode of ['regular','played']){
 const a=before.sample(count,mode),b=after.sample(count,mode);
 let change=b.all.values[0]/a.all.values[0];
 assert(change<.83&&change>.23);assert(b.all.values[3]>.95*a.all.values[3]);
 assert(b.all.values[2]<a.all.values[2]);assert(b.all.values[5]<a.all.values[5]);
 assert(b.opening0.values[1]<b.opening0.n&&b.opening2.values[1]<b.opening2.n);
 if(mode==='regular')normalRatio=change;else assert(change<normalRatio);
 for(let k of Object.keys(a)){
  const m=x=>x.values.map(v=>(v/x.n).toFixed(3)).join(' ');
  console.log(mode,k,a[k].n,m(a[k]),'->',m(b[k]));if(k==='all')console.log('counts',a[k].values.slice(0,6).join('/'),b[k].values.slice(0,6).join('/'));
 }
}
