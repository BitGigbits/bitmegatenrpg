// Armazenamento: imagens grandes no IndexedDB (no localStorage só "idb:chave"), medidor e aviso de espaço,
// backup e HTML dos jogadores com as imagens inteiras, faxina, e a senha do mestre no pacote.
//   node build.mjs && node tests/armazenamento.test.mjs
import { openApp } from './lib/app.mjs';

const p = await openApp('COMP · armazenamento');
const { ev, check, send, sleep } = p;
// imagem de teste: um PNG de ~40 KB desenhado num canvas (ruído, para não comprimir)
const MAKE_IMG = `(() => { const cv = document.createElement('canvas'); cv.width = cv.height = 120; const x = cv.getContext('2d'); const d = x.createImageData(120, 120);
  for (let i = 0; i < d.data.length; i++) d.data[i] = (i * 7919 + 13) % 251; x.putImageData(d, 0, 0); return cv.toDataURL('image/png'); })()`;
const waitFor = async (js, ms = 4000) => { for (let t = 0; t < ms; t += 100) { if (await ev(js)) return true; await sleep(100); } return false; };

check('IndexedDB aberto ao iniciar (arquivo local)', await ev(`!!IMG.db`));
await ev(`(() => { S.settings.dice = 'off'; const c = newChar(); c.name = 'Retratada'; c.portrait = ${MAKE_IMG}; S.chars.push(c); S.activeId = c.id; saveState(true); return 1; })()`);
const big = await ev(`activeChar().portrait.length`);
check('imagem de teste grande o bastante (> 2 KB)', big > 2048, big);
check('a imagem vai para o IndexedDB e o localStorage guarda só "idb:chave"', await waitFor(`(() => { const raw = localStorage.getItem(STORE_KEY);
  return /"portrait":"idb:[a-z0-9]+"/.test(raw) && !raw.includes(activeChar().portrait.slice(0, 200)); })()`));
check('o que vai para o localStorage encolheu o tamanho da imagem', await ev(`JSON.stringify(S).length - storeStringify(S).length >= activeChar().portrait.length - 64`));

// recarrega: a imagem volta da memória do IndexedDB
const before = await ev(`activeChar().portrait`);
await send('Page.reload'); await sleep(1500);
await waitFor(`typeof MT !== 'undefined' && !!MT.S && document.getElementById('cmdbar').children.length > 0`, 10000);
check('depois de recarregar, o retrato volta inteiro', await ev(`activeChar()?.portrait`) === before);
check('a tela mostra o retrato (não a chave)', await ev(`(() => { go('status'); const i = document.querySelector('#screen .hero-img img'); return !!i && i.src.startsWith('data:image/'); })()`));

// backup e pacote levam a imagem inteira
check('backup (.json) leva a imagem inteira, não a chave', await ev(`(() => { let txt = ''; const o = window.download; window.download = (n, t) => { txt = t; };
  try { ACT['sys-export'](); } finally { window.download = o; } return txt.includes(activeChar().portrait.slice(0, 200)) && !/"idb:/.test(txt); })()`));
check('HTML dos jogadores leva a imagem inteira', await ev(`(() => { const h = packBuild(packData(true)); return h.includes(activeChar().portrait.slice(0, 200)); })()`));

// medidor no MENU
check('MENU mostra ARMAZENAMENTO com porcentagem, imagens à parte e o que mais pesa', await ev(`(() => { go('home'); const w = [...document.querySelectorAll('#screen .win')].find(x => /ARMAZENAMENTO/.test(x.textContent));
  return !!w && /\\d+%/.test(w.querySelector('h2').textContent) && /IndexedDB/.test(w.textContent) && /O QUE MAIS PESA/.test(w.textContent) && w.querySelectorAll('tr').length >= 3; })()`));
check('o que mais pesa conta o tamanho gravado (a ficha com imagem no IndexedDB fica leve)', await ev(`(() => { const h = storeHeavy(); const all = JSON.stringify(activeChar()).length;
  return h.length > 0 && storeStringify(activeChar()).length < all / 2; })()`));
// aviso perto do limite e apagar cópias de segurança
check('perto do limite (80%) avisa uma vez', await ev(`(() => { localStorage.setItem(STORE_KEY + '.teste-enche', 'x'.repeat(4200000)); UI.storeWarned = false;
  saveState(true); const t = document.getElementById('toasts').textContent; const once = UI.storeWarned; return /Armazenamento do navegador em \\d+%/.test(t) && once; })()`));
check('APAGAR CÓPIAS DE SEGURANÇA libera o espaço', await ev(`(() => { go('home'); document.querySelector('#screen [data-act=store-copies-del]').click(); document.querySelector('.modal [data-act=confirm-yes]').click();
  return localStorage.getItem(STORE_KEY + '.teste-enche') === null && storeUsage().pct < 0.5; })()`));

// faxina: imagem que nada usa sai do IndexedDB
check('faxina: tirar o retrato e a imagem sai do IndexedDB', await ev(`(async () => { const n0 = IMG.cache.size; activeChar().portrait = ''; saveState(true); const gone = imgGC(); return n0 >= 1 && gone >= 1 && IMG.cache.size === n0 - gone; })()`));

// senha no pacote e aviso de senha padrão
check('pacote leva o sal da senha do mestre', await ev(`(() => { masterSet('frase longa de teste'); const k = packData(false).masterKdf; const ok = !!k && k.salt === S.settings.masterKdf.salt;
  S.settings.masterHash = MASTER_HASH_DEFAULT; S.settings.masterKdf = null; return ok; })()`));
check('com a senha padrão, gerar o HTML dos jogadores avisa antes (e dá para gerar assim mesmo)', await ev(`(() => { sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT);
  let n = 0; const o = URL.createObjectURL; URL.createObjectURL = b => { n++; return o(b); };
  try { ACT['pack-export'](); const warned = /SENHA PADRÃO/.test(document.querySelector('.modal')?.textContent || '') && n === 0;
    document.querySelector('.modal [data-act=pack-export][data-force]').click(); return warned && n === 1 && !document.querySelector('.modal'); }
  finally { URL.createObjectURL = o; } })()`));
await p.finish();
