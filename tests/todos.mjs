// Roda todos os testes: os rápidos (regras, só Node: *.unit.mjs) e os do navegador (*.test.mjs), vários ao mesmo tempo.
//   node tests/todos.mjs            → tudo (em paralelo)
//   node tests/todos.mjs --rapido   → só as regras (segundos)
//   node tests/todos.mjs --jobs 1   → um de cada vez (ou TESTS_JOBS=1)
// Cada teste do navegador abre o próprio Edge/Chrome sem janela, com perfil e porta próprios: dá para rodar lado a lado.
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const fast = process.argv.includes('--rapido');
const argJobs = process.argv[process.argv.indexOf('--jobs') + 1];
const JOBS = Math.max(1, Number(process.argv.includes('--jobs') ? argJobs : process.env.TESTS_JOBS) || Math.min(4, Math.max(1, Math.floor(os.cpus().length / 2))));
const pick = ext => fs.readdirSync(DIR).filter(f => f.endsWith(ext)).sort();
const files = [...pick('.unit.mjs'), ...(fast ? [] : pick('.test.mjs'))];
// os maiores primeiro: o mais demorado não fica sozinho no fim
const queue = files.slice().sort((a, b) => fs.statSync(path.join(DIR, b)).size - fs.statSync(path.join(DIR, a)).size);

const run = f => new Promise(res => {
  const t = Date.now(); let out = '';
  const p = spawn(process.execPath, [path.join(DIR, f)], { stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  p.on('close', status => res({ f, status, out, s: Math.round((Date.now() - t) / 1000) }));
});
const t0 = Date.now(); const results = [];
await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
  while (queue.length) {
    const r = await run(queue.shift()); results.push(r);
    if (!process.env.GITHUB_ACTIONS) process.stdout.write(`${r.status === 0 ? '.' : 'F'}`);
  }
}));
if (!process.env.GITHUB_ACTIONS) process.stdout.write('\n');

let bad = 0; const lines = [];
for (const { f, status, out, s } of results.sort((a, b) => files.indexOf(a.f) - files.indexOf(b.f))) {
  const sums = out.split('\n').filter(l => /: \d+ ok, \d+ falha/.test(l));
  const fails = out.split('\n').filter(l => /^\s+✘/.test(l) || /^\s+→/.test(l));
  // no GitHub Actions a falha vira anotação (aparece na página da execução e na API, sem precisar abrir o log)
  if (status !== 0 && process.env.GITHUB_ACTIONS) {
    const why = (fails.length ? fails : out.trim().split('\n').slice(-6)).map(l => l.trim()).join(' | ').replace(/[\r\n%]/g, ' ').slice(0, 900);
    console.log(`::error title=${f}::${why}`);
  }
  if (status !== 0) { bad++; lines.push(`✘ ${f}`, ...fails.map(l => '   ' + l.trim()), ...(sums.length ? [] : out.trim().split('\n').slice(-8).map(l => '   ' + l))); }
  sums.forEach(x => lines.push(`${status === 0 ? '✔ ' : '  '}${x.trim()} (${s} s)`));
}
console.log(lines.join('\n'));
console.log(`\n${files.length} arquivo(s) em ${Math.round((Date.now() - t0) / 1000)} s com ${JOBS} ao mesmo tempo · ${bad ? bad + ' com falha' : 'tudo ok'}`);
// nada dos testes fica no Temp: a pasta dos perfis sai inteira no fim da bateria
const root = path.join(os.tmpdir(), 'bw-tests');
for (let i = 0; i < 20 && fs.existsSync(root); i++) { try { fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 }); } catch { await new Promise(r => setTimeout(r, 500)); } }
console.log(fs.existsSync(root) ? `AVISO: sobrou ${root}` : 'Temp limpo: nenhum perfil de teste ficou para trás.');
process.exitCode = bad ? 1 : 0;
