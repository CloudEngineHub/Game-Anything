import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { copySkills } from '../../../scripts/install-skills.mjs';

const repo = fileURLToPath(new URL('../../../', import.meta.url));
const links = (file) => [...readFileSync(file, 'utf8').matchAll(/\]\(([^)\s]+)\)/g)]
  .map((match) => match[1].split('#')[0])
  .filter((href) => href && !/^[a-z][a-z0-9+.-]*:/i.test(href))
  .map((href) => path.resolve(path.dirname(file), href));

test('installed craft index reaches its references and shared tools', (t) => {
  const workspace = mkdtempSync(path.join(tmpdir(), 'ga-craft-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const skills = path.join(workspace, '.agents/skills');
  copySkills(repo, skills, () => {});
  const craft = path.join(skills, 'ga-craft');
  const index = path.join(craft, 'SKILL.md');
  const topics = readdirSync(path.join(craft, 'references')).filter((name) => name.endsWith('.md'));
  assert.equal(topics.length, 5);
  const selected = links(index);
  for (const topic of topics) {
    const file = path.join(craft, 'references', topic);
    assert.ok(selected.includes(file), `index does not expose ${topic}`);
  }
  for (const file of [index, ...topics.map((topic) => path.join(craft, 'references', topic))]) {
    for (const target of links(file)) assert.ok(existsSync(target), `broken installed link in ${file} to ${target}`);
  }
  assert.ok(selected.some((target) => target.endsWith(path.join('harness','reuse','COMPONENTS.md'))));
  assert.ok(selected.some((target) => target.endsWith(path.join('ga-interactions','SKILL.md'))));
});
