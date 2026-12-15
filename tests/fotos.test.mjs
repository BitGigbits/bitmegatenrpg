// Fotos: GIF enviado continua GIF (animação preservada), GIF grande é recusado, e o retrato da ficha ficou maior.
//   node build.mjs && node tests/fotos.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · fotos e GIF');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
const GIF = 'R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
await ev(`(() => { const c = newChar(); c.name = 'Foto'; S.chars.push(c); S.activeId = c.id; go('status'); return 1; })()`);
const up = (field, size) => ev(`new Promise(res => { const c = activeChar(); const old = c[${JSON.stringify(field)}];
  const bin = Uint8Array.from(atob('${GIF}'), x => x.charCodeAt(0)); const parts = ${size} ? [bin, new Uint8Array(${size})] : [bin];
  ACT['img-file']({ dataset: { arg: 'char:' + c.id + '|${field}' }, files: [new File(parts, 'a.gif', { type: 'image/gif' })], value: '' });
  setTimeout(() => res({ v: String(c[${JSON.stringify(field)}] || ''), same: c[${JSON.stringify(field)}] === old }), 400); })`);
const a = await up('portrait', 0);
check('GIF do retrato continua GIF', a.v.startsWith('data:image/gif;base64,'), a.v.slice(0, 40));
const t = await up('token', 0);
check('GIF do token continua GIF', t.v.startsWith('data:image/gif;base64,'), t.v.slice(0, 40));
const big = await up('portrait', 2.5 * 1024 * 1024);
check('GIF acima de 2 MB é recusado (o retrato não muda)', big.same);
check('o retrato da ficha ficou maior (150 px)', await ev(`(() => { refresh(); const b = document.querySelector('.hero-img'); return !!b && Math.round(b.getBoundingClientRect().width) === 150; })()`));
await app.finish();
