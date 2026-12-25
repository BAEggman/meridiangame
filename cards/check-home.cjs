// Run with: node cards/check-home.cjs
// The first screen is the only one: six decks and our own games (../games/) stand on it side by side.
//  - Both orders of the shelf, wide and tall, hold the same tiles. 영천패 and 사암패 are not among them, but keep their
//    numbers, their records and an address.
//  - Every one of our games opens under the same bar and leads back to the first screen: 「게임 선택」, the browser's Back
//    and, on the game's own first screen, Esc or B. A play under way is asked about before it is given up.
//  - The old list page (../games/) only leads here.
// The handlers are the ones in the page, cut out and run with stand-ins around them. Time moves a frame (16 ms) with
// every reading of the pad. games/kit/test/home.cjs does the same in a real browser, with the games themselves.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8'),read=file=>fs.readFileSync(path.join(__dirname,'../games',file),'utf8');
const same=(a,b,why)=>assert.equal(JSON.stringify(a),JSON.stringify(b),why);
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,'found: '+a);assert.equal(html.indexOf(a,i+1),-1,'once: '+a);return html.slice(i,j)};
const device=(...down)=>({index:0,id:'stand-in',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))});
const A=1,B=0,X=3,Y=2,MINUS=8,PLUS=9,LEFT=14,RIGHT=15,UP=12,DOWN=13;

// The shelf.
const shelfCode=between('const books=[\n','function artwork(');
const {books,sides,item,rows,shown}=vm.runInNewContext(shelfCode+';({books,sides,item,rows,shown})');
const sideGames=vm.runInNewContext('('+html.match(/^const sideGames=(\{.*?\});?$/m)[1]+')');
const ours=Object.keys(sides).map(Number);
assert.equal(books.length,8);
same([...rows.wide].sort((a,b)=>a-b),[0,1,2,4,5,6,...ours],'six decks and every one of our games, once each');
same([...rows.tall].sort((a,b)=>a-b),[...rows.wide].sort((a,b)=>a-b),'the tall order has the same tiles');
assert.equal(rows.wide.length%6,0);assert.equal(rows.tall.length%3,0);
same(rows.wide.slice(0,6),[0,1,2,4,5,6],'digits 1 to 6 open the decks');
// Under each deck, in both orders, is the game that wears its colours.
for(const [list,cols] of [[rows.wide,6],[rows.tall,3]])for(const i of [0,1,2,4,5,6])assert.equal(sides[list[list.indexOf(i)+cols]].like,i,books[i].title);
for(const i of rows.wide)assert.equal(shown(i),i);
for(const i of [3,7]){assert(!rows.wide.includes(i));assert(rows.wide.includes(shown(i)),'a tile to land on after '+books[i].title);assert.equal(item(shown(i)).subject,books[i].subject)}
same(ours,Object.keys(sideGames).map(Number),'the same games as in the statistics');
assert.equal(new Set(rows.wide.map(i=>item(i).title)).size,rows.wide.length);
for(const i of ours){
 const g=sides[i],page=read(g.dir+'/index.html');
 assert.equal(g.title,sideGames[i]);assert(g.subject&&g.note&&g.accent&&g.tones.length===3,g.title);
 assert(html.includes('\n '+i+':[['),'a picture for '+g.title);
 // What the bar needs of the page: its play log, and for all but the free one its first screen, its window and its settings.
 assert(/stats\.js|const ST = /.test(page),g.title+' keeps the play log');
 if(g.free){assert(!g.key);continue}
 for(const id of ['scrTitle','ov'])assert(page.includes('id="'+id+'"'),g.title+' has #'+id);
 assert(page.includes("'"+g.key+"'"),g.title+' keeps its settings in '+g.key);assert(page.includes('aBelow'),g.title+' can exchange A and B');
}
assert.equal(ours.filter(i=>sides[i].free).join(),'106');

// The markup: no second way in, and nothing left of the two decks.
const menu=between('<main id="menu"','</main>');
assert(!/otherGames|다른 게임|class="pick"/.test(menu+between('<style>','</style>')));
assert(!/영천패|사암패/.test(menu));
assert.match(html,/<title>한의학 게임 2\.8\.0<\/title>/);
// The old list leads here, by script, without one, and by hand.
const list=read('index.html');
assert.match(list,/location\.replace\('\.\.\/cards\/'\)/);assert.match(list,/<meta http-equiv="refresh" content="0; url=\.\.\/cards\/">/);assert.match(list,/<a href="\.\.\/cards\/">/);
assert(!/class="game"/.test(list));

