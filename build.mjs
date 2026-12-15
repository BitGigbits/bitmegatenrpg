// Gera MegaTen_System.html: um único arquivo com fontes, estilos, livro e scripts embutidos.
//   node build.mjs
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'MegaTen_System.html');

const jsOrder = ['data.js', 'core.js', 'ui.js', 'dicefx.js', 'sheet.js', 'levelup.js', 'lineage.js', 'wizard.js', 'demons.js', 'skills.js', 'dice.js', 'combat.js', 'gm.js', 'fusion.js', 'book.js', 'system.js', 'app.js'];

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
if (dup) process.exit(1);

let html = read('index.html')
  .replace('/*{{FONTS}}*/', () => fonts)
  .replace('/*{{CSS}}*/', () => read('styles/comp.css'))
  .replace('/*{{BOOK}}*/null', () => bookJs)
  .replace('/*{{SEED}}*/null', () => seedJs)
  .replace('/*{{ASSETS}}*/null', () => assetsJs)
  .replace('<!--{{JS}}-->', () => scripts.map(s => `<script>/* ${s.f} */\n${s.code}\n</script>`).join('\n'));
fs.writeFileSync(OUT, html);
console.log(`OK: ${path.basename(OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB, ${scripts.length} scripts, ${book.skills.length} habilidades)`);
