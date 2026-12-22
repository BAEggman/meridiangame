// Run with: node cards/check-home.cjs
// The first screen of the hub leads to the games made apart from the decks (../games/), and their list leads back.
//  - The link stands on the first screen and names the games of the list, in the list's order.
//  - Key G and pad Y (the left one of the four) follow the link, on the first screen only: not inside a deck and not
//    over the statistics. What the first screen did before is as it was.
//  - On the list, pad B goes back to the hub when it is let go. A button still held on arrival is read by the hub as a
//    press of its own, and in a deck with A and B exchanged the lower button opens that deck.
// The handlers are the ones in the two pages, cut out and run with stand-ins around them. Time moves a frame (16 ms)
// with every reading of the pad.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8'),list=fs.readFileSync(path.join(__dirname,'../games/index.html'),'utf8');
const same=(a,b,why)=>assert.equal(JSON.stringify(a),JSON.stringify(b),why);
const device=(...down)=>({index:0,id:'stand-in',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))});
const A=1,B=0,Y=2,MINUS=8,LEFT=14,RIGHT=15,UP=12,DOWN=13;

// The link: one, on the first screen, to a page that is there. Its tooltip names the list's games in the list's order.
const menu=html.slice(html.indexOf('<main id="menu"'),html.indexOf('</main>'));
const tag=menu.match(/<a id="otherGames"[^>]*>/)?.[0],link={href:tag?.match(/ href="([^"]+)"/)?.[1],title:tag?.match(/ title="([^"]+)"/)?.[1]};
assert(tag,'the link is on the first screen');
assert.equal(html.split('id="otherGames"').length,2);
assert.equal(link.href,'../games/');
assert(fs.existsSync(path.join(__dirname,link.href,'index.html')));
assert(html.includes('#otherGames{position:absolute;'));
const games=Array.from(list.matchAll(/<a class="game" href="([^"]+)"[^>]*>.*?<span class="name">([^<]+)<\/span>/g),m=>({href:m[1],name:m[2]}));
assert(games.length>=7);
assert.equal(link.title,games.map(g=>g.name).join(' · '),'the link names the games of the list');
for(const g of games)assert(fs.existsSync(path.join(__dirname,'../games',g.href,'index.html')),g.href);
const home=list.match(/<a id="home" href="([^"]+)">/);
assert.equal(home?.[1],'../cards/');