// The first screen's key handler and its reading of the pad, with the part that watches one of our games.
const watch=between('function sideState(){','function switchSaam(){'),input=between("window.addEventListener('keydown',e=>{\n if(desk.key(e))return;",'function tick(t){');
function hub(){
 const calls=[],notes={},el=id=>notes[id]??={textContent:'',title:''},stored={};
 const box={calls,stored,book:{tagName:'BUTTON'},active:null,selection:2,pad:false,dirty:false,old:[],focus:true,statsKeys:false,statsPad:false,device:null,
  item:i=>box.games[i]??={swap:false},games:{},rows,read:key=>stored[key]??null,get:el,
  window:{addEventListener(type,fn,capture){assert.equal(type,'keydown');assert.equal(capture,true);box.keydown=fn}},
  desk:{key:()=>box.statsKeys,padKey:()=>box.statsPad},
  backKey:()=>calls.push('game key'),arrow:d=>calls.push('arrow '+d),openGame:(i,fromPad=false)=>calls.push('open '+i+(fromPad?' by pad':'')),toMenu:()=>calls.push('menu'),
  stick:{lock(){},read:(b,axes,t,action)=>action?0:b[LEFT]?1:b[RIGHT]?2:b[UP]?3:b[DOWN]?4:0},
  navigator:{getGamepads:()=>box.device?[box.device]:[]},document:{hasFocus:()=>box.focus}};
 vm.runInNewContext(watch+input,box);
 let t=0;
 // One key. Returns what came of it and whether the browser was kept from it.
 const event=(code,more)=>({code,target:box.book,repeat:false,metaKey:false,ctrlKey:false,altKey:false,isComposing:false,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},stopPropagation(){},...more});
 box.key=(code,more={})=>{const e=event(code,more);calls.length=0;box.keydown(e);return [calls.join(),e.defaultPrevented]};
 box.inner=(code,more={})=>{const e=event(code,more);calls.length=0;box.sideKey(e);return [calls.join(),e.defaultPrevented]};
 // One reading of the pad with these buttons down.
 box.read16=(...down)=>{box.device=down[0]===null?null:device(...down);calls.length=0;box.poll(t+=16);if(box.active?.side)box.sideState();return calls.join()};
 // One of our games is open. first: it is on its first screen; over: a window is open on top.
 box.enter=(i,first=true,over=false)=>{
  const page={scrTitle:{hidden:!first},ov:{hidden:!over}};
  box.active={side:sides[i],contentDocument:{getElementById:id=>page[id]}};box.sideState();return page
 };
 box.note=()=>notes.padBackNote?.textContent??'';
 return box
}
{
 // Keys on the first screen.
 const h=hub();
 for(const code of ['Enter','Space','NumpadEnter'])same(h.key(code),['open 2',true],code);
 same(h.key('Enter',{repeat:true}),['',false]);
 ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].forEach((code,j)=>same(h.key(code),['arrow '+(j+1),true]));
 for(let n=1;n<=6;n++)for(const k of ['Digit','Numpad'])same(h.key(k+n),['open '+rows.wide[n-1],true]);
 for(const code of ['Digit7','Digit8','Digit9','Digit0','KeyG','KeyY','KeyH','KeyI','KeyM','Escape'])same(h.key(code),['',false],code);
 for(const mod of ['metaKey','ctrlKey','altKey','isComposing'])same(h.key('Digit1',{[mod]:true}),['',false],mod);
 // Over the statistics the key is theirs. Inside a deck it is the deck's.
 h.statsKeys=true;same(h.key('Digit1'),['',false]);h.statsKeys=false;
 h.active={};same(h.key('Digit1'),['game key',false]);same(h.key('Escape'),['game key',false]);
}
{
 // The pad on the first screen: A opens, the lower button where A and B are exchanged, the four directions move, the rest is still.
 let h=hub();
 assert.equal(h.read16(A),'open 2 by pad','the first press on a pad the page has not seen yet counts');
 h=hub();h.read16();
 assert.equal(h.read16(A),'open 2 by pad');assert.equal(h.read16(A),'','held');h.read16();
 h.item(2).swap=true;assert.equal(h.read16(B),'open 2 by pad');h.read16();assert.equal(h.read16(A),'');h.read16();h.item(2).swap=false;
 [LEFT,RIGHT,UP,DOWN].forEach((b,j)=>{assert.equal(h.read16(b),'arrow '+(j+1));h.read16()});
 for(const b of [B,X,Y,4,5,6,7,MINUS,PLUS,10,16]){assert.equal(h.read16(b),'','button '+b);h.read16()}
 // Over the statistics the pad is theirs, and a button held while they close is not a new press.
 h.statsPad=true;assert.equal(h.read16(A),'');h.statsPad=false;assert.equal(h.read16(A),'');h.read16();assert.equal(h.read16(A),'open 2 by pad');h.read16();
 // Away from the window nothing is read, and a button held on the way back is not a new press. Nor is one held on another pad.
 h.focus=false;assert.equal(h.read16(A),'');h.focus=true;assert.equal(h.read16(A),'');h.read16();
 h.device=device(A);h.device.id='another';h.calls.length=0;h.poll(1e4);assert.equal(h.calls.join(),'');
 h.read16(null);assert.equal(h.pad,false);assert.equal(h.read16(),'');assert.equal(h.pad,true);
 // Inside a deck − goes back and the rest is the deck's.
 h.active={};for(const b of [A,B,X,Y,PLUS]){assert.equal(h.read16(b),'');h.read16()}assert.equal(h.read16(MINUS),'menu');h.read16();
}
{
 // One of ours on its first screen: Esc and B lead back, the bar says so. In a play or under a window they are the game's.
 const h=hub(),page=h.enter(108);
 assert.equal(h.note(),'B · 게임 선택　/　Esc');
 same(h.key('Escape'),['menu',true]);same(h.inner('Escape'),['menu',true],'with the keys in the game');
 same(h.inner('Escape',{repeat:true}),['',false]);same(h.inner('KeyM'),['',false]);same(h.key('Digit1'),['',false]);
 h.read16();assert.equal(h.read16(B),'menu');assert.equal(h.read16(B),'','held');h.read16();
 for(const b of [A,X,Y,MINUS,PLUS]){assert.equal(h.read16(b),'','button '+b);h.read16()}
 // A and B exchanged in that game, and only there.
 h.stored[sides[109].key]={aBelow:true};assert.equal(h.read16(B),'menu');h.read16();
 h.stored[sides[108].key]={aBelow:true};assert.equal(h.read16(B),'');h.read16();assert.equal(h.read16(A),'menu');h.read16();h.stored[sides[108].key]={};
 // A window over the first screen. The press that closes it does not leave the game as well, whichever page reads it first.
 page.ov.hidden=false;h.read16();assert.equal(h.note(),'');
 same(h.inner('Escape'),['',false]);assert.equal(h.read16(B),'');page.ov.hidden=true;assert.equal(h.read16(B),'','the game closed it after');h.read16();assert.equal(h.read16(B),'menu');h.read16();
 page.ov.hidden=false;h.read16();page.ov.hidden=true;assert.equal(h.read16(B),'','the game closed it before');assert.equal(h.read16(B),'');h.read16();assert.equal(h.read16(B),'menu');h.read16();
 // A play.
 page.scrTitle.hidden=true;h.read16();assert.equal(h.note(),'');
 same(h.key('Escape'),['',false]);same(h.inner('Escape'),['',false]);for(const b of [A,B,MINUS]){assert.equal(h.read16(b),'');h.read16()}
 page.scrTitle.hidden=false;h.read16();assert.equal(h.note(),'B · 게임 선택　/　Esc');
 // A page that cannot be looked into (opened from the disk) leaves the bar as the way back.
 h.active={side:sides[108],get contentDocument(){throw Error('closed')}};h.sideState();same(h.key('Escape'),['',false]);h.read16();assert.equal(h.read16(B),'');h.read16();
}
{
 // The pulses have no first screen of their own to stand on: M and − lead back from anywhere but a field being typed in.
 const h=hub();h.enter(106,false);
 same(h.inner('KeyM'),['menu',true]);same(h.key('KeyM'),['menu',true]);same(h.inner('Escape'),['',false]);
 for(const tagName of ['INPUT','SELECT','TEXTAREA'])same(h.inner('KeyM',{target:{tagName}}),['',false]);
 for(const mod of ['metaKey','ctrlKey','altKey','isComposing','repeat'])same(h.inner('KeyM',{[mod]:true}),['',false],mod);
 h.read16();assert.equal(h.read16(B),'');h.read16();assert.equal(h.read16(A),'');h.read16();assert.equal(h.read16(MINUS),'menu');
}

