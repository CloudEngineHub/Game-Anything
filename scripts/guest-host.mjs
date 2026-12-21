// An optional bridge to a trusted host's existing independent-player runner.
// Only the host chooses executables, the brief and the private record directory.
import {spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {join,isAbsolute,sep,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {appendFileSync,constants,copyFileSync,existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,realpathSync,rmSync,renameSync,writeFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {playFolder} from '../harness/cli/lib/creation/workspace.mjs';
import {servePlayerView} from './player-view.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const read=file=>JSON.parse(readFileSync(file,'utf8'));
// A deadline can interrupt a write. Readers only see complete JSON records.
function write(file,data){
  const tmp=file+'.'+randomUUID()+'.tmp';
  try{
    writeFileSync(tmp,JSON.stringify(data),{flag:'wx',mode:0o600});
    renameSync(tmp,file);
  }finally{rmSync(tmp,{force:true});}
}
const digest=files=>sha(JSON.stringify(files));
const alive=pid=>{
  if(!Number.isSafeInteger(pid)||pid<1)return false;
  try{process.kill(pid,0);return true;}catch(error){return error.code==='EPERM';}
};
const jsonLines=file=>{
  if(!existsSync(file))return [];
  return readFileSync(file,'utf8').split('\n').flatMap(line=>{
    try{return line.trim()?[JSON.parse(line)]:[];}catch{return [];}
  });
};
function files(dir,dest){
  const result=Object.create(null);
  let bytes=0,count=0;
  function visit(folder,relative=''){
    if(!lstatSync(folder).isDirectory())throw Error('Game must be a regular directory');
    if(dest)mkdirSync(join(dest,relative),{recursive:true});
    for(const name of readdirSync(folder).sort()){
      if(name.startsWith('.')||name==='node_modules')continue;
      const file=join(folder,name),key=join(relative,name),stat=lstatSync(file);
      if(stat.isDirectory()){visit(file,key);continue;}
      if(!stat.isFile()||stat.nlink!==1)throw Error('Snapshot requires regular files');
      if(++count>4096||(bytes+=stat.size)>64*1024*1024)throw Error('Snapshot exceeds 64 MiB or 4096 files');
      if(dest)copyFileSync(file,join(dest,key),constants.COPYFILE_EXCL);
      result[key]=sha(readFileSync(dest?join(dest,key):file));
    }
  }
  visit(dir);
  if(!result['index.html'])throw Error('Expected game/index.html');
  return result;
}
export function gameVersion(game){return digest(files(game));}
export async function guestView(job){
  let last=0;
  return servePlayerView(join(job,'static'),(row,image)=>{
    const at=Math.max(Date.now(),last+1),file=image?at+'.jpg':null;last=at;
    if(image)writeFileSync(join(job,file),Buffer.from(image,'base64'));
    appendFileSync(join(job,'calls.jsonl'),JSON.stringify({at,...row,file,guestBuild:digest(read(join(job,'files.json')))})+'\n');
  });
}
const player={player:{type:'integer',minimum:1}};
const tool=(name,description,properties={})=>({name,description,inputSchema:{type:'object',properties,additionalProperties:false}});
const tools=[
  tool('fresh_player','Invite a first-time player on a private snapshot of game/index.html. Returns immediately. Feedback arrives alongside later play results or via player_report.'),
  tool('player_report','Inspect the latest or a previous guest’s progress, input, screenshot and report. Optionally wait a few seconds.',{...player,waitSeconds:{type:'integer',minimum:0,maximum:25}}),
  tool('replay_guest','Replay a guest’s exact inputs on current files. Defaults to their latest replayable action. Compare original and current frames.',{...player,attempt:{type:'integer',minimum:1}})
];
const rowsAt=dir=>{
  const file=join(dir,'calls.jsonl');
  return jsonLines(file);
};
const frame=(dir,row)=>{
  if(!row?.file||!/^\d+\.jpg$/.test(row.file))return [];
  const file=join(dir,row.file),stat=lstatSync(file,{throwIfNoEntry:false});
  return stat?.isFile()?[{type:'image',mimeType:'image/jpeg',data:readFileSync(file,'base64')}]:[];
};
const hasAction=row=>row.steps?.slice(0,row.completed).some(x=>x?.point||x?.key||x?.keys||x?.drag);
const reusable=r=>hasAction(r)&&r.frame&&r.replayable!==false&&r.completed===r.steps.length;
const content=(data,images=[])=>({content:[{type:'text',text:JSON.stringify(data)},...images]});
export function guestHost(root,{runner,runnerArgs=[],seconds,brief,records=join(playFolder(root),'guests'),limit=Infinity,deadline=Infinity}){
  if(!isAbsolute(runner)||!lstatSync(runner).isFile())throw Error('Player runner must be an absolute file path');
  const game=join(root,'game');
  mkdirSync(records,{recursive:true,mode:0o700});
  records=realpathSync(records);
  const playable=join(realpathSync(root),'game');
  if(records===playable||records.startsWith(playable+sep))throw Error('Keep private player records outside game/');
  const folder=n=>{
    const dir=join(records,'guest'+n),stat=lstatSync(dir,{throwIfNoEntry:false});
    if(stat&&!stat.isDirectory())throw Error('Invalid guest record');
    return dir;
  };
  const latest=()=>readdirSync(records).reduce((n,s)=>/^guest[1-9]\d*$/.test(s)?Math.max(n,Number(s.slice(5))):n,0);
  let child,active;
  function publish(dir,result){
    if(existsSync(join(dir,'result.json')))return;
    write(join(dir,'result.json'),result);
  }
  function recover(dir){
    if(existsSync(join(dir,'result.json')))return;
    const file=join(dir,'runner.json'),run=existsSync(file)?read(file):null;
    const expired=run?.deadline!==null&&Number.isFinite(run?.deadline)&&Date.now()>=run.deadline;
    // The local child may have exited while stdout/close events are queued.
    // Let its finish handler commit the report before treating it as lost.
    if(!expired&&(active?.dir===dir||run&&alive(run.owner)&&(!run.pid||alive(run.pid))))return;
    publish(dir,{status:expired?'guest_timeout':'guest_interrupted',report:'',
      note:expired?'The player exceeded the host deadline. Read the recorded inputs before deciding what was tested.':
        'The player host or runner ended before delivering a report. Recorded observations remain available.'});
  }
  function invite(){
    const last=latest();
    if(last)recover(folder(last));
    if(last&&!existsSync(join(folder(last),'result.json')))return content({status:'already playing',player:last});
    if(last>=limit||Date.now()>=deadline)return content({status:'no invitation budget'});
    if(seconds)deadline=Math.min(deadline,Date.now()+seconds*1000);
    const player=last+1,dir=folder(player),tmp=dir+'.'+process.pid+'-'+Date.now();
    mkdirSync(tmp,{mode:0o700});
    let original;
    try{
      original=files(game,join(tmp,'static/game'));
      if(digest(files(game))!==digest(original))throw Error('Game changed during snapshot');
      write(join(tmp,'files.json'),original);
      write(join(tmp,'runner.json'),{owner:process.pid,pid:null,started:Date.now(),deadline:Number.isFinite(deadline)?deadline:null});
      renameSync(tmp,dir);
    }catch(error){
      rmSync(tmp,{recursive:true,force:true});
      return content({status:'snapshot_failed',note:'Check game/index.html, regular files and concurrent edits.'});
    }
    const started=Date.now();
    const proc=child=spawn(runner,runnerArgs,{cwd:dir,stdio:['pipe','pipe','ignore']});
    write(join(dir,'runner.json'),{owner:process.pid,pid:proc.pid??null,started,deadline:Number.isFinite(deadline)?deadline:null});
    let text='',ended=false,timer;
    function finish(code,status){
      if(ended)return;
      ended=true;
      const report=text.trim().slice(0,1200);
      clearTimeout(timer);
      publish(dir,{status:status??(code===0&&report?'reported':'guest_error'),seconds:(Date.now()-started)/1000,
        guestBuild:digest(original),report:code===0?report:''});
      if(child===proc){child=undefined;active=undefined;}
    }
    active={proc,finish,dir};
    if(Number.isFinite(deadline)){
      timer=setTimeout(()=>{finish(1,'guest_timeout');proc.kill();},Math.min(2147483647,Math.max(1,deadline-Date.now())));
      timer.unref();
    }
    proc.on('error',()=>finish(1));proc.on('close',code=>finish(code));
    proc.stdout.setEncoding('utf8').on('data',part=>{if(text.length<1400)text+=part;});
    proc.stdin.on('error',()=>{});
    proc.stdin.end(JSON.stringify({brief,command:process.execPath,args:[fileURLToPath(new URL('./game-anything.mjs',import.meta.url)),'player-view',dir],deadline})+'\n');
    return content({status:'invited',player,guestBuild:digest(original),note:'Work may continue. player_report reads the latest feedback.'});
  }
  function info(player){
    const dir=folder(player),rows=rowsAt(dir),file=join(dir,'result.json');
    recover(dir);
    const result=existsSync(file)?read(file):{status:'playing'};
    const withFrame=row=>row.frame&&frame(dir,row).length>0;
    const usable=row=>reusable(row)&&withFrame(row);
    const attempt=rows.findLastIndex(usable)+1,firstAction=rows.findIndex(usable)+1;
    const guestBuild=digest(read(join(dir,'files.json')));
    let authorChanged=null;
    try{authorChanged=digest(files(game))!==guestBuild;}catch{}
    return {player,...result,guestBuild,authorChanged,attempts:rows.length,
      observed:rows.some(withFrame),actionObserved:rows.some(row=>withFrame(row)&&hasAction(row)),
      ...(firstAction&&{firstActionAttempt:firstAction}),
      ...(attempt&&{replay_guest:{player,attempt}}),errors:rows.at(-1)?.errors?.slice(0,2),
      note:'Report delivery and completed inputs do not establish that the author revised or verified this version.'};
  }
  function takeFeedback(){
    // Older players can finish after a new invitation or a host reconnect.
    // Deliver each unseen result as well as the first observed action promptly.
    for(let n=1;n<=latest();n++){
      const dir=folder(n);if(!existsSync(join(dir,'files.json')))continue;
      const data=info(n),file=join(dir,'delivered.jsonl');
      const id=sha(JSON.stringify([data.status,data.attempts,data.report??'']));
      if(!data.attempts&&data.status==='playing'||jsonLines(file).some(row=>row.id===id))continue;
      appendFileSync(file,JSON.stringify({at:Date.now(),id,player:n,guestBuild:data.guestBuild,actionObserved:data.actionObserved})+'\n');
      return JSON.stringify(data);
    }
  }
  async function call(name,args,observe){
    if(name==='fresh_player')return invite();
    const player=args.player??latest();
    if(!Number.isSafeInteger(player)||player<1||player>latest())return content({status:'no such player'});
    const dir=folder(player);
    if(name==='player_report'){
      const end=Math.min(deadline,Date.now()+Math.min(25,Number(args.waitSeconds)||0)*1000);
      while(!existsSync(join(dir,'result.json'))&&Date.now()<end){recover(dir);if(!existsSync(join(dir,'result.json')))await delay(250);}
      const rows=rowsAt(dir),data=info(player);
      // A report should remain readable even during an incomplete edit.
      let authorChanged=null;
      try{authorChanged=digest(files(game))!==data.guestBuild;}catch{}
      return content({...data,authorChanged,
        actions:rows.map(({requestedSteps,requestedCompleted,completed,errors,replayable,status},i)=>
          ({attempt:i+1,requestedSteps,requestedCompleted,completed,errors,replayable,status}))},frame(dir,rows.at(-1)));
    }
    const rows=rowsAt(dir),attempt=args.attempt??info(player).replay_guest?.attempt;
    const row=rows[attempt-1];
    if(!Number.isSafeInteger(attempt)||!row||!reusable(row)||!frame(dir,row).length)return content({status:'no completed replayable action'});
    const currentBuild=digest(files(game)),guestBuild=info(player).guestBuild;
    if(digest(files(join(dir,'static/game')))!==guestBuild||row.guestBuild&&row.guestBuild!==guestBuild)
      return content({status:'snapshot_changed',note:'The recorded player version no longer matches its snapshot. Preserve the record and invite a new player if useful.'});
    const result=await observe({entry:'game/index.html',steps:row.steps,frame:true});
    if(result.isError)return result;
    const after=JSON.parse(result.content[0].text),stableDuringReplay=currentBuild===digest(files(game));
    const out={player,attempt,steps:row.steps,guestBuild,currentBuild,changed:guestBuild!==currentBuild,
      stableDuringReplay,completed:stableDuringReplay&&result.content.some(x=>x.type==='image')&&after.states.at(-1)?.observed!==false&&!after.errors?.length&&(after.receipt?.observedStates??after.states.length)===row.steps.length+1,
      errors:after.errors,originalErrors:row.errors,previousEndpoint:row.endpoint,endpoint:after.states.at(-1)?.text?.slice(-500),replayRequest:after.replayRequest,
      note:'Original then current frame. Compare outcomes before inferring improvement.'};
    const file=join(dir,'recheck-'+Date.now()+'-'+randomUUID()),img=result.content.find(x=>x.type==='image');
    if(img){
      writeFileSync(file+'.jpg',Buffer.from(img.data,'base64'));
      out.frames={original:relative(root,join(dir,row.file)),current:relative(root,file+'.jpg')};
    }
    write(file+'.json',out);
    return content(out,[...frame(dir,row),...(img?[img]:[])]);
  }
  return {tools,takeFeedback,call,latest,info,close(){
    if(active){const {proc,finish}=active;finish(1,'guest_interrupted');proc.kill();}
  }};
}
