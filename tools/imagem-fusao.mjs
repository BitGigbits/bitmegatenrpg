// Coloca uma imagem da Catedral das Sombras no app (src/data/assets.json → MT_ASSETS.fusion).
//   node tools/imagem-fusao.mjs chamber3 caminho/da/imagem.png    (câmara da fusão tripla)
//   chaves: chamber (câmara de 2 tubos), chamber3 (3 tubos), circle (4 ou mais), bg (fundo), mido (Mido)
// Prefira WebP (bem menor). Depois: node build.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const [key, file] = process.argv.slice(2);
const KEYS = ['chamber', 'chamber3', 'circle', 'bg', 'mido'];
if (!KEYS.includes(key) || !file) { console.error(`Uso: node tools/imagem-fusao.mjs <${KEYS.join('|')}> <imagem>`); process.exit(1); }
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };
const mime = MIME[path.extname(file).toLowerCase()];
if (!mime) { console.error('Formato não suportado (png, jpg, webp ou gif).'); process.exit(1); }
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'assets.json');
const A = JSON.parse(fs.readFileSync(out, 'utf8'));
A.fusion = A.fusion || {};
A.fusion[key] = `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
fs.writeFileSync(out, JSON.stringify(A));
if (mime !== 'image/webp') console.log('Dica: converta para WebP antes (fica bem menor).');
console.log(`OK: fusion.${key} (${Math.round(fs.statSync(file).size / 1024)} KB). Agora rode: node build.mjs`);