// The hub's first screen: its key handler and its reading of the pad.
const cut=html.slice(html.indexOf("const otherGames=get('otherGames');"),html.indexOf('function tick(t){'));
assert(cut.includes("window.addEventListener('keydown',e=>{")&&cut.includes('function poll(t){'));
function hub(){
 const calls=[];
 const box={calls,link:{click(){calls.push('games')}},book:{},active:null,selection:2,pad:false,dirty:false,old:[],focus:true,statsKeys:false,statsPad:false,device:null,
  books:Array.from({length:8},()=>({swap:false})),
  get:id=>{assert.equal(id,'otherGames');return box.link},
  window:{addEventListener(type,fn,capture){assert.equal(type,'keydown');assert.equal(capture,true);box.keydown=fn}},
  desk:{key:()=>box.statsKeys,padKey:()=>box.statsPad},
  backKey:()=>calls.push('game key'),arrow:d=>calls.push('arrow '+d),openGame:(i,fromPad=false)=>calls.push('open '+i+(fromPad?' by pad':'')),toMenu:()=>calls.push('menu'),
  stick:{lock(){},read:(b,axes,t,action)=>action?0:b[LEFT]?1:b[RIGHT]?2:b[UP]?3:b[DOWN]?4:0},
  navigator:{getGamepads:()=>box.device?[box.device]:[]},document:{hasFocus:()=>box.focus}};
 vm.runInNewContext(cut,box);
 let t=0;
 // One key. Returns what the first screen did and whether it kept the key from the browser.
 box.key=(code,more={})=>{
  const e={code,target:box.book,repeat:false,metaKey:false,ctrlKey:false,altKey:false,isComposing:false,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},...more};
  calls.length=0;box.keydown(e);return [calls.join(),e.defaultPrevented]
 };
 // One reading of the pad with these buttons down.
 box.read=(...down)=>{box.device=down[0]===null?null:device(...down);calls.length=0;box.poll(t+=16);return calls.join()};
 return box
}
{
 // Keys. G follows the link from anywhere on the first screen; the browser does not get the key.
 let h=hub();
 same(h.key('KeyG'),['games',true]);
 same(h.key('KeyG',{target:h.link}),['games',true]);
 same(h.key('KeyG',{repeat:true}),['',false],'a held G is one press');
 for(const mod of ['metaKey','ctrlKey','altKey','isComposing'])same(h.key('KeyG',{[mod]:true}),['',false],mod);
 // On the link itself Enter is left to the browser, which follows it; Space follows it too. Neither opens the chosen deck.
 same(h.key('Enter',{target:h.link}),['',false]);
 same(h.key('NumpadEnter',{target:h.link}),['',false]);
 same(h.key('Space',{target:h.link}),['games',true]);
 same(h.key('Space',{target:h.link,repeat:true}),['',true]);
 // Elsewhere the first screen is as it was.
 for(const code of ['Enter','Space','NumpadEnter'])same(h.key(code),['open 2',true],code);
 same(h.key('Enter',{repeat:true}),['',false]);
 ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].forEach((code,j)=>{same(h.key(code),['arrow '+(j+1),true]);same(h.key(code,{target:h.link}),['arrow '+(j+1),true],'from the link back to the books')});
 for(let n=1;n<=8;n++){same(h.key('Digit'+n),['open '+(n-1),true]);same(h.key('Numpad'+n),['open '+(n-1),true])}
 for(const code of ['Digit9','Digit0','KeyY','KeyH','KeyI','KeyM'])same(h.key(code),['',false],code);
 // Over the statistics the key is theirs. Inside a deck it is the game's.
 h.statsKeys=true;same(h.key('KeyG'),['',false]);h.statsKeys=false;
 h.active={};same(h.key('KeyG'),['game key',false]);same(h.key('Space',{target:h.link}),['game key',false]);h.active=null;
 same(h.key('KeyG'),['games',true]);
}
{
 // Pad. Y follows the link once for a press.
 let h=hub();
 assert.equal(h.read(),'');
 assert.equal(h.read(Y),'games');assert.equal(h.read(Y),'','held');assert.equal(h.read(),'');assert.equal(h.read(Y),'games','pressed again');
 // The first press on a pad the page has not seen yet counts, as it does for A.
 h=hub();assert.equal(h.read(Y),'games');
 h=hub();assert.equal(h.read(A),'open 2 by pad');
 // A opens the chosen deck as before, the lower button where A and B are exchanged. With Y in the same reading the deck wins.
 h=hub();h.read();
 assert.equal(h.read(A),'open 2 by pad');h.read();
 assert.equal(h.read(B),'');h.read();
 assert.equal(h.read(A,Y),'open 2 by pad');h.read();
 h.books[2].swap=true;
 assert.equal(h.read(B),'open 2 by pad');h.read();assert.equal(h.read(A),'');h.read();assert.equal(h.read(Y),'games');h.read();
 h.books[2].swap=false;
 // The direction buttons move as before; with Y in the same reading the link wins.
 [LEFT,RIGHT,UP,DOWN].forEach((b,j)=>{assert.equal(h.read(b),'arrow '+(j+1));h.read()});
 assert.equal(h.read(Y,RIGHT),'games');h.read();
 // The other buttons do nothing on the first screen.
 for(const b of [3,4,5,6,7,MINUS,9,10,16]){assert.equal(h.read(b),'','button '+b);h.read()}
 // Inside a deck Y is the game's; − still goes back.
 h.active={};
 assert.equal(h.read(Y),'');h.read();assert.equal(h.read(MINUS),'menu');h.read();
 h.active=null;
 // Over the statistics the pad is theirs, and a Y held while they close is not a new press.
 h.statsPad=true;assert.equal(h.read(Y),'');
 h.statsPad=false;assert.equal(h.read(Y),'');h.read();assert.equal(h.read(Y),'games');h.read();
 // Away from the window nothing is read, and a Y held on the way back is not a new press.
 h.focus=false;assert.equal(h.read(Y),'');
 h.focus=true;assert.equal(h.read(Y),'');h.read();assert.equal(h.read(Y),'games');h.read();
 // Another pad takes over with Y down: not a press either.
 h.device=device(Y);h.device.id='another';h.calls.length=0;h.poll(1e4);assert.equal(h.calls.join(),'');
 // Unplugged and back.
 h.read(null);assert.equal(h.pad,false);assert.equal(h.read(),'');assert.equal(h.pad,true);assert.equal(h.read(Y),'games');
}

