import {diagnose,summarize} from './incidents.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { build, machine, playOnce, scenario, replayBuild } from '../runtime/runner.mjs';
import { digest, requireThat } from '../project/core/index.mjs';

export function play({ build:spec, route }) {
  const pkg = build(spec,route.scene);
  const frozen = scenario(route);
  const run = playOnce(pkg, frozen);
  return { schema:'ga.play/1', status:run.difference ? 'failed' : 'passed', machine:machine(), route:frozen, ...run };
}

export function reproduce({ report, build:spec, route, reference, seeds=reference?.seeds, attempts=seeds?.length ?? reference?.attempts ?? 2, minimize=false, control, destination }) {
  requireThat(typeof report === 'string' && report.trim(), 'Expected player report');
  if (!route) return { schema:'ga.repro/1', report, status:'unreproduced', attempts:0, failures:0 };
  requireThat(Number.isInteger(attempts) && attempts >= 1 && attempts <= 1000,'Expected 1–1000 attempts');
  const pkg = build(spec,route.scene);
  const frozen = scenario(route,{allowPresenceOnly:true});
  const schedule=seeds ?? Array(attempts).fill(frozen.seed);
  requireThat(Array.isArray(schedule) && schedule.length===attempts &&
    schedule.every(s=>Number.isSafeInteger(s) && s>=-2147483648 && s<=2147483647),'Expected one int32 seed per run');
  const device = machine();
  const fingerprint = digest({ build:pkg.id, frozen, device, seeds:schedule });
  if (reference) requireThat(reference.schema === 'ga.repro/1' && reference.failures > 0 &&
    reference.fingerprint === digest({build:reference.build, frozen, device, ...(reference.seeds && {seeds:reference.seeds})}), 'Baseline route or machine changed',4);
  if (reference?.seeds) requireThat(reference.seeds.every((v,i)=>v===schedule[i]),
    'Replay every baseline seed in order',4);
  function probe(request) {
    try { return playOnce(pkg,request); }
    catch (error) {
      if (!error.incident) throw error;
      return { build:pkg.id, incident:error.incident, analysis:diagnose(error.incident), difference:{kind:error.incident.kind} };
    }
  }
  const runs=schedule.map(seed=>({...probe({...frozen,seed}),seed}));
  const failures = runs.filter(r => r.difference);
  const result = { schema:'ga.repro/1', fingerprint, report, machine:device, build:pkg.id, route:frozen,
    status:failures.length ? 'failed' : reference ? 'passed' : 'unreproduced',
    attempts, seeds:schedule, statistics:summarize(runs), failures:failures.length, runs, baseline:reference?.fingerprint };
  if (!failures.length && reference?.statistics?.intermittent &&
      result.statistics.interval95[1]>=reference.statistics.interval95[0]) result.status='partial';
  const signature = run => run.analysis?.signature ?? digest([run.difference]);
  if (minimize) requireThat(schedule.every(s=>s===frozen.seed),'Minimize a single failing seed at a time');
  if (minimize && attempts > 1 && failures.length === attempts && runs.every(r => signature(r) === signature(runs[0]))) {
    requireThat(control, 'Minimizing needs a passing control build');
    const healthy = build(control,route.scene);
    requireThat(!playOnce(healthy,frozen).difference, 'Control also fails the original route', 5);
    result.control = healthy.id;
    let inputs = frozen.inputs;
    for (let i=inputs.length-1, budget=32; i>=0 && budget-->0; i--) {
      const shorter = inputs.filter((_,j) => j !== i);
      if (inputs[i]?.observe?.length) continue;
      const retry = () => probe({ ...frozen, inputs:shorter });
      try {
        if (playOnce(healthy, { ...frozen, inputs:shorter }).difference) continue;
        if (signature(retry()) === signature(runs[0]) && signature(retry()) === signature(runs[0])) inputs = shorter;
      } catch (error) {
        if (![5,7].includes(error.exit)) throw error;
        (result.skippedReductions ??= []).push({ index:i, reason:error.message });
      }
    }
    result.reducedInputs = inputs;
  }
  if (destination) {
    const dir=fs.realpathSync(destination);
    const rel=path.relative(pkg.root,dir);
    requireThat(rel==='..' || rel.startsWith('..'+path.sep) || path.isAbsolute(rel),'Keep evidence outside the build');
    const folder=fs.mkdtempSync(path.join(dir,'repro-'));
    result.folder=folder;
    const write=(name,data)=>fs.writeFileSync(path.join(folder,name),JSON.stringify(data,null,2),{mode:0o600,flag:'wx'});
    const recorded=replayBuild(pkg);
    write('report.json',result);
    write('replay.json',{build:recorded,route:frozen,report,attempts,seeds:schedule});
    if (result.reducedInputs) write('minimal.json',{build:recorded,report,attempts,
      route:{...frozen,inputs:result.reducedInputs}});
    write('manifest.json',{fingerprint,build:pkg.id,files:pkg.files,command:pkg.command,runner:pkg.runner});
    runs.forEach((run,i)=>{
      if (run.incident) fs.cpSync(run.incident.folder,path.join(folder,'incident-'+i),{recursive:true});
    });
  }
  return result;
}
