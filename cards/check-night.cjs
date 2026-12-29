// Run with node cards/check-night.cjs. Exercise the shipped game and journal without a browser.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = require('node:fs').readFileSync(require('node:path').join(__dirname, 'index.html'), 'utf8');
const source = html.match(/id="sourceNight">([^<]+)<\/script>/);
assert(source, 'Missing embedded 사암야행');
const game = new vm.Script(Buffer.from(source[1], 'base64').toString().split('<script>').at(-1).split('</script>')[0]);
const {makeJournal, summarizePlay} = vm.runInNewContext(
  html.slice(html.indexOf('function journalRating('), html.indexOf('function wireStats(')) +
  '\n;({makeJournal, summarizePlay})', {crypto: require('node:crypto').webcrypto}
);
const store = new Map(), segments = new Map(), noop = () => {};
const saveKey = 'saam.night.fox.v1', state = () => JSON.parse(store.get(saveKey));
const stats = () => summarizePlay([...segments.values()]);
const cleared = () => stats().gates.filter(g => g.outcome === 'clear');
const legacy = JSON.stringify({run:{stage:4}, wins:9});
store.set('Saam.rings.1', legacy);
let ms = 0, journal, key, tap, leave;

function boot(motion=false) {
  journal?.end();
  journal = makeJournal(7, {put:s => segments.set(s.key, structuredClone(s))},
    () => ms, () => 1800000000000 + ms, () => true);
  journal.error = e => { throw e };
  // Paint and navigate real menus, discarding only the individual drawing operations.
  const pen = new Proxy({}, {get:() => () => pen});
  const canvas = () => ({style:{}, getContext:() => pen, addEventListener:noop});
  const pad = {id:'mock', index:0, axes:[0,0], buttons:Array.from({length:17}, () => ({pressed:false}))};
  let raf, onKey;
  const scope = {
    frameElement:{journal}, navigator:{getGamepads:() => [pad]}, console,
    localStorage:{getItem:k => store.get(k) ?? null, setItem:(k,v) => store.set(k,v)},
    performance:{now:() => ms}, requestAnimationFrame:f => {raf=f},
    addEventListener:(k,f) => {if(k==='keydown')onKey=f}, matchMedia:() => ({matches:!motion}),
    Path2D:function(){return pen}, getComputedStyle:() => ({}),
    document:{body:{clientWidth:1440,clientHeight:850}, createElement:canvas,
      hasFocus:() => true, getElementById:canvas, addEventListener:noop}
  };
  scope.window = scope;
  game.runInNewContext(scope, {timeout:5000});
  function tick(){ms+=800;raf(ms);journal.pulse()}
  tick();
  key = (code, wait=true) => {onKey({code,preventDefault:noop});if(wait)tick()};
  leave = () => scope.frameElement.finishNight();
  tap = n => {pad.buttons[n].pressed=true;tick();pad.buttons[n].pressed=false;tick()};
}

boot();
const start = state().current.route[0].fuel;
key('KeyG'); key('Escape'); key('KeyM'); // M belongs to the parent.
tap(3); assert(state().current.flipped); tap(3);
tap(1); assert.equal(state().current.route.length, 2);
tap(0); assert.equal(state().current.route.length, 1);
assert.equal(state().current.route[0].fuel, start);
key('Enter');
const first = state().current.route;
assert.equal(first.length, 2);
const beforeResume = stats().hands.length;
assert.equal(beforeResume, 2);
assert(stats().gates[0].events.some(e => e.kind==='undo'));
boot();
assert.deepEqual(state().current.route, first);
assert.equal(stats().hands.length, beforeResume);
assert.equal(stats().gates.length,1);

for (let n=1; n<=12; n++) {
  assert.equal(state().index, n-1);
  const roofs = state().current.layout.ids.length;
  for (let i=state().current.route.length; i<roofs; i++) {
    key('KeyF'); key('Enter');
    assert.equal(state().current.route.length, i+1, 'Guide failed on stage '+n);
  }
  assert.equal(state().best[n-1], roofs-2);
  assert.equal(cleared().length, n);
  const gate = cleared().at(-1);
  assert(gate.extra && gate.unit==='구슬' && gate.n===n);
  assert.equal(gate.points, roofs-2, 'Count collected orbs, excluding undone jumps');
  if (n===1) {
    const hands = stats().hands.length;
    boot();
    assert.equal(cleared().length, 1);
    assert.equal(stats().hands.length, hands);
    key('Escape'); key('Escape'); // Map should return to the win menu.
  }
  if(n<12)key('Enter');
}
assert.equal(Object.keys(state().seen).length, 47);
assert.equal(store.get('Saam.rings.1'), legacy);
assert(!stats().runs.some(r => !r.extra && r.status==='완주'));
for (const h of stats().hands) {
  assert(Array.isArray(h.cards) && Array.isArray(h.chosen));
  assert(h.used.every(k => h.possible.includes(k)));
  assert.equal(h.possible.length, h.used.length+h.unused.length);
}