// The list of the games: the pad's cursor, A, and B back to the hub.
const script=list.slice(list.lastIndexOf('<script>')+8,list.lastIndexOf('</script>'));
function listPage(){
 const calls=[],frames=[];
 const links=games.map(g=>({classList:{on:false,toggle(name,on){assert.equal(name,'padc');this.on=on}},scrollIntoView(){},click(){calls.push(g.href)}}));
 const note={textContent:''};
 const box={calls,note,device:null,
  navigator:{getGamepads:()=>box.device?[box.device]:[]},
  document:{querySelectorAll(q){assert.equal(q,'a.game');return links},getElementById:id=>({pad:note,home:{click(){calls.push('hub')}}})[id]},
  requestAnimationFrame(fn){frames.push(fn)}};
 vm.runInNewContext(script,box);
 let t=0;
 box.read=(...down)=>{box.device=down[0]===null?null:device(...down);calls.length=0;const next=frames.shift();assert(next,'the list keeps reading the pad');next(t+=16);return calls.join()};
 box.at=()=>links.findIndex(l=>l.classList.on);
 return box
}
{
 // B goes back when it is let go, once.
 let p=listPage();
 assert.equal(p.read(),'');assert.equal(p.at(),0);
 assert.match(p.note.textContent,/A\(오른쪽 단추\)로 열어/);assert.match(p.note.textContent,/B\(아래 단추\)는 한의카드로/);
 assert.equal(p.read(B),'','pressed: not yet');assert.equal(p.read(B),'','held: not yet');
 assert.equal(p.read(),'hub','let go');assert.equal(p.read(),'');
 assert.equal(p.read(B),'');assert.equal(p.read(),'hub','and again');
 // A button held on arrival is not a press of the list's own: neither B when it is let go, nor A.
 p=listPage();
 assert.equal(p.read(B),'');assert.equal(p.read(B),'');assert.equal(p.read(),'');assert.equal(p.read(),'');
 p=listPage();
 assert.equal(p.read(A),'');assert.equal(p.read(A),'');assert.equal(p.read(),'');
 // The pad goes away with B down and comes back without it: nothing.
 p=listPage();
 p.read();assert.equal(p.read(B),'');assert.equal(p.read(null),'');assert.equal(p.read(),'');assert.equal(p.read(),'');
 // The cursor and A are as they were: down and right go on, up and left go back, round the ends, and A opens the game under the cursor.
 p=listPage();
 p.read();
 assert.equal(p.read(DOWN),'');assert.equal(p.at(),1);p.read();
 assert.equal(p.read(A),games[1].href);assert.equal(p.read(A),'','held');assert.equal(p.read(),'','let go: A is not a way back');
 assert.equal(p.read(UP),'');assert.equal(p.at(),0);p.read();
 assert.equal(p.read(LEFT),'');assert.equal(p.at(),games.length-1);p.read();
 assert.equal(p.read(A),games.at(-1).href);assert.equal(p.read(),'');
 assert.equal(p.read(RIGHT),'');assert.equal(p.at(),0);p.read();
 // B and A in one reading: A opens at once, B waits to be let go.
 assert.equal(p.read(A,B),games[0].href);assert.equal(p.read(B),'');assert.equal(p.read(),'hub');
}

console.log('first screen to games/ by the link, key G and pad Y ('+games.length+' games named); list back to cards/ by its link and pad B when let go');
