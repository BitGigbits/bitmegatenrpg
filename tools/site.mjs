// Monta a pasta site/ para o GitHub Pages: o HTML compilado com os dados do mestre (publicar/pacote.json) já dentro.
//   node build.mjs && node tools/site.mjs
// Sem publicar/pacote.json, o site sai com os dados que vêm no programa.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML = path.join(ROOT, 'MegaTen_System.html');
const PACK = path.join(ROOT, 'publicar', 'pacote.json');
const OUT = path.join(ROOT, 'site');
const OPEN = '<script id="mt-pack">', CLOSE = '</script>';

// mesmo formato do HTML dos jogadores (packBuild em src/js/system.js)
export function injectPack(src, pack) {
  const a = src.indexOf(OPEN); const b = a < 0 ? -1 : src.indexOf(CLOSE, a);
  if (a < 0 || b < 0) throw new Error('O HTML não tem o lugar dos dados (script mt-pack).');
  const json = JSON.stringify(pack).replace(/<\/(script)/gi, '<\\/$1').replace(new RegExp('[\\u2028\\u2029]', 'g'), ' ');
  return src.slice(0, a) + OPEN + 'const MT_PACK = ' + json + ';' + src.slice(b);
}

// MT_SITE_VER antes dos dados e do programa; só o site tem (o HTML dos jogadores não confere versão)
export function injectVersion(src, ver) {
  if (!src.includes(OPEN)) throw new Error('O HTML não tem o lugar dos dados (script mt-pack).');
  return src.replace(OPEN, `<script>const MT_SITE_VER = ${JSON.stringify(ver)};</script>` + OPEN);
}

// o arquivo baixado pelo botão BAIXAR DADOS DO SITE: { app, site: true, pack }; fichas nunca vão para o site
export function readSitePack(file) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (j.app !== 'megaten-comp' || !j.site || !j.pack || typeof j.pack !== 'object') throw new Error(`${file} não é um arquivo de dados do site.`);
  const pack = { ...j.pack }; delete pack.chars; delete pack.looseComps;
  return pack;
}

// publicar/pacote.json: o pacote já pronto (como o publicar.mjs grava) ou o arquivo baixado inteiro { app, site, pack }
export function readPackFile(file) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (j && j.site && j.pack) return readSitePack(file);
  if (!j || typeof j !== 'object' || !j.id || !Array.isArray(j.compendium)) throw new Error(`${file} não é um pacote de dados do site.`);
  const pack = { ...j }; delete pack.chars; delete pack.looseComps;
  return pack;
}

function main() {
  if (!fs.existsSync(HTML)) { console.error('Rode "node build.mjs" antes.'); process.exit(1); }
  let html = fs.readFileSync(HTML, 'utf8'); let note = 'sem dados do mestre (publicar/pacote.json não existe)';
  if (fs.existsSync(PACK)) {
    const pack = readPackFile(PACK); html = injectPack(html, pack);
    note = `com os dados do mestre de ${new Date(pack.t).toLocaleString('pt-BR')} (${(pack.compendium || []).length} no compêndio)`;
  }
  // etiqueta da versão (src/js/versao.js): o app compara a dele com versao.json e recarrega se o navegador mostrou a página velha
  const ver = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12);
  html = injectVersion(html, ver);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  fs.writeFileSync(path.join(OUT, 'versao.json'), JSON.stringify({ v: ver, t: new Date().toISOString() }));
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  console.log(`OK: site/index.html ${note} · versão ${ver}.`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
