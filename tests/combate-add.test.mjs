// Painel ADICIONAR do combate: "inimigo" e o demônio escolhido continuam marcados, a tela não pula, e PARTY COMPLETA.
//   node build.mjs && node tests/combate-add.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · adicionar ao combate');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { sessionStorage.setItem('mt-master', S.settings.masterHash); ACT['gf-test-add'](); sessionStorage.removeItem('mt-master');
  const c = newChar(); c.name = 'Party'; S.chars.push(c); S.activeId = c.id; S.combat = null;
  ['Puck', 'Nekomata', 'Troll'].forEach(n => { const d = normalizeDemon(deep(S.compendium.find(x => x.name === n))); d.id = uid(); c.demons.push(d); });
  UI.sub.sim = 'lutar'; go('sim'); return true; })()`);

const r = await ev(`(() => { const pick = document.getElementById('cmb-pick'); pick.scrollIntoView({ block: 'center' });
  const val = [...pick.options].find(o => o.value.startsWith('compnpc:')).value; pick.value = val;
  const foe = document.querySelector('input[name=cside][value=foe]'); foe.checked = true; foe.dispatchEvent(new Event('change', { bubbles: true }));
  const top0 = pick.getBoundingClientRect().top; const tops = [];
  for (let i = 0; i < 3; i++) { document.querySelector('[data-act=cmb-add]').click(); tops.push(Math.round(document.getElementById('cmb-pick').getBoundingClientRect().top - top0)); }
  const st = cmbState(); return { tops, foe: document.querySelector('input[name=cside][value=foe]').checked, keep: document.getElementById('cmb-pick').value === val,
    foes: st.list.filter(x => x.side === 'foe').length }; })()`);
check('"inimigo" continua marcado depois de adicionar', r.foe && r.foes === 3, r);
check('o demônio escolhido continua selecionado', r.keep, r);
check('a tela não pula: o painel ADICIONAR fica no mesmo lugar', r.tops.every(t => Math.abs(t) <= 2), r);

check('PARTY COMPLETA põe o personagem e todos os demônios como aliados, sem repetir', await ev(`(() => { const c = activeChar();
  document.querySelector('[data-act=cmb-party]').click(); document.querySelector('[data-act=cmb-party]').click();
  const al = cmbState().list.filter(x => x.side === 'ally'); return al.length === 4 && al.filter(x => x.ref === c.id).length === 1
    && c.demons.every(d => al.some(x => x.ref === d.id && x.kind === 'demon')); })()`));
await app.finish();
