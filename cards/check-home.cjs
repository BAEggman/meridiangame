// Run with: node cards/check-home.cjs
// The first screen is the only one: six decks and our own games (../games/) stand on it side by side.
//  - Both orders of the shelf, wide and tall, hold the same tiles. 영천패 and 사암패 are not among them, but keep their
//    numbers, their records and an address.
//  - Every one of our games opens under the same bar and leads back to the first screen: 「게임 선택」, the browser's Back,
//    B with nothing to take back in the game (or held down) and, on the game's own first screen, Esc. A play that would be
//    lost is asked about first, on the page, where a controller can answer.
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
const {books,sides,item,rows,place,shown}=vm.runInNewContext(shelfCode+';({books,sides,item,rows,place,shown})');
const sideGames=vm.runInNewContext('('+html.match(/^const sideGames=(\{.*?\});?$/m)[1]+')');
const ours=Object.keys(sides).map(Number);
assert.equal(books.length,8);
same([...rows.wide].sort((a,b)=>a-b),[0,1,2,4,5,6,...ours],'six decks and every one of our games, once each');
same([...rows.tall].sort((a,b)=>a-b),[...rows.wide].sort((a,b)=>a-b),'the tall order has the same tiles');
same(rows.wide.slice(0,6),[0,1,2,4,5,6],'digits 1 to 6 open the decks');
// Where the tiles stand, on a wide screen and on tall ones, and with fewer or more biology games than now.
const walk=vm.runInNewContext('('+between('function directionRoute(){','// One press per flick.')+')');
same(ours.filter(i=>sides[i].life),[112,113,114,115,116],'the biology games');
for(const [order,W,H] of [[rows.wide,1600,900],[rows.tall,820,1480],[rows.tall,820,1640],[rows.tall,820,1780]])for(const more of [-1,0,1,2]){
 const cols=H>W?3:6,ids=more<0?order.slice(0,more):[...order,...['x','y'].slice(0,more)],list=ids.map(i=>item(i)||{life:true});
 if(H<=W&&list.filter(g=>g.life).length>5)continue;   // the column at the right of a wide screen holds five; a sixth needs a new arrangement
 const {boxes,panel,title,name}=place(list,W,H),at=(i,say='')=>W+'x'+H+' '+(list[i].title||ids[i])+' '+say;
 const within=(a,b,by)=>a.x-b.x>=by&&a.y-b.y>=by&&b.x+b.w-a.x-a.w>=by&&b.y+b.h-a.y-a.h>=by,apart=(a,b,by)=>a.x+a.w+by<=b.x||b.x+b.w+by<=a.x||a.y+a.h+by<=b.y||b.y+b.h+by<=a.y;
 const shelf={x:0,y:0,w:W,h:H-96},rest=boxes.filter((_,i)=>!list[i].life);
 assert.equal(boxes.length,list.length);assert(within(panel,shelf,4),W+'x'+H+' the panel is on the screen, clear of the foot');
 boxes.forEach((p,i)=>{
  assert(p.w>150&&p.h>110,at(i,'large enough'));assert(within(p,shelf,8),at(i,'on the screen'));
  boxes.forEach((q,j)=>{if(j>i)assert(apart(p,q,10),at(i,'and ')+at(j,'do not touch'))});
  // The biology games are in the panel and nothing else is.
  assert(list[i].life?within(p,panel,9):apart(p,panel,9),at(i,list[i].life?'in the panel':'outside the panel'));
  assert(apart(p,{x:name.x-60,y:name.y-20,w:120,h:40},4),at(i,'leaves the heading free'));
 });
 assert(within({x:name.x-60,y:name.y-20,w:120,h:40},panel,20),'the heading is in the panel');
 // The others are in even rows under their own title. One or two over stand in the last row, which is as wide as the rest.
 const deep=Math.floor(rest.length/cols),last0=(deep-1)*cols;assert(rest.length%cols<3);
 rest.forEach((p,i)=>{
  const first=i<last0?i-i%cols:last0;assert(Math.abs(p.y-rest[first].y)<.01,at(i,'in line'));if(i>first)assert(p.x>rest[i-1].x);
  if(i<last0||rest.length%cols===0)assert(Math.abs(p.x-rest[i%cols].x)<.01,at(i,'in its column'))
 });
 assert(Math.abs(rest[last0].x-rest[0].x)<.01&&Math.abs(rest.at(-1).x+rest.at(-1).w-rest[cols-1].x-rest[cols-1].w)<.01,'the last row is as wide as the others');
 assert(Math.abs(title-(rest[0].x+rest[cols-1].x+rest[0].w)/2)<.01,'the title is over them');
 // Under each deck is the game that wears its colours.
 for(const i of [0,1,2,4,5,6]){const p=boxes[ids.indexOf(i)],under=boxes.findIndex(q=>Math.abs(q.x-p.x)<.01&&q.y>p.y);assert.equal(list[under].like,i,books[i].title)}
 // The arrows reach every tile, and going back leads where one came from, into the panel and out of it too.
 const nodes=boxes.map((b,j)=>({id:ids[j],...b})),seen=new Set([0]);
 for(const j of seen)for(let d=1;d<=4;d++){const route=walk(),k=route.find(nodes,j,d);if(k!==j){seen.add(k);assert.equal(route.find(nodes,k,d%2?d+1:d-1),j,at(j)+'→ '+at(k)+'and back')}}
 assert.equal(seen.size,list.length,W+'x'+H+' every tile by the arrows');
 const last=rest.length-1,go=(j,d)=>list[walk().find(nodes,j,d)].life;
 if(H>W)for(let j=last0;j<=last;j++)assert(go(j,4),'down into the panel');else for(let j=0;j<deep;j++)assert(go(j===deep-1?last:j*cols+cols-1,2),'right into the panel');
}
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
assert.match(html,/<title>한의학 게임 2\.10\.0<\/title>/);
// The old list leads here, by script, without one, and by hand.
const list=read('index.html');
assert.match(list,/location\.replace\('\.\.\/cards\/'\)/);assert.match(list,/<meta http-equiv="refresh" content="0; url=\.\.\/cards\/">/);assert.match(list,/<a href="\.\.\/cards\/">/);
assert(!/class="game"/.test(list));

