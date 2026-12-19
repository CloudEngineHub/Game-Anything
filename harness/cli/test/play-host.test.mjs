import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,mkdirSync,rmSync,symlinkSync,writeFileSync,linkSync} from 'node:fs';
import {observe} from '../lib/creation/play-host.mjs';
import {validChord} from '../lib/creation/chords.mjs';
import {execFileSync} from 'node:child_process';

function sample(t) {
  const base=mkdtempSync(path.join(tmpdir(),'ga-observe-'));
  t.after(()=>rmSync(base,{recursive:true,force:true}));
  const dir=path.join(base,'ws');
  mkdirSync(dir);
  return {dir,base};
}

test('local game observer refuses paths outside the scene and links',async t=>{
  const {dir,base}=sample(t);
  writeFileSync(path.join(base,'other.html'),'do not read');
  symlinkSync(path.join(base,'other.html'),path.join(dir,'symlink.html'));
  linkSync(path.join(base,'other.html'),path.join(dir,'hardlink.html'));
  for(const entry of ['../other.html','symlink.html','hardlink.html','/other.html','https://elsewhere.invalid/index.html','.config/a.html','node_modules/example.html'])
    await assert.rejects(observe(dir,{entry,steps:[]}));
  await assert.rejects(observe(dir,{entry:'game.html',steps:Array(33).fill(5)}),/32/);
});

test('local game observer plays a new desktop or phone scene and reads actual input state',async t=>{
  const {dir}=sample(t);
  writeFileSync(path.join(dir,'index.html'),`<meta name="viewport" content="width=device-width"><button id="move">Go</button>
    <script src="./motion.js"></script>`);
  writeFileSync(path.join(dir,'motion.js'),`document.querySelector('#move').onpointerdown=e=>{
    e.target.textContent=e.pointerType+' '+window.innerWidth;
  };`);
  for(const [device,result] of [['desktop','mouse 1100'],['phone','touch 390']]){
    const {observations:r,image}=await observe(dir,{entry:'index.html',device,steps:['#move'],frame:true});
    assert.deepEqual(r.errors,[]);
    assert.deepEqual(r.states.map(x=>x.text),['Go',result]);
    assert.equal(Buffer.from(image,'base64').readUInt16BE(0),0xffd8);
  }
});

test('chords validate bounds and observer rejects invalid inputs before launching a browser',async t=>{
  const {dir}=sample(t);
  for(const keys of [[],['a','a'],Array(7).fill('a'),['\n'],[1],['a'.repeat(41)]])assert.equal(validChord(keys),false);
  assert.equal(validChord(['Control','ArrowRight']),true);
  const invalid=[{keys:[]},{keys:['a','a']},{keys:['a'],hold:5001},{key:'a',hold:-1},
    {keys:['Control','ArrowRight'],wait:100},{key:'a',point:[20,20]},
    {drag:[[0,0]]},{drag:[[0,0],[1200,20]]},{drag:[[0,0],[20,20]],duration:5001},
    {point:[NaN,10]},{capture:'yes'}];
  for(const step of invalid)await assert.rejects(observe(dir,{entry:'index.html',steps:[step]}));
  await assert.rejects(observe(dir,{entry:'index.html',steps:Array(5).fill({capture:true})}),/4 intermediate/);
});

test('observer holds simultaneous keys, releases them, drags continuously and captures intermediate frames',async t=>{
  const {dir}=sample(t);
  writeFileSync(path.join(dir,'index.html'),`<meta name="viewport" content="width=device-width">
    <body style="margin:0;background:#faf0dc"><div id="pad" style="width:300px;height:200px;touch-action:none">Ready</div>
    <script>
      const keys=new Set(),sample={paired:0,active:0,events:[],touched:false};
      const pad=document.querySelector('#pad');
      onkeydown=e=>{keys.add(e.code);if(e.ctrlKey&&e.code==='ArrowRight')sample.paired++};
      onkeyup=e=>{keys.delete(e.code);sample.active=keys.size};
      pad.onpointerdown=e=>{sample.events.push('down');sample.touched=e.pointerType==='touch';pad.setPointerCapture(e.pointerId)};
      pad.onpointermove=e=>{if(e.buttons){sample.events.push('move');pad.style.background='#b7d7be'}};
      pad.onpointerup=e=>{sample.events.push('up');pad.textContent='Moved '+e.clientX;pad.style.background='#d4b5a5'};
      window.__GA__={state:()=>sample};
    </script>`);
  for(const device of ['desktop','phone']) {
    const {observations:r,captures,image}=await observe(dir,{entry:'index.html',device,steps:[
      {keys:['Control','ArrowRight'],hold:160,capture:true},
      {drag:[[30,40],[80,50],[150,70]],duration:160,capture:true},
      {capture:true},{key:'Control+ArrowRight'},
    ],frame:true});
    assert.deepEqual(r.errors,[]);
    assert.deepEqual(r.states.map(s=>s.step),[-1,0,1,2,3]);
    const states=r.states.map(s=>JSON.parse(s.state));
    assert.equal(states[1].paired,1);
    assert.equal(states[1].active,0);
    assert.equal(states[2].events[0],'down');
    assert.equal(states[2].events.at(-1),'up');
    assert.ok(states[2].events.includes('move'));
    assert.ok(states[2].events.filter(event=>event==='move').length>2);
    assert.equal(states[2].touched,device==='phone');
    assert.equal(states[4].paired,2);
    assert.equal(states[4].active,0);
    assert.equal(r.states[1].stateSource,'__GA__.state');
    assert.deepEqual(captures.map(s=>s.step),[0,1,2]);
    assert.notEqual(captures[0].jpeg,captures[1].jpeg);
    for(const shot of [...captures,{image}])assert.equal(Buffer.from(shot.image,'base64').readUInt16BE(0),0xffd8);
  }
});

