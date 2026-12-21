#!/usr/bin/env node
// Install the Game-Anything skills and instructions into a workspace for every supported coding agent.
//   node scripts/install-skills.mjs <workspace>
// scripts/install.sh installs the package first and then runs this from the installed package.
// Skills are copied, never linked: some hosts drop skills whose real path leaves their skill folder.
// Copies this script made are refreshed on reinstall; files and folders the workspace already owns are kept.
import {
  cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, mkdtempSync, rmSync, writeFileSync,
} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerGameHost} from './register-game-host.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOSTS } from '../harness/cli/lib/hosts.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const COPY_MARK = '.ga-copied-skill';
/** The skill folders the supported hosts read, e.g. .agents/skills, .claude/skills, .codebuddy/skills. */
export const SKILL_FOLDERS = [...new Set(HOSTS.map((entry) => entry.skills))];
const LINK = /(\]\()([^)\s#]+)(#[^)\s]*)?\)/g;

const isLink = (file) => { try { return lstatSync(file).isSymbolicLink(); } catch { return false; } };
const sameFolder = (a, b) => { try { return realpathSync(a) === realpathSync(b); } catch { return false; } };

// Node 20.10 lacks Dirent.parentPath, so walk by hand.
const markdownFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const file = path.join(dir, entry.name);
  if (entry.isDirectory()) return markdownFiles(file);
  return entry.isFile() && entry.name.endsWith('.md') ? [file] : [];
});

/**
 * Rewrites relative links in a copied Markdown file so the ones leaving modes/guided/skills still reach the package.
 *
 * Args:
 *   text: File contents.
 *   source: Absolute path of the original file.
 *   copy: Absolute path of the copy.
 *   skills: Absolute path of the package's modes/guided/skills folder.
 */
export function rewriteLinks(text, source, copy, skills) {
  return text.replace(LINK, (whole, open, href, anchor = '') => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('/')) return whole;
    const target = path.resolve(path.dirname(source), href);
    const inside = path.relative(skills, target);
    if (!inside.startsWith('..') && !path.isAbsolute(inside)) return whole;
    return `${open}${path.relative(path.dirname(copy), target).split(path.sep).join('/')}${anchor})`;
  });
}

function sameTree(source,target,root=true){
  const files=readdirSync(source);
  if(files.length+(root?1:0)!==readdirSync(target).length)return false;
  return files.every(name=>{
    const a=path.join(source,name),b=path.join(target,name);
    const st=lstatSync(b,{throwIfNoEntry:false});
    if(!st)return false;
    if(lstatSync(a).isDirectory())return st.isDirectory()&&sameTree(a,b,false);
    return st.isFile()&&st.size===lstatSync(a).size&&readFileSync(a).equals(readFileSync(b));
  });
}

