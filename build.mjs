// Gera MegaTen_System.html: um único arquivo com fontes, estilos, livro e scripts embutidos.
//   node build.mjs
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { checkStyle } from './tools/estilo.mjs';
import { stripComments } from './tools/enxuga.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'MegaTen_System.html');

const jsOrder = ['rules/costs.js', 'rules/effects.js', 'rules/fusion.js', 'rules/levelai.js', 'rules/rest.js', 'rules/combat.js', 'rules/progress.js', 'rules/report.js', 'data.js', 'core.js', 'ui.js', 'store.js', 'autobk.js', 'dicefx.js', 'crescer.js', 'sheet.js', 'print.js', 'levelup.js', 'vantagens.js', 'lineage.js', 'atma.js', 'wizard.js', 'demons.js', 'arcana.js', 'compextra.js', 'skills.js', 'dice.js', 'combat.js', 'maisum.js', 'rest.js', 'cmbatk.js', 'levelai.js', 'cmbfx.js', 'poder.js', 'batbg.js', 'batalha.js', 'btanim.js', 'cmbauto.js', 'cmblin.js', 'cmbnivel.js', 'cmbtalk.js', 'cmbexp.js', 'gm.js', 'fusion.js', 'fuseanim.js', 'fusechart.js', 'mantras.js', 'gerador.js', 'relatorio.js', 'troca.js', 'npcs.js', 'mobile.js', 'radio.js', 'book.js', 'booksearch.js', 'inicio.js', 'system.js', 'modos.js', 'busca.js', 'visual.js', 'versao.js', 'app.js'];

const read = p => fs.readFileSync(path.join(SRC, p), 'utf8');
const font = (name, file) => `@font-face{font-family:'${name}';src:url(data:font/woff2;base64,${fs.readFileSync(path.join(SRC, 'fonts', file)).toString('base64')}) format('woff2');font-display:block;}`;
const fonts = font('PS2P', 'PressStart2P.woff2') + font('VT323', 'VT323.woff2');

const book = JSON.parse(read('data/book.json'));
const bookJs = JSON.stringify(book).replace(/<\/(script)/gi, '<\\/$1').replace(new RegExp('[\\u2028\\u2029]', 'g'), ' ');

const jsonJs = p => JSON.stringify(JSON.parse(read(p))).replace(/<\/(script)/gi, '<\\/$1').replace(new RegExp('[\\u2028\\u2029]', 'g'), ' ');
const seedJs = jsonJs('data/compendium.json'), assetsJs = jsonJs('data/assets.json');

const scripts = jsOrder.map(f => ({ f, code: read('js/' + f) }));
for (const s of scripts) {
  if (/<\/script/i.test(s.code)) { console.error(`ERRO: ${s.f} contém "</script" literal.`); process.exit(1); }
  try { new vm.Script(s.code, { filename: s.f }); } catch (e) { console.error(`ERRO de sintaxe em ${s.f}: ${e.message}`); process.exit(1); }
}
// nomes globais repetidos entre arquivos (todos dividem o mesmo escopo)
const seen = new Map(); let dup = 0;
for (const s of scripts) {
  for (const m of s.code.matchAll(/^(?:function\s+([A-Za-z_$][\w$]*)|(?:const|let|class)\s+([A-Za-z_$][\w$]*))/gm)) {
    const n = m[1] || m[2];
    if (seen.has(n) && seen.get(n) !== s.f) { console.error(`ERRO: "${n}" declarado em ${seen.get(n)} e em ${s.f}.`); dup++; }
    else seen.set(n, s.f);
  }
}
// ações repetidas (ACT['x'] = ...): a segunda apaga a primeira sem aviso
const acts = new Map();
for (const s of scripts) for (const m of s.code.matchAll(/^ACT(?:\['([\w-]+)'\]|\.([A-Za-z_$][\w$]*)) = /gm)) {
  const n = m[1] || m[2]; if (acts.has(n)) { console.error(`ERRO: ação "${n}" definida em ${acts.get(n)} e em ${s.f}.`); dup++; } else acts.set(n, s.f);
}
if (dup) process.exit(1);
// estilo: linhas até 160 caracteres e funções até 60 linhas; o código antigo não pode piorar (tools/estilo.mjs)
const style = checkStyle();
if (style.length) { style.forEach(s => console.error('ERRO de estilo: ' + s)); console.error('(regras em tools/estilo.mjs)'); process.exit(1); }
// todo arquivo de src/js precisa estar na ordem acima (senão some do HTML sem aviso)
const all = fs.readdirSync(path.join(SRC, 'js'), { recursive: true }).map(f => String(f).replace(/\\/g, '/')).filter(f => f.endsWith('.js'));
const missing = all.filter(f => !jsOrder.includes(f));
if (missing.length) { console.error(`ERRO: ${missing.join(', ')} não está em jsOrder (build.mjs).`); process.exit(1); }

// no arquivo final o JS vai sem os comentários de linha inteira (tools/enxuga.mjs confere que nada mais mudou)
let slim = 0; const outJs = scripts.map(s => { const r = stripComments(s.code, s.f); if (!r.ok) console.warn(`aviso: ${s.f} foi com os comentários (o enxugador não teve certeza)`);
  slim += s.code.length - r.code.length; return { f: s.f, code: r.code }; });
let html = read('index.html')
  .replace('/*{{FONTS}}*/', () => fonts)
  .replace('/*{{CSS}}*/', () => read('styles/comp.css'))
  .replace('/*{{BOOK}}*/null', () => bookJs)
  .replace('/*{{SEED}}*/null', () => seedJs)
  .replace('/*{{ASSETS}}*/null', () => assetsJs)
  .replace('<!--{{JS}}-->', () => outJs.map(s => `<script>/* ${s.f} */\n${s.code}\n</script>`).join('\n'));
fs.writeFileSync(OUT, html);
console.log(`OK: ${path.basename(OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB, ${scripts.length} scripts, ${book.skills.length} habilidades; ${(slim / 1024).toFixed(0)} KB de comentários fora)`);