// A legacy ninth gate must still count once alongside all twelve night stages.
journal.end();
const old = makeJournal(7,{put:s => segments.set(s.key,structuredClone(s))},()=>ms,()=>ms+1800000000000,()=>true);
const run={};
old.open(run,{n:9,last:true,mode:'원정',slot:'Saam.rings.1'},()=> 'play','new');
old.log('hand',{possible:[],cards:[],chosen:[]},run,'clear');
old.end();
assert.equal(stats().runs.filter(r => !r.extra && r.status==='완주').length,1);
assert.equal(cleared().filter(g => g.extra).length,12);
// Returning to the launcher during a jump must settle that jump exactly once.
store.delete(saveKey);
boot(true);
key('KeyV'); tap(2);
assert.equal(state().current.revealed.length,1);
const previous = stats().hands.length;
key('Enter',false);
assert.equal(state().current.route.length,1);
assert(leave());
assert.equal(state().current.route.length,2);
const fog = state().current;
assert(fog.runMist && stats().runs[0].mode.includes('안개길'));
boot();
assert.deepEqual(state().current.layout, fog.layout);
assert.equal(stats().hands.length,previous+1);
assert.equal(state().current.route.length,2);
const assisted = stats().hands.at(-1);
assert(assisted.hint && !assisted.blind);
key('Enter');
const unassisted = stats().hands.at(-1);
assert(unassisted.blind && !unassisted.hint);
console.log('사암야행 OK · 12 stages · 47 formations · controls, resume, undo, mixed journal');
// Real collection bootstrap and event handlers, with in-memory substitutes for DOM elements.
function launcher(search='') {
  const ids={}, handlers={}, saved=new Map([['Saam.rings.1',legacy]]);
  const pen=new Proxy({}, {get:()=>()=>pen});
  let frame=null;
  const el=()=>({
    parentElement:{classList:{toggle:noop}},style:{},classList:{toggle:noop,add:noop,remove:noop},setAttribute:noop,
    events:{},getContext:()=>pen,focus:noop,addEventListener(k,f){this.events[k]=f},
    // Of the markup that the page writes: its buttons, each with the game it opens.
    set innerHTML(text){this.children=(text.match(/<button[^>]*>/g)||[]).map(tag=>Object.assign(el(),{dataset:{game:/ data-game="(\d+)"/.exec(tag)?.[1]}}))},
    children:[],dataset:{},lastChild:{before:noop},isConnected:true,getClientRects:()=>[1],scrollIntoView:noop,
    querySelectorAll(){return this.children},insertBefore:noop,appendChild(f){frame=f;f.events.load?.()},remove(){frame=null},
    contentWindow:{document:{getElementById:()=>null},localStorage:{getItem:()=>null},addEventListener:noop,focus:noop}
  });
  const get=id=>ids[id]??=el();
  for(const [,id,data] of html.matchAll(/id="(source\w+)">([^<]+)<\/script>/g))get(id).textContent=data;
  const env={document:{getElementById:get,querySelectorAll:()=>[],createElement:el,addEventListener:noop,hasFocus:()=>true},
    URLSearchParams,TextDecoder,atob,Image:function(){},location:{search},requestAnimationFrame:noop,
    performance:{now:()=>1},localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},
    matchMedia:()=>({matches:true}),innerWidth:1280,innerHeight:800,devicePixelRatio:1,
    console,addEventListener:(k,f)=>handlers[k]=f,navigator:{getGamepads:()=>[]}};
  env.window=env;
  vm.runInNewContext(html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')),env,{timeout:5000});
  return {get,frame:()=>frame,press:code=>handlers.keydown({code,preventDefault:noop,stopPropagation:noop})};
}
// The first screen has no card for this deck: its address opens it. The other six are the first on the pages 1 to 6.
const hub=launcher('?game=saam');
assert(html.includes('id="mahjongLink" href="./saam-mahjong.html"'));
assert.equal(hub.get('mahjongLink').hidden,false);
assert(hub.frame()?.night && !hub.frame().raidUI && hub.frame().journal);
assert(hub.frame().srcdoc.includes(saveKey));
hub.get('nightSwitch').events.click();
assert.equal(hub.get('mahjongLink').hidden,false);
assert(hub.frame().raidUI && hub.frame().srcdoc.includes('Saam.rings.1'));
hub.press('KeyO');assert(hub.frame().night);
hub.press('KeyM');assert(!hub.frame());
for(let i=1;i<=6;i++) {
  hub.press('Digit'+i);assert(!hub.frame());hub.press('Enter');
  assert.equal(hub.get('mahjongLink').hidden,true);
  assert(hub.frame().raidUI && hub.frame().journal && hub.get('nightSwitch').hidden);
  hub.press('KeyM');
}
// 영천패 has no card either.
const spring=launcher('?game=yeongcheon');
assert.equal(spring.get('mahjongLink').hidden,true);
assert(spring.frame().raidUI && spring.frame().journal && spring.get('nightSwitch').hidden && spring.frame().srcdoc.includes('Yeongcheon.spring.1'));
spring.press('KeyM');assert(!spring.frame());
const classic=launcher('?classic=1&game=saam');
assert.equal(classic.get('mahjongLink').hidden,true);
const leaving = launcher('?game=saam');
let landed=0;
leaving.frame().finishNight=()=>{landed++;return true};
leaving.get('mahjongLink').events.click({preventDefault(){throw Error('Navigation blocked')}});
assert.equal(landed,1);
assert.equal(leaving.frame(),null);
assert(!classic.frame().night && !classic.frame().raidUI && !classic.frame().journal);
console.log('Launcher OK · by address, classic, switch, return and seven other games');

