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

check('PARTY COMPLETA põe o personagem e os demônios invocados como aliados, sem repetir', await ev(`(() => { const c = activeChar();
  c.demons.forEach(d => { d.summoned = true; }); document.querySelector('[data-act=cmb-party]').click(); document.querySelector('[data-act=cmb-party]').click();
  const al = cmbState().list.filter(x => x.side === 'ally'); return al.length === 4 && al.filter(x => x.ref === c.id).length === 1
    && c.demons.every(d => al.some(x => x.ref === d.id && x.kind === 'demon')); })()`));
check('Devil Summoner com 5 demônios e 3 invocados: party = ele + os 3 invocados (estoque fica de fora)', await ev(`(() => { const c = activeChar(); c.lineage = 'Devil Summoner';
  S.combat = null; refresh(); const lim = demonLimits(c).summoned; while (c.demons.length < 5) { const d = normalizeDemon(deep(S.compendium[c.demons.length])); d.id = uid(); c.demons.push(d); }
  c.demons.forEach((d, i) => { d.summoned = i < lim; }); document.querySelector('[data-act=cmb-party]').click();
  const al = cmbState().list.filter(x => x.side === 'ally'); return lim === 3 && al.length === 4 && al.filter(x => x.kind === 'demon').every(x => findDemon(x.ref).summoned); })()`));
check('invocados acima do limite da linhagem também ficam de fora', await ev(`(() => { const c = activeChar(); S.combat = null; refresh(); c.demons.forEach(d => { d.summoned = true; });
  document.querySelector('[data-act=cmb-party]').click(); return cmbState().list.filter(x => x.side === 'ally').length === 1 + demonLimits(c).summoned; })()`));
check('mais de 6 aliados: aparece uma caixa para cada um (7ª, 8ª…)', await ev(`(() => { for (let i = 0; i < 4; i++) cmbAdd({ kind: 'npc', side: 'ally', name: 'Aliado ' + i, level: 1, hp: { cur: 9, max: 9 },
  mp: { cur: 0, max: 0 }, attrs: blankAttrs(10), aff: blankAff(), skills: [] }); UI.sub.sim = 'lutar'; go('sim');
  const n = cmbState().list.filter(x => x.side === 'ally').length; return n === 8 && document.querySelectorAll('.bt-party .bt-pan:not(.empty)').length === 8; })()`));
await app.finish();
