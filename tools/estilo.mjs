// Regra de estilo do código (src/js): linha com até 160 caracteres e função com até 60 linhas.
// O código antigo ainda tem exceções: elas ficam anotadas em tools/estilo-base.json e não podem piorar
// (mais linhas longas no arquivo, função nova grande ou função grande crescendo). Arquivo novo nasce limpo.
//   node tools/estilo.mjs              → confere (o build também roda isto)
//   node tools/estilo.mjs --nova-base  → grava a situação atual como base (use depois de MELHORAR o código)
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JS = path.join(ROOT, 'src', 'js');
const BASE = path.join(ROOT, 'tools', 'estilo-base.json');
export const MAX_LINE = 160, MAX_FN = 60;

const START = /^(?:async\s+)?function\s+([\w$]+)|^(?:const|let)\s+([\w$]+)\s*=.*=>\s*\{\s*$|^ACT(?:\[['"]([^'"]+)['"]\]|\.([\w$]+))\s*=.*\{\s*$/;
// funções de topo: começam na coluna 0 e acabam na primeira linha que começa com "}" na coluna 0
function functionsOf(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(START); if (!m) continue;
    const name = m[1] || m[2] || `ACT.${m[3] || m[4]}`;
    if (/\}\s*;?\s*$/.test(lines[i]) && !/\{\s*$/.test(lines[i])) { out.push({ name, len: 1, at: i + 1 }); continue; }
    let j = i + 1; while (j < lines.length && !/^\}/.test(lines[j])) j++;
    out.push({ name, len: j - i + 1, at: i + 1 }); i = j;
  }
  return out;
}
function files(dir, pre = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name), pre + e.name + '/')
    : e.name.endsWith('.js') ? [pre + e.name] : []);
}
export function measure(dir = JS) {
  const out = {};
  for (const f of files(dir)) {
    const lines = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/);
    const long = lines.map((l, i) => ({ n: i + 1, len: [...l].length })).filter(x => x.len > MAX_LINE);
    const big = functionsOf(lines).filter(x => x.len > MAX_FN);
    out[f] = { long, big };
  }
  return out;
}
// compara com a base; devolve a lista de problemas (vazia = ok)
export function checkStyle() {
  const now = measure(); const base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {}; const bad = [];
  for (const [f, m] of Object.entries(now)) {
    const b = base[f] || { long: 0, big: {} };
    if (m.long.length > b.long) bad.push(`${f}: ${m.long.length} linha(s) com mais de ${MAX_LINE} caracteres (o limite deste arquivo é ${b.long}); `
      + `veja as linhas ${m.long.slice(-5).map(x => x.n).join(', ')}`);
    for (const fn of m.big) {
      const was = b.big[fn.name];
      if (was === undefined) bad.push(`${f}:${fn.at} função ${fn.name} com ${fn.len} linhas (máximo ${MAX_FN}): divida em funções menores`);
      else if (fn.len > was) bad.push(`${f}:${fn.at} função ${fn.name} cresceu de ${was} para ${fn.len} linhas (já passava de ${MAX_FN}: não pode crescer)`);
    }
  }
  return bad;
}
export function writeBase(dir = JS) {
  const now = measure(dir); const base = {};
  for (const [f, m] of Object.entries(now)) {
    if (!m.long.length && !m.big.length) continue;
    base[f] = { long: m.long.length, big: Object.fromEntries(m.big.map(x => [x.name, x.len])) };
  }
  fs.writeFileSync(BASE, JSON.stringify(base, null, 1) + '\n');
  return base;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--nova-base')) {
    const i = process.argv.indexOf('--de'); const b = writeBase(i > 0 ? path.resolve(process.argv[i + 1]) : JS); const n = Object.values(b);
    console.log(`Base gravada: ${n.reduce((s, x) => s + x.long, 0)} linhas longas e ${n.reduce((s, x) => s + Object.keys(x.big).length, 0)} funções grandes em ${n.length} arquivos.`);
  } else {
    const bad = checkStyle(); bad.forEach(b => console.log('✘ ' + b));
    const now = Object.values(measure());
    console.log(`${bad.length ? 'Estilo com problemas' : 'Estilo ok'} · ainda restam ${now.reduce((s, x) => s + x.long.length, 0)} linhas longas e ${now.reduce((s, x) => s + x.big.length, 0)} funções grandes do código antigo.`);
    process.exitCode = bad.length ? 1 : 0;
  }
}