// A pre-launch mode choice is not a new play. Switching after a jump changes
// visibility, not the run's original mode or difficulty, even across reloads.
for (const fogFirst of [false,true]) {
  journal.end();
  segments.clear();
  store.delete(saveKey);
  boot();
  for(let k=0;k<(fogFirst?3:4);k++)key('KeyV');
  assert.equal(stats().runs.length,0,'Mode preview should not log a game');
  key('KeyF');key('Enter');
  const id=state().current._playLog.id;
  const selectedMode=fogFirst?'사암야행 · 안개길':'사암야행 · 달빛길';
  assert.equal(stats().runs.length,1);
  assert.equal(stats().runs[0].mode,selectedMode);
  const rating=stats().gates[0].rating;
  key('KeyV');assert(leave());boot();
  assert.equal(state().current._playLog.id,id);
  const places=state().current.layout.ids.length;
  for(let j=2;j<places;j++){key('KeyF');key('Enter')}
  const saved=[...segments.values()];
  assert(saved.length>=2 && saved.every(s=>s.mode===selectedMode && s.rating===rating && s.id===id));
  assert.equal(stats().runs.length,1);
  assert.equal(cleared().length,1);
  assert.equal(cleared()[0].points,places-2);
  assert.equal(state().best[0],places-2);
  assert(!state().night[0]);
  assert.equal(store.get('Saam.rings.1'),legacy);
}
console.log('Mode selection and mid-run visibility changes OK · both directions');

// A flip and help without a landing must not record a new game.
journal.end();segments.clear();store.delete(saveKey);
boot();
key('Space');key('KeyV');key('KeyF');key('KeyV');
assert(leave());boot();
assert.equal(stats().runs.length,0);
key('KeyF');assert(leave());boot();
assert.equal(stats().runs.length,0);
key('Enter');
assert.equal(stats().runs.length,1);
assert(stats().hands[0].hint);
assert.equal(stats().gates[0].hints,1);
const playedId=state().current._playLog.id;
key('KeyZ');assert(leave());boot();
assert.equal(stats().gates[0].points,0);
key('KeyV');
assert.equal(state().current.rewind,1);
assert.equal(state().current._playLog.id,playedId);
key('KeyF');key('Enter');
assert.equal(stats().runs.length,1);
assert.equal(stats().runs[0].mode,'사암야행 · 달빛길');
assert.equal(stats().gates[0].points,1);
assert.equal(stats().hands.length,2);
assert.equal(stats().gates[0].hints,2);
assert.equal(store.get('Saam.rings.1'),legacy);
console.log('Preview, hint recovery and visibility after full rewind OK');

// A preview may be days older than the first landing. The period filter uses
// the date the play counts, even after a second resume or a full rewind.
journal.end();segments.clear();store.delete(saveKey);
boot();key('KeyV');key('KeyF');assert(leave());
ms+=8*86400000;
boot();
assert.equal(stats().runs.length,0);
const landingTime=1800000000000+ms;
key('Enter');
assert.equal(stats().runs[0].since,landingTime);
assert.equal(state().current._playLog.since,landingTime);
assert.equal(stats().gates[0].hints,1);
assert(leave());ms+=86400000;boot();
key('KeyZ');key('KeyF');key('Enter');
assert.equal(stats().runs.length,1);
assert([...segments.values()].every(s=>s.since===landingTime));
assert.equal(stats().gates[0].points,1);
console.log('Period filter uses first landing across days and resumes OK');

// Keep the two CSV start dates aligned when the preview remains open overnight.
journal.end();segments.clear();store.delete(saveKey);
boot();key('Space');key('KeyF');
ms+=86400000;
journal.pulse();
assert.equal(stats().runs.length,0);
const nextDay=1800000000000+ms;
key('Enter');
assert.equal(stats().runs[0].since,nextDay);
assert.equal(stats().gates[0].start,nextDay);
assert(leave());boot();
assert.equal(stats().gates[0].start,nextDay);
assert.equal(stats().runs.length,1);
console.log('Overnight preview and gate start match the first landing OK');