// The first screen's key handler and its reading of the pad, with the part that watches one of our games and the question.
const watch=between('const freely=()=>','function switchSaam(){'),input=between("window.addEventListener('keydown',e=>{\n if(desk.key(e))return;",'function tick(t){');
const question=between("const asking=get('ask');",'// sure: the player has said so already');
const OUT='B · 게임 선택',HOLD='B 길게 · 게임 선택',FIRST='B · 게임 선택　/　Esc';
// The window of the question and its two buttons, as much of them as the page uses.
function stand(document){
 const button=()=>({focus(){document.activeElement=this},addEventListener(type,fn){this[type]=fn}});
 return {askTitle:{},askNote:{},askStay:button(),askGo:button(),
  ask:{open:false,marks:null,classList:{toggle(name,on){assert.equal(name,'pad');this.marks=on}},addEventListener(type,fn){this[type]=fn},showModal(){assert(!this.open);this.open=true},close(){assert(this.open);this.open=false}}}
}
function hub(){
 const calls=[],stored={},document={activeElement:null,hasFocus:()=>box.focus},notes=stand(document),el=id=>notes[id]??={textContent:'',title:''};
 const box={calls,stored,book:{tagName:'BUTTON'},active:null,selection:2,pad:false,dirty:false,old:[],focus:true,statsKeys:false,statsPad:false,device:null,
  item:i=>box.games[i]??={swap:false},games:{},rows,read:key=>stored[key]??null,get:el,
  window:{addEventListener(type,fn,capture){assert.equal(type,'keydown');assert.equal(capture,true);box.keydown=fn}},
  desk:{key:()=>box.statsKeys,padKey:()=>box.statsPad},
  backKey:()=>calls.push('game key'),arrow:d=>calls.push('arrow '+d),openGame:(i,fromPad=false)=>calls.push('open '+i+(fromPad?' by pad':'')),toMenu:sure=>calls.push(sure?'menu at once':'menu'),
  stick:{lock(){box.locked=true},read:(b,axes,t,action)=>action?0:b[LEFT]?1:b[RIGHT]?2:b[UP]?3:b[DOWN]?4:0},
  navigator:{getGamepads:()=>box.device?[box.device]:[]},document};
 vm.runInNewContext(question+watch+input+';this.state={get open(){return asking.open},get marks(){return asking.classList.marks}}',box);
 let t=0;
 // One key. Returns what came of it and whether the browser was kept from it.
 const event=(code,more)=>({code,target:box.book,repeat:false,metaKey:false,ctrlKey:false,altKey:false,isComposing:false,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},stopPropagation(){},...more});
 box.key=(code,more={})=>{const e=event(code,more);calls.length=0;box.keydown(e);return [calls.join(),e.defaultPrevented]};
 box.inner=(code,more={})=>{const e=event(code,more);calls.length=0;box.sideKey(e);return [calls.join(),e.defaultPrevented]};
 // One reading of the pad with these buttons down, and as many as fill a time. What came of all of them.
 box.read16=(...down)=>{box.device=down[0]===null?null:device(...down);calls.length=0;box.poll(t+=16);if(box.active?.side)box.sideState();return calls.join()};
 box.hold=(ms,...down)=>{const out=[];for(let i=0;i<ms/16;i++){const c=box.read16(...down);if(c)out.push(c)}return out.join()};
 // One of our games is open. first: it is on its first screen; over: a window is open on top; takes: B would take something back.
 box.enter=(i,first=true,over=false)=>{
  const page={scrTitle:{hidden:!first},ov:{hidden:!over},takes:false};
  box.active={side:sides[i],contentDocument:{getElementById:id=>page[id]},contentWindow:{focus(){calls.push('game')}},stepBack:()=>!page.ov.hidden||page.takes};box.sideState();return page
 };
 box.note=()=>notes.padBackNote?.textContent??'';
 box.lit=()=>document.activeElement===notes.askGo?'go':document.activeElement===notes.askStay?'stay':'';
 box.el=el;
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
 // Inside a deck − goes back and the rest is the deck's, B among them however long it is held.
 h.active={};for(const b of [A,B,X,Y,PLUS]){assert.equal(h.hold(1000,b),'');h.read16()}assert.equal(h.read16(MINUS),'menu');h.read16();
}
{
 // One of ours on its first screen: Esc and B lead back, the bar says so. Under a window they are the game's.
 const h=hub(),page=h.enter(108);
 assert.equal(h.note(),FIRST);
 same(h.key('Escape'),['menu',true]);same(h.inner('Escape'),['menu',true],'with the keys in the game');
 same(h.inner('Escape',{repeat:true}),['',false]);same(h.inner('KeyM'),['',false]);same(h.key('Digit1'),['',false]);
 h.read16();assert.equal(h.read16(B),'menu');assert.equal(h.hold(1000,B),'','held');h.read16();
 for(const b of [A,X,Y,MINUS,PLUS]){assert.equal(h.read16(b),'','button '+b);h.read16()}
 // A and B exchanged in that game, and only there.
 h.stored[sides[109].key]={aBelow:true};assert.equal(h.read16(B),'menu');h.read16();
 h.stored[sides[108].key]={aBelow:true};assert.equal(h.read16(B),'');h.read16();assert.equal(h.read16(A),'menu');h.read16();h.stored[sides[108].key]={};
 // A window over the first screen. The press that closes it does not leave the game as well, whichever page reads it first.
 page.ov.hidden=false;h.read16();assert.equal(h.note(),HOLD);
 same(h.inner('Escape'),['',false]);assert.equal(h.read16(B),'');page.ov.hidden=true;assert.equal(h.read16(B),'','the game closed it after');h.read16();assert.equal(h.read16(B),'menu');h.read16();
 page.ov.hidden=false;h.read16();page.ov.hidden=true;assert.equal(h.read16(B),'','the game closed it before');assert.equal(h.read16(B),'');h.read16();assert.equal(h.read16(B),'menu');h.read16();
}
{
 // A play. B leads out of it when the game would take nothing back; Esc stays the game's. The bar says which it is, to a pad.
 const h=hub(),page=h.enter(108,false);
 assert.equal(h.note(),'','nobody holds a pad');h.read16();assert.equal(h.note(),OUT);
 same(h.key('Escape'),['',false]);same(h.inner('Escape'),['',false]);
 assert.equal(h.read16(B),'menu');h.read16();for(const b of [A,X,Y,MINUS,PLUS]){assert.equal(h.hold(1000,b),'');h.read16()}
 // With a pick to let go of, B is the game's, whichever page reads it first.
 page.takes=true;h.read16();assert.equal(h.note(),HOLD);
 assert.equal(h.read16(B),'');page.takes=false;assert.equal(h.read16(B),'');h.read16();assert.equal(h.note(),OUT);
 page.takes=true;h.read16();page.takes=false;assert.equal(h.read16(B),'','the game let go before');h.read16();assert.equal(h.read16(B),'menu');h.read16();
 // Held down it leads out all the same: after 0.7 s, once, and not by adding up short presses or the time of another button.
 page.takes=true;h.read16();
 assert.equal(h.hold(660,B),'');assert.equal(h.hold(100,B),'menu');assert.equal(h.hold(2000,B),'','once');h.read16();
 for(let i=0;i<4;i++){assert.equal(h.hold(400,B),'');h.read16()}
 assert.equal(h.hold(2000,A),'');assert.equal(h.hold(660,A,B),'','from its own press on');assert.equal(h.hold(100,A,B),'menu');h.read16();
 h.stored[sides[108].key]={aBelow:true};assert.equal(h.hold(2000,B),'');h.read16();assert.equal(h.hold(800,A),'menu');h.read16();h.stored[sides[108].key]={};
 // A press from before the game was opened is not one in it.
 const late=hub();late.read16();late.read16(B);late.enter(108,false).takes=true;assert.equal(late.hold(2000,B),'');
 page.scrTitle.hidden=page.takes=false;h.read16();assert.equal(h.note(),FIRST);
 // A page kept by the browser from before the games told what B takes back: its first screen as before, and holding.
 page.scrTitle.hidden=true;delete h.active.stepBack;h.read16();assert.equal(h.read16(B),'');h.read16();assert.equal(h.hold(800,B),'menu');h.read16();
 page.scrTitle.hidden=false;h.read16();assert.equal(h.read16(B),'menu');h.read16();
 // A page that cannot be looked into (opened from the disk) leaves the bar and holding B as the ways back.
 h.active={side:sides[108],get contentDocument(){throw Error('closed')}};h.sideState();same(h.key('Escape'),['',false]);h.read16();assert.equal(h.read16(B),'');h.read16();assert.equal(h.hold(800,B),'menu');h.read16();
}
{
 // The pulses: M and − lead back from anywhere but a field being typed in, and nothing is asked. B does when no pulse is
 // on, and is asked about like the others. Held down it may be the trigger, so holding does nothing.
 const h=hub(),page=h.enter(106,false);
 assert.equal(h.note(),'B · 게임 선택　/　M · −');
 same(h.inner('KeyM'),['menu at once',true]);same(h.key('KeyM'),['menu at once',true]);same(h.inner('Escape'),['',false]);
 for(const tagName of ['INPUT','SELECT','TEXTAREA'])same(h.inner('KeyM',{target:{tagName}}),['',false]);
 for(const mod of ['metaKey','ctrlKey','altKey','isComposing','repeat'])same(h.inner('KeyM',{[mod]:true}),['',false],mod);
 h.read16();assert.equal(h.read16(B),'menu');h.read16();assert.equal(h.read16(A),'');h.read16();assert.equal(h.read16(MINUS),'menu at once');h.read16();
 page.takes=true;h.read16();assert.equal(h.note(),'M　/　패드 −');assert.equal(h.hold(2000,B),'');h.read16();assert.equal(h.read16(MINUS),'menu at once');
}
{
 // The question. A takes the lit button, which is the way out, B goes on with the game; the other buttons do nothing.
 const h=hub(),page=h.enter(108,false),up=()=>{h.read16();h.calls.length=0;h.locked=false;h.ask('갈까요?','까닭');assert(h.state.open&&h.active.asking&&h.locked);assert.equal(h.lit(),'go')};
 page.takes=true;h.read16();
 up();assert.equal(h.el('askTitle').textContent,'갈까요?');assert.equal(h.el('askNote').textContent,'까닭');assert.equal(h.state.marks,true);
 h.ask('두 번','');assert.equal(h.el('askTitle').textContent,'갈까요?','one at a time');
 h.hold(300);for(const b of [X,Y,4,5,6,7,MINUS,PLUS,10,16]){assert.equal(h.hold(100,b),'');h.read16();assert(h.state.open)}
 assert.equal(h.read16(A),'menu at once');assert(!h.state.open);h.read16();
 up();h.hold(300);assert.equal(h.read16(B),'game');assert(!h.state.open);
 // The game reads no pad until the button is let go, and the same press does nothing here either.
 assert.equal(h.active.asking,true);assert.equal(h.hold(2000,B),'');assert.equal(h.active.asking,true);h.read16();assert.equal(h.active.asking,false);
 // For a quarter of a second nothing counts, nor does the button that brought the question up.
 up();assert.equal(h.hold(200,B),'');h.read16();assert.equal(h.read16(A),'');assert(h.state.open);h.hold(200);assert.equal(h.read16(A),'menu at once');h.read16();
 up();assert.equal(h.hold(2000,A),'','held from before');h.read16();assert(h.state.open);assert.equal(h.read16(B),'game');h.read16();
 // The directions choose a button.
 up();h.hold(300);h.read16(LEFT);assert.equal(h.lit(),'stay');h.read16();h.read16(RIGHT);assert.equal(h.lit(),'go');h.read16();h.read16(UP);assert.equal(h.lit(),'stay');h.read16();h.read16(DOWN);assert.equal(h.lit(),'go');h.read16();h.read16(LEFT);h.read16();
 assert.equal(h.read16(A),'game','A on the button that stays');assert(!h.state.open);h.read16();
 // Where A and B are exchanged, in one of ours and in a deck.
 h.stored[sides[108].key]={aBelow:true};up();h.hold(300);assert.equal(h.read16(A),'game');h.read16();up();h.hold(300);assert.equal(h.read16(B),'menu at once');h.read16();h.stored[sides[108].key]={};
 h.active={raidUI:{state:()=>({swap:true}),controller(){assert(!h.state.open,'the deck reads no pad now')}},contentWindow:{focus(){h.calls.push('game')}}};up();h.hold(300);assert.equal(h.read16(A),'game');h.read16();
 // By hand, and by the browser's own way of closing a window.
 h.enter(108,false);up();h.el('askGo').click();assert.equal(h.calls.join(),'menu at once');
 up();h.el('askStay').click();assert.equal(h.calls.join(),'game');let kept=false;up();h.el('ask').cancel({preventDefault(){kept=true}});assert(kept&&!h.state.open);assert.equal(h.calls.join(),'game');
 // Keys: Esc stays, the arrows choose, Enter and Space are the buttons' own unless they repeat. The game's keys are off.
 up();same(h.key('KeyM'),['',false]);for(const code of ['Enter','Space'])same([h.key(code),h.key(code,{repeat:true})],[['',false],['',true]]);
 same(h.key('ArrowLeft'),['',true]);assert.equal(h.lit(),'stay');same(h.key('ArrowDown'),['',true]);assert.equal(h.lit(),'go');same(h.key('ArrowUp'),['',true]);assert.equal(h.lit(),'stay');same(h.key('ArrowRight'),['',true]);assert.equal(h.lit(),'go');
 same(h.key('Escape',{repeat:true}),['',true]);assert(h.state.open);same(h.key('Escape'),['game',true]);assert(!h.state.open);
 // Without a pad there are no marks, and the game goes on at once.
 h.read16(null);h.calls.length=0;h.ask('갈까요?','');assert.equal(h.state.marks,false);h.el('askStay').click();assert.equal(h.active.asking,false);
 // On the first screen there is nothing to ask about.
 h.active=null;h.ask('갈까요?','');assert(!h.state.open);
}