/** Copies every package skill folder into dest, refreshing earlier copies and replacing earlier installer links. */
export function copySkills(pkg, dest, log = console.log, mode = 'auto') {
  if (isLink(dest) || isLink(path.dirname(dest))) { log(`kept existing skill directory: ${dest}`); return; }
  const skills = path.join(pkg, 'modes', 'guided', 'skills');
  mkdirSync(dest, { recursive: true });
  const direct = mode === 'auto';
  const studio = path.join(pkg,'integrations/skills');
  const names = direct ? readdirSync(studio) : readdirSync(skills);
  const managedLink=(file,name)=>sameFolder(file,path.join(skills,name)) ||
    (name==='ga-start' && sameFolder(file,path.join(pkg,'modes/native')));
  let backup;
  function archive(file,name) {
    backup??=mkdtempSync(path.join(path.dirname(dest),'ga-retired-'));
    renameSync(file,path.join(backup,name));
  }
  if (direct) {
    for (const entry of readdirSync(dest,{withFileTypes:true})) {
      if (names.includes(entry.name)) continue;
      const old = path.join(dest,entry.name);
      if (entry.isSymbolicLink() ? !managedLink(old,entry.name) : !entry.isDirectory() || !existsSync(path.join(old,COPY_MARK))) continue;
      archive(old,entry.name);
    }

  }
  for (const name of names) {
    const native = mode === 'native';
    if (native && name !== 'ga-start') continue;
    const from = native ? path.join(pkg, 'modes/native') : path.join(direct ? studio : skills, name);
    if (!lstatSync(from).isDirectory()) continue;
    const to = path.join(dest, name);
    const link = isLink(to);
    if (link || existsSync(to)) {
      if (!(link ? sameFolder(to, from) || managedLink(to,name) : existsSync(path.join(to, COPY_MARK)))) { log(`kept existing skill: ${to}`); continue; }
      // Legacy markers carry no baseline. An edited copy may contain original work.
      if(!link) {
        if(direct && lstatSync(path.join(to,COPY_MARK)).isFile() && readFileSync(path.join(to,COPY_MARK),'utf8')==='direct\n' && sameTree(from,to))continue;
        archive(to,name);
      }else rmSync(to, { recursive: true, force: true });
    }
    if (native) {
      mkdirSync(to);
      const skill = readFileSync(path.join(from, 'SKILL.md'), 'utf8').replace('name: ga-native', 'name: ga-start');
      writeFileSync(path.join(to, 'SKILL.md'), skill);
      cpSync(path.join(from, 'workflow.md'), path.join(to, 'workflow.md'));
      cpSync(path.join(from, 'skills'), path.join(to, 'skills'), {recursive:true});
    } else cpSync(from, to, { recursive: true });
    if (!direct) for (const file of markdownFiles(to)) {
      const text = readFileSync(file, 'utf8');
      const next = rewriteLinks(text, path.join(from, path.relative(to, file)), file, native ? from : skills);
      if (next !== text) writeFileSync(file, next);
    }
    writeFileSync(path.join(to, COPY_MARK), direct ? 'direct\n' : native ? 'native\n' : 'Copied by the Game-Anything installer; refreshed on reinstall.\n');
  }
  if(backup)log('Archived previous skills in '+backup);
  log(`skill setup complete in ${dest}`);
}

const legacyInstructions=mode=>`Use Game-Anything in ${mode} mode. Run npx --no-install ga start <dir> "<request>" --mode ${mode}. Read node_modules/game-anything/modes/${mode}/SKILL.md. Resume with npx --no-install ga next <dir>.\n`;

function writeInstructions(workspace, name, text, log) {
  const dest = path.join(workspace, name);
  const stat=lstatSync(dest,{throwIfNoEntry:false});
  if (name==='AGENTS.md' && stat?.isFile() && stat.nlink===1) {
    const prior=readFileSync(dest,'utf8');
    const hash=createHash('sha256').update(prior).digest('hex');
    if ([legacyInstructions('native'),legacyInstructions('guided'),readFileSync(path.join(ROOT,'integrations/instructions.md'),'utf8')].includes(prior) ||
        ['37eea20b26df4a18cb2401634c4b0b2d0161a37411c139d3f16adf413ba87633','21689e77c0c6e5e902a38be24abfe5dbfbcae806097ae92ccff3a9b907642680','0b13d48aa7526d750401bd19437fd3cbcc5b456cd07b1cd13ddf8c0f93bd089e'].includes(hash)) {
      writeFileSync(dest,text); return;
    }
  }
  if (existsSync(dest) || isLink(dest)) { log(`kept existing instructions: ${dest}`); return; }
  writeFileSync(dest, text);
  log(`wrote ${dest}`);
}

/** Writes AGENTS.md, the one-line files that import it, and the skill copies for every host. */
export function installSkills(workspace, { pkg = ROOT, log = console.log, mode = 'auto' } = {}) {
  if (!['auto', 'native', 'guided'].includes(mode)) throw new Error('Unknown creation mode');
  if(mode==='auto')registerGameHost(path.resolve(workspace),pkg,log);
  const instructions = mode === 'auto' ? readFileSync(path.join(pkg, 'integrations/instructions.md'), 'utf8')
    : legacyInstructions(mode);
  writeInstructions(workspace, 'AGENTS.md', instructions, log);
  for (const entry of HOSTS) {
    if (entry.importLine) writeInstructions(workspace, entry.instructions, `${entry.importLine}\n`, log);
  }
  for (const folder of SKILL_FOLDERS) copySkills(pkg, path.join(workspace, folder), log, mode);
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [workspace, mode, ...extra] = process.argv.slice(2);
  if (!workspace || extra.length || (mode && !['native', 'guided', 'auto'].includes(mode))) {
    console.error('usage: install-skills.mjs <workspace> [auto|native|guided] (it installs for every supported coding agent)');
    process.exitCode = 2;
  } else installSkills(path.resolve(workspace), { mode });
}
