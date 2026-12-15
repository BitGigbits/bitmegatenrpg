// Animação da fusão: só pelo botão FUNDIR; mostra o resultado, fecha no CONTINUAR, e some com "pular animação".
//   node build.mjs && node tests/fuseanim.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · animação de fusão');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);
const fuse = acc => ev(`(() => { sessionStorage.setItem('mt-master', S.settings.masterHash); if (!S.compendium.some(d => d.name === 'Puck')) ACT['gf-test-add']();
  sessionStorage.removeItem('mt-master'); let c = S.chars.find(x => x.name === 'Anim');
  if (!c) { c = newChar(); c.name = 'Anim'; c.lineage = 'Devil Summoner'; c.level = 30; S.chars.push(c); } S.activeId = c.id; c.macca = 99999; c.demons = [];
  const own = n => { const d = normalizeDemon(deep(S.compendium.find(x => x.name === n))); d.id = uid(); c.demons.push(d); return d; };
  const ds = ['Puck', 'Nekomata'].map(own); UI.sub.demons = 'fuse'; UI.fu = null; fuseState().ings = ds.map(d => ({ src: 'party', id: d.id }));
  go('demons'); __q.length = 0; __q.push(${acc ? '2, 6' : '80'}); document.querySelector('#screen [data-act=fu-go]').click();
  document.querySelector('#modal-root [data-act=confirm-yes]').click(); hideDice?.();
  const o = document.getElementById('fanim'); const d = c.demons.at(-1);
  return { o: !!o, acc: o?.classList.contains('acc'), nm: o?.querySelector('.fa-nm')?.textContent || '', d: d.name, n: c.demons.length }; })()`);

const a = await fuse(false);
check('FUNDIR abre a animação com o demônio que nasceu', a.o && a.n === 1 && a.nm.startsWith(a.d) && !a.acc, a);
await sleep(2500);
check('a animação chega ao resultado', await ev(`document.getElementById('fanim')?.classList.contains('born')`));
await ev(`(() => { document.querySelector('#fanim [data-act=fanim-close]').click(); return 1; })()`);
check('CONTINUAR fecha', !(await ev(`!!document.getElementById('fanim')`)));
const b = await fuse(true);
check('acidente: animação vermelha com o aviso', b.o && b.acc, b);
await ev(`(() => { const x = document.querySelector('#fanim [data-act-change=fanim-off]'); x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true }));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return 1; })()`);
check('Esc fecha e "pular animação" fica salvo', !(await ev(`!!document.getElementById('fanim')`)) && await ev(`S.settings.fuseAnimOff === true`));
const c = await fuse(false);
check('com "pular animação" a fusão acontece sem a tela', !c.o && c.n === 1, c);
await app.finish();