// Leaving, and the browser's Back.
const leave=between('function toMenu(){\n',"get('back').addEventListener('click',toMenu);"),steps=between('function deeper(){','// Put a game under the bar');
function way(answer=true){
 const log=[],stack=[null];let at=0;
 const box={log,active:null,selection:0,asked:0,later:[],menu:{hidden:false},players:{hidden:true},home:'home',nightKey:'n',books,sides,shown,
  stick:{lock(){}},desk:{report(){}},records(){},fit(){},select(i,focus){box.selection=i;log.push('on '+i+(focus?'':' unfocused'))},document:{title:''},
  confirm(text){box.asked++;box.said=text;return box.answer},answer,setTimeout(fn,ms){box.later.push([fn,ms])},
  // Two pages of history at most are this page's own; the null under them is where the player came from.
  history:{get state(){return stack[at]??null},pushState(s){stack.splice(++at,9,s)},back(){log.push('back');box.press()}},
  window:{addEventListener(type,fn){assert.equal(type,'popstate');box.pop=fn}},
  press(){if(at===0){log.push('left the page');return}at--;box.pop()},depth:()=>at,
  frame(i,events){
   const f={side:sides[i],hidden:false,id:'collectionGame',removed:false,ended:[],remove(){f.removed=true},contentWindow:{focus(){log.push('focus')},eval(code){
    if(code==='ST.peek()')return events===null?null:{events:Array(events)};
    f.ended.push(code.match(/^ST\.end\('(\w+)'\)$/)[1])}}};
   box.active=f;box.selection=i;box.menu.hidden=true;box.deeper();return f
  }};
 vm.runInNewContext(leave+steps,box);
 return box
}
{
 // Nothing answered yet, or the play is over: no question. The page stays a moment for its last record, out of sight.
 for(const events of [null,0]){
  const w=way(),f=w.frame(102,events);w.toMenu();
  assert.equal(w.asked,0);same(f.ended,['quit']);assert(f.hidden&&!f.id&&!f.removed);assert.equal(w.active,null);assert.equal(w.menu.hidden,false);assert.equal(w.selection,102);
  assert.equal(w.later.length,1);assert(w.later[0][1]>=200&&w.later[0][1]<=1000);w.later[0][0]();assert(f.removed)
 }
 // A play under way is asked about. No goes on with it, yes ends it as given up. The pulses never ask.
 let w=way(false),f=w.frame(108,3);w.toMenu();
 assert.equal(w.asked,1);assert.match(w.said,/저장되지 않아요/);assert.equal(w.active,f);assert.equal(f.hidden,false);same(f.ended,[]);same(w.log,['focus']);
 w.answer=true;w.toMenu();assert.equal(w.asked,2);assert.equal(w.active,null);same(f.ended,['quit']);
 w=way(false);f=w.frame(106,9);w.toMenu();assert.equal(w.asked,0);assert.equal(w.active,null);same(f.ended,['clear']);
 // A page that cannot be looked into goes without a question.
 w=way();f=w.frame(100,2);f.contentWindow.eval=()=>{throw Error('closed')};w.toMenu();assert.equal(w.asked,0);assert.equal(w.active,null);
}
{
 // Back leads to the first screen; from there it leaves the page in one press, however the last game was left.
 let w=way();w.frame(101,0);assert.equal(w.depth(),1);w.press();assert.equal(w.active,null);assert.equal(w.depth(),0);w.press();assert.equal(w.log.at(-1),'left the page');
 w=way();for(const i of [101,102,103]){w.frame(i,0);w.toMenu();assert.equal(w.depth(),1,'the steps do not pile up')}w.press();same(w.log.slice(-2),['back','left the page']);
 // A play that is not given up goes on, and Back asks again the next time.
 w=way(false);const f=w.frame(108,1);w.press();assert.equal(w.active,f);assert.equal(w.depth(),1);w.press();assert.equal(w.asked,2);assert.equal(w.active,f);
 w.answer=true;w.press();assert.equal(w.active,null);assert.equal(w.depth(),0);
}
// The addresses of the two decks that have no tile.
assert(html.includes("{yeongcheon:3,saam:7}[new URLSearchParams(location.search).get('game')]"));

console.log('one first screen: '+rows.wide.length+' tiles in two orders ('+ours.length+' of our own games); keys, pad, leaving, Back; games/ leads here');