test('observer bounds visible and explicitly published state output while retaining truncation flags',async t=>{
  const {dir}=sample(t);
  writeFileSync(path.join(dir,'index.html'),`<body>${'visible '.repeat(1200)}
    <script type="application/json" data-ga-state>{"large":"${'s'.repeat(5000)}"}</script>
    <script>window.__GA__={state:()=>{throw Error('Prefer the explicit JSON publisher')}}</script>`);
  const {observations:r}=await observe(dir,{entry:'index.html',steps:Array(32).fill(0)});
  assert.equal(r.states.length,33);
  assert.ok(r.states.every(s=>s.textTruncated&&s.stateTruncated&&s.stateSource==='data-ga-state'));
  assert.ok(r.states.reduce((n,s)=>n+s.text.length+s.state.length,0)<=40000);
});

test('observer reads explicit gameState and reports an unreadable state without losing the scene',async t=>{
  const {dir}=sample(t);
  writeFileSync(path.join(dir,'index.html'),`<body>Visible controls<script>
    window.gameState={value:3};
    document.addEventListener('keydown',()=>{window.gameState.self=window.gameState});
    </script>`);
  const {observations:r}=await observe(dir,{entry:'index.html',steps:[{key:'Enter'}]});
  assert.deepEqual(r.errors,[]);
  assert.equal(r.states[0].stateSource,'gameState');
  assert.deepEqual(JSON.parse(r.states[0].state),{value:3});
  assert.match(r.states[1].stateError,/circular/i);
  assert.equal(r.states[1].state,undefined);
  assert.equal(r.states[1].text,'Visible controls');
});

test('stdio returns labelled intermediate and final images',async t=>{
  const {dir}=sample(t);
  writeFileSync(path.join(dir,'index.html'),'<body>Workspace copy should not replace the reference');
  const host=new URL('../lib/creation/play-host.mjs',import.meta.url).href;
  const requests=[{jsonrpc:'2.0',id:1,method:'tools/list'},
    {jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'play_game',arguments:{entry:'index.html',steps:[{capture:true}],frame:true}}}];
  const results=execFileSync(process.execPath,['--input-type=module','-e',`import {servePlayHost} from ${JSON.stringify(host)};await servePlayHost(${JSON.stringify(dir)})`],
    {input:requests.map(r=>JSON.stringify(r)).join('\n')+'\n',encoding:'utf8',timeout:60000,maxBuffer:4*1024*1024}).trim().split('\n').map(line=>JSON.parse(line));
  const schema=results[0].result.tools[0].inputSchema;
  assert.equal(schema.oneOf,undefined);
  assert.ok(schema.required.includes('entry'));
  const content=results[1].result.content;
  assert.equal(content.filter(c=>c.type==='image').length,2);
  assert.equal(content[1].text,'Capture after step 0');
  assert.equal(content[3].text,'Final frame');
});

test('the observer loads translations but keeps project records private',async t=>{
  const {dir}=sample(t);
  mkdirSync(path.join(dir,'i18n'));
  writeFileSync(path.join(dir,'i18n/en.json'),'{"start":"Play"}');
  writeFileSync(path.join(dir,'requirements.json'),'{"private":true}');
  writeFileSync(path.join(dir,'index.html'),`<body><script type="module">
    const lang=await (await fetch('./i18n/en.json')).json();
    document.body.textContent=lang.start+' '+(await fetch('./requirements.json')).status;
  </script>`);
  const {observations:r}=await observe(dir,{entry:'index.html',steps:[200]});
  assert.deepEqual(r.errors,[]);
  assert.equal(r.states.at(-1).text,'Play 404');
});
