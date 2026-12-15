// Ficha impressa: nenhum rótulo ou valor cortado, nas 8 linhagens (folha da linhagem e folhas de demônios).
//   node build.mjs && node tests/impressao.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · impressão sem texto cortado');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await app.send('Emulation.setEmulatedMedia', { media: 'print' });
const out = await ev(`(async () => { const res = {}; window.print = () => {};
  sessionStorage.setItem('mt-master', S.settings.masterHash); ACT['gf-test-add'](); sessionStorage.removeItem('mt-master');
  for (const lin of LINEAGES.map(l => l.n)) {
    const c = newChar(); c.name = 'Nome Bem Comprido de Teste'; c.lineage = lin; c.level = 12; S.chars.push(c); S.activeId = c.id;
    ['Puck', 'Nekomata'].forEach(n => { const d = normalizeDemon(deep(S.compendium.find(x => x.name === n))); d.id = uid(); c.demons.push(d); });
    ACT.print(); ACT['print-go'](); await new Promise(r => setTimeout(r, 200));
    const bad = []; document.querySelectorAll('#printsheet i, #printsheet b, #printsheet em, #printsheet span, #printsheet th').forEach(el => {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) bad.push(el.textContent.trim().slice(0, 30)); });
    res[lin] = bad; window.dispatchEvent(new Event('afterprint')); closeModal();
  }
  return res; })()`);
check('nenhum texto cortado na ficha impressa (8 linhagens)', Object.values(out).every(b => !b.length), out);
await app.finish();
