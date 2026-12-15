// Roda todos os testes: primeiro os rápidos (regras, só Node: *.unit.mjs), depois os do navegador (*.test.mjs).
//   node tests/todos.mjs            → tudo
//   node tests/todos.mjs --rapido   → só as regras (segundos)
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const fast = process.argv.includes('--rapido');
const pick = ext => fs.readdirSync(DIR).filter(f => f.endsWith(ext)).sort();
const files = [...pick('.unit.mjs'), ...(fast ? [] : pick('.test.mjs'))];
let bad = 0; const t0 = Date.now(); const lines = [];
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(DIR, f)], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const sums = out.split('\n').filter(l => /: \d+ ok, \d+ falha/.test(l));
  const fails = out.split('\n').filter(l => /^\s+✘/.test(l) || /^\s+→/.test(l));
  // no GitHub Actions a falha vira anotação (aparece na página da execução e na API, sem precisar abrir o log)
  if (r.status !== 0 && process.env.GITHUB_ACTIONS) {
    const why = (fails.length ? fails : out.trim().split('\n').slice(-6)).map(l => l.trim()).join(' | ').replace(/[\r\n%]/g, ' ').slice(0, 900);
    console.log(`::error title=${f}::${why}`);
  }
  if (r.status !== 0) { bad++; lines.push(`✘ ${f}`, ...fails.map(l => '   ' + l.trim()), ...(sums.length ? [] : out.trim().split('\n').slice(-8).map(l => '   ' + l))); }
  sums.forEach(s => lines.push((r.status === 0 ? '✔ ' : '  ') + s.trim()));
}
console.log(lines.join('\n'));
console.log(`\n${files.length} arquivo(s) em ${Math.round((Date.now() - t0) / 1000)} s · ${bad ? bad + ' com falha' : 'tudo ok'}`);
process.exitCode = bad ? 1 : 0;
