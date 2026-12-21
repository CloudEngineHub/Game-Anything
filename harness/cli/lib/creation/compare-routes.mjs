// Use the host's ordinary replay handles. A pair has no extra history store.
import {hostInputs,hostWorkspace} from './workspace.mjs';

export function routeTool(play){
  const {entry,device,steps,frame,replay}=play.inputSchema.properties;
  const pair=items=>({type:'array',minItems:2,maxItems:2,items});
  return {name:'compare_routes',annotations:play.annotations,
    description:'Compare two input sequences in fresh isolated pages. Optional prefix runs before both branches. Use play_game step format. Supply entry and routes, or repeat the returned replayRequest after editing. Results show observed starting fields, endpoints, elapsed times and errors. Identical observations do not guarantee identical random seeds or hidden state.',
    inputSchema:{type:'object',required:['entry'],properties:{entry,device,frame,prefix:steps,routes:pair(steps),replay:pair(replay)},additionalProperties:false}};
}

function summary(s){
  if(!s||s.observed===false)return null;
  return {ms:s.at,text:s.text?.slice(-480),state:s.state?.slice(-480),
    clipped:!!(s.textTruncated||s.stateTruncated||s.text?.length>480||s.state?.length>480)};
}

export async function compareRoutes(ws,input,book,observer){
  const {entry,device,frame=true,prefix=[],routes,replay,...extra}=input;
  if(typeof entry!=='string'||!entry||typeof frame!=='boolean'||Object.keys(extra).length||
     !Array.isArray(prefix)||Boolean(routes)===Boolean(replay))throw Error('Choose entry and either two routes or two replay handles.');
  const work=hostWorkspace(ws,entry);
  let args,handles=[];
  if(replay){
    if(prefix.length||!Array.isArray(replay)||replay.length!==2)throw Error('Replay the pair without changing its prefix.');
    handles=replay.map(id=>typeof id==='string'&&/^[1-9][0-9]*$/.test(id)?Number(id):id);
    if(handles.some(id=>!(Number.isSafeInteger(id)&&id>0)&&!(typeof id==='string'&&id)))throw Error('Invalid replay handle.');
    args=handles.map(id=>book.resolve({entry,replay:id,device,frame},work));
    if(args[0].device!==args[1].device)throw Error('Use routes for the same device.');
  }else{
    if(!Array.isArray(routes)||routes.length!==2||routes.some(r=>!Array.isArray(r)))throw Error('Supply two arrays of play_game steps.');
    args=routes.map(r=>({entry,device,frame,steps:[...prefix,...r]}));
  }
  const [left,right]=args.map(a=>hostInputs(a.steps));
  let shared=0;
  while(shared<Math.min(left.length,right.length)&&left[shared]===right[shared])shared++;
  if(shared===left.length&&shared===right.length)throw Error('Choose two different routes.');
  const samples=await observer.pair(ws,args);
  const starts=samples.map(s=>s.observations.states[shared]);
  const fields=['text','state','controls','stateSource','stateError','textTruncated','stateTruncated'];
  const observed=starts.every(s=>s&&s.observed!==false);
  const differences=observed?fields.filter(k=>JSON.stringify(starts[0][k])!==JSON.stringify(starts[1][k])):null;
  const rows=samples.map(({observations,image,captures},i)=>{
    const r=book.record(observations,handles[i],work,image,captures);
    const c=handles.length?r.comparison:undefined;
    return {handle:r.sessionId??r.runId,build:r.build,jpeg:r.jpeg,errors:r.errors,
      requested:r.steps.length,completed:Math.max(0,r.states.length-1),start:summary(starts[i]),end:summary(r.states.at(-1)),
      ...(c&&{previous:{build:c.beforeBuild,sameInputs:c.sameInputs,complete:c.completed,
        changedBuild:c.buildChanged,endpoint:c.priorAtSplit,errors:c.priorErrors}})};
  });
  const result={replayRequest:{entry,replay:rows.map(r=>r.handle),frame},device:samples[0].observations.device,
    sharedInputs:shared,observedStartDifferences:differences,matchingBuildDigest:rows[0].build===rows[1].build,
    complete:rows.every(r=>!r.errors.length&&r.requested===r.completed&&r.end),routes:rows};
  return {content:[{type:'text',text:JSON.stringify(result)},...samples.flatMap(({image},i)=>image?
    [{type:'text',text:'Route '+(i+1)+' endpoint'},{type:'image',mimeType:'image/jpeg',data:image}]:[])]};
}