// Leaving, and the browser's Back.
const leave=between('function toMenu(sure=false){\n',"get('back').addEventListener('click',()=>toMenu(freely()));"),steps=between('function deeper(){','// Put a game under the bar');
function way(){
 const log=[],stack=[null],document={title:'',activeElement:null},notes=stand(document);let at=0;
 const box={log,active:null,selection:0,asked:0,later:[],pad:false,menu:{hidden:false},players:{hidden:true},home:'home',nightKey:'n',books,sides,shown,read:()=>null,get:id=>notes[id],
  stick:{lock(){},read:()=>0},desk:{report(){}},records(){},fit(){},select(i,focus){box.selection=i;log.push('on '+i+(focus?'':' unfocused'))},document,
  confirm(text){box.asked++;return box.answered},setTimeout(fn,ms){box.later.push([fn,ms])},
  // Two pages of history at most are this page's own; the null under them is where the player came from.
  history:{get state(){return stack[at]??null},pushState(s){stack.splice(++at,9,s)},back(){log.push('back');box.press()}},
  window:{addEventListener(type,fn){assert.equal(type,'popstate');box.pop=fn}},
  press(){if(at===0){log.push('left the page');return}at--;box.pop()},depth:()=>at,
  // open: something would be lost; seg: the play as the log has it, null for none.
  frame(i,open,seg={outcome:'',events:[]}){
   const f={side:sides[i],hidden:false,id:'collectionGame',removed:false,ended:[],remove(){f.removed=true}};
   f.ST={open:()=>open,peek:()=>seg,end(how){f.ended.push(how)}};
   f.contentWindow={focus(){log.push('focus')},eval:code=>vm.runInNewContext(code,{ST:f.ST})};
   box.active=f;box.selection=i;box.menu.hidden=true;box.deeper();return f
  },
  deck(refused){
   const f={ended:0,removed:false,remove(){f.removed=true},journal:{end(){f.ended++}},raidUI:{dispose(){}},contentWindow:{focus(){log.push('focus')},document:{getElementById:id=>id==='cv'?{}:null},localStorage:{getItem(){if(refused)throw Error('refused')}}}};
   box.active=f;box.selection=0;box.menu.hidden=true;box.deeper();return f
  }};
 vm.runInNewContext(watch+question+leave+steps+';this.up=()=>asking.open;this.freely=freely',box);
 box.said=()=>notes.askTitle.textContent+' '+notes.askNote.textContent;
 return box
}
{
 // Nothing done yet, or the play is over: no question. The page stays a moment for its last record, out of sight and deaf to the pad.
 for(const seg of [null,{outcome:'',events:[]},{outcome:'clear',events:[1]}]){
  const w=way(),f=w.frame(102,false,seg);w.toMenu();
  assert(!w.up());same(f.ended,[seg?.outcome||'quit']);assert(f.hidden&&f.asking&&!f.id&&!f.removed);assert.equal(w.active,null);assert.equal(w.menu.hidden,false);assert.equal(w.selection,102);
  assert.equal(w.later.length,1);assert(w.later[0][1]>=200&&w.later[0][1]<=1000);w.later[0][0]();assert(f.removed)
 }
 // A play under way is asked about. No goes on with it, yes ends it as given up.
 let w=way(),f=w.frame(108,true);w.toMenu();
 assert(w.up());assert.match(w.said(),/그만두고 .*저장되지 않아요/);assert.equal(w.active,f);assert.equal(f.hidden,false);same(f.ended,[]);
 w.toMenu();assert(w.up(),'asked once');w.answer(false);assert(!w.up());assert.equal(w.active,f);same(f.ended,[]);same(w.log,['focus']);
 w.toMenu();w.answer(true);assert(!w.up());assert.equal(w.active,null);same(f.ended,['quit']);
 // The pulses are asked about only where they are not left on purpose, and their practice counts as far as it went.
 w=way();f=w.frame(106,true);assert.equal(w.freely(),true);w.toMenu(w.freely());assert(!w.up());assert.equal(w.active,null);same(f.ended,['clear']);
 w=way();f=w.frame(106,true);w.toMenu();assert.match(w.said(),/통계에 남아요/);w.answer(true);same(f.ended,['clear']);
 // A page kept by the browser from before ST.open: one answer is something to lose.
 for(const events of [0,2]){w=way();f=w.frame(100,true,{outcome:'',events:Array(events)});delete f.ST.open;w.toMenu();assert.equal(w.up(),events>0)}
 // A page that cannot be looked into goes without a question.
 w=way();f=w.frame(100,true);f.contentWindow.eval=()=>{throw Error('closed')};w.toMenu();assert(!w.up());assert.equal(w.active,null);
 // A deck keeps its run and goes unasked. Where storage is refused the browser asks, unless the player has just said yes.
 w=way();f=w.deck(false);assert.equal(w.freely(),false);w.toMenu();assert.equal(w.asked,0);assert(f.removed&&f.ended===1&&!w.up());
 w=way();f=w.deck(true);w.answered=false;w.toMenu();assert.equal(w.asked,1);assert.equal(w.active,f);w.toMenu(true);assert.equal(w.asked,1);assert.equal(w.active,null);
}
{
 // Back leads to the first screen; from there it leaves the page in one press, however the last game was left.
 let w=way();w.frame(101,false);assert.equal(w.depth(),1);w.press();assert.equal(w.active,null);assert.equal(w.depth(),0);w.press();assert.equal(w.log.at(-1),'left the page');
 w=way();for(const i of [101,102,103]){w.frame(i,false);w.toMenu();assert.equal(w.depth(),1,'the steps do not pile up')}w.press();same(w.log.slice(-2),['back','left the page']);
 // A play that would be lost is asked about. Back once more means to stay, and asks again the next time.
 w=way();const f=w.frame(108,true);
 for(let i=0;i<3;i++){w.press();assert(w.up());assert.equal(w.depth(),1);w.press();assert(!w.up());assert.equal(w.active,f);assert.equal(w.depth(),1)}
 w.press();w.answer(true);assert.equal(w.active,null);assert.equal(w.depth(),1);w.press();same(w.log.slice(-2),['back','left the page']);
 w=way();w.frame(106,true);w.press();assert(!w.up());assert.equal(w.active,null);
}
{
 // The decks: B in a play with nothing to take back brings the question up, with their own word on whether the run is kept.
 const wiring=between('function wireChild(source,i) {','function makeCompanion(');
 assert.equal(wiring.split('leavePlay(').length-1,3,'the five decks with one engine, 정기신혈진액 and 사암패');
 const opening=between('if(!isClassic&&!night)frame.leavePlay=',' frame.title=night?');
 const said=[],frame={},notes={padBackNote:{},back:{}},run=(more)=>{vm.runInNewContext(opening,{isClassic:false,night:false,frame,active:frame,ask:(...a)=>said.push(a.join(' ')),get:id=>notes[id],...more})};
 run();frame.leavePlay(true);frame.leavePlay(false);assert.match(said[0],/이어서 할 수 있어요/);assert.match(said[1],/사라져요/);
 frame.titleChanged(false);assert.equal(notes.padBackNote.textContent,'B · 게임 선택　/　M · −');assert.match(notes.back.title,/B, M/);
 // Where the deck is not wired (?classic=1, 사암야행) B keeps its meaning and the bar says so.
 for(const more of [{isClassic:true},{night:true}]){delete frame.leavePlay;run(more);assert(!frame.leavePlay);frame.titleChanged(false);assert.equal(notes.padBackNote.textContent,'M　/　패드 −');frame.titleChanged(true);assert.equal(notes.padBackNote.textContent,'B · 게임 선택　/　M · −')}
}
// The addresses of the two decks that have no tile.
assert(html.includes("{yeongcheon:3,saam:7}[new URLSearchParams(location.search).get('game')]"));

console.log('one first screen: '+rows.wide.length+' tiles in two orders ('+ours.length+' of our own games); keys, pad, B, the question, leaving, Back; games/ leads here');
