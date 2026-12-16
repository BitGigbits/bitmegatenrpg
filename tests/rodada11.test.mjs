// Rodada 11: arcana uma vez só na ficha do demônio, alinhamentos em inglês (com migração), NPC do mestre como aliado,
// bandeja de dados encaixada fora das barras, avatar no registro e linhagens no combate (Atma, Él, Gazer, invocar/retornar).
//   node build.mjs && node tests/rodada11.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · rodada 11');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); };
  window.addEventListener('error', e => __errs.push(String(e.message))); return true; })()`);
const mk = (name, lineage, extra = '') => `(() => { const c = newChar(); c.name = '${name}'; c.lineage = '${lineage}'; c.level = 4; normalizeChar(c);
  c.magn = { cur: 5000, max: 5000 }; c.macca = 99999; ${extra} S.chars.push(c); return c.id; })()`;

// #1 arcana
check('#1 ficha do demônio: a arcana aparece só no campo ARCANA', await ev(`(() => {
  const c = activeChar() || (() => { const n = newChar(); n.name = 'Base'; normalizeChar(n); S.chars.push(n); S.activeId = n.id; return n; })();
  const d = normalizeDemon(deep(S.compendium.find(x => x.name === 'Cu Sith'))); d.id = uid(); c.demons.push(d);
  UI.demonSel = d.id; UI.sub.demons = 'stock'; go('demons'); const sh = document.querySelector('.dsheet') || document.body;
  const ok = sh.querySelectorAll('img.arcmini').length === 1 && !/Arcana\\s+\\S/.test(sh.querySelector('p.dim.small')?.textContent || '');
  c.demons = c.demons.filter(x => x !== d); return ok; })()`));

// #2 alinhamentos
check('#2 alinhamentos: ficha e demônio antigos (Neutro/Lei/Trevas) migram para inglês; chaves da fusão tripla também', await ev(`(() => {
  const c = newChar(); c.alignLC = 'Neutro'; c.alignLD = 'Trevas'; normalizeChar(c); const d = newDemon({ alignLC: 'Lei', alignLD: 'Neutra' });
  S.db.fusion ||= {}; const keep = S.db.fusion.triple; S.db.fusion.triple = { 'Neutro|Luz': 'X', 'Caos|Neutral': 'Y' }; fuseAlignMigrate();
  const k = Object.keys(S.db.fusion.triple).sort().join(); S.db.fusion.triple = keep;
  const comp = S.compendium.every(x => !/Neutro/.test(x.alignLC + x.alignLD));
  return c.alignLC === 'Neutral' && c.alignLD === 'Dark' && d.alignLC === 'Law' && d.alignLD === 'Neutral' && k === 'Chaos|Neutral,Neutral|Light' && comp
    && ALIGN_LC.join() === 'Law,Neutral,Chaos' && ALIGN_LD.join() === 'Light,Neutral,Dark'; })()`));

// #3 NPC aliado
const npc = await ev(mk('Guarda NPC', 'Devil Summoner', 'c.npc = true;'));
check('#3 NPC do mestre entra como aliado, troca de lado sem duplicar e o combate mostra o seletor próprio', await ev(`(() => {
  S.combat = { round: 1, turn: 0, list: [] }; const a = cmbAddNpc('${npc}', 'ally'); const b = cmbAddNpc('${npc}', 'ally'); const x = cmbState().list[0];
  const s1 = x.side; cmbAddNpc('${npc}', 'foe'); const s2 = cmbState().list[0].side; cmbAddNpc('${npc}', 'ally');
  go('combat'); UI.sub.combat = 'table'; refresh();
  return a && !b && s1 === 'ally' && s2 === 'foe' && cmbState().list.length === 1 && cmbKindTxt(cmbState().list[0]) === 'NPC aliado'; })()`));

// personagens das linhagens
const atma = await ev(mk('Fera', 'Atma Avatar', 'c.res.SAN = 100;'));
const ely = await ev(mk('Viajante', 'Elysium Traveler', 'c.res.EL = 9;'));
const gaz = await ev(mk('Olho', 'Demon Gazer'));
const dev = await ev(mk('Chamador', 'Devil Summoner'));
const star = await ev(mk('Estrela', 'Star Summoner', 'c.res.SP = 99;'));
const setup = `(() => { S.combat = { round: 1, turn: 0, list: [] };
  const D = (n, lv) => { const d = normalizeDemon(deep(S.compendium.find(x => x.name === n) || S.compendium[0])); d.id = uid(); d.level = lv; d.summoned = false; return d; };
  const dv = S.chars.find(c => c.id === '${dev}'); dv.demons = [D('Pixie', 2), D('Cu Sith', 3), D('Jack Frost', 3), D('Kodama', 2)];
  const sr = S.chars.find(c => c.id === '${star}'); sr.demons = [D('Pixie', 2)];
  ['${atma}', '${ely}', '${gaz}', '${dev}', '${star}'].forEach(id => cmbAdd({ kind: 'char', ref: id, side: 'ally' }));
  for (let i = 0; i < 2; i++) { const f = normalizeDemon(deep(S.compendium.find(x => x.name === 'Kodama') || S.compendium[1])); f.hp = { cur: 500, max: 500 };
    f.magnCost = 120; f.name = 'Alvo ' + (i + 1); cmbAddSnap(f, 'foe', ''); }
  ACT['cmb-init'](); go('combat'); UI.sub.combat = 'battle'; refresh(); return cmbState().list.length; })()`;
check('combate montado: 5 personagens e 2 inimigos', await ev(setup) === 7);
const turnTo = id => `(() => { const st = cmbState(); st.turn = st.list.findIndex(x => x.ref === '${id}'); refresh(); return st.turn >= 0; })()`;

// #6 Atma
await ev(turnTo(atma));
check('#6 PODER habilitado para o personagem da vez (tela de batalha)', await ev(`!document.querySelector('.bt-c[data-act="bt-lin"]')?.disabled`));
check('#6 Atma: transformar pelo PODER cobra 35+7×nível e 5 SAN, soma HP/MP; o abate deixa a próxima rodada sem custo', await ev(`(() => {
  const c = S.chars.find(x => x.id === '${atma}'); const m0 = c.magn.cur, h0 = c.hp.max; ACT['bt-lin'](); document.querySelector('[data-act="cl-atma"]').click();
  const paid = m0 - c.magn.cur === 35 + 7 * c.level && c.res.SAN === 95 && c.atmaForm && c.hp.max > h0;
  const st = cmbState(); const x = st.list[st.turn]; const t = st.list.find(y => y.side === 'foe'); cmbStats(t).hp.cur = 1;
  const r = applyDamage(x, t, 50, ''); if (r.killed) clOnKill(x, t); const imm = c.lin.atmaImmune === 1; const m1 = c.magn.cur;
  ACT['cmb-round'](); const free = c.magn.cur === m1; ACT['cmb-round'](); const charged = m1 - c.magn.cur === 5 + 3 * c.level;
  cmbStats(t).hp.cur = 500; return paid && imm && free && charged; })()`));

// #6 Él
await ev(turnTo(ely));
check('#6 Él: Fortalecer no aliado tocado guarda vantagem +25%; o próximo ataque dele gasta; recarga 2 bloqueia outro poder', await ev(`(() => {
  const c = S.chars.find(x => x.id === '${ely}'); const st = cmbState(); const me = st.list[st.turn]; const mate = st.list.find(y => y.ref === '${gaz}');
  UI.btT = mate.id; ACT['bt-lin'](); document.querySelector('[data-act="cl-el"][data-arg="both"]').click();
  const ok1 = c.res.EL === 7 && mate.elBoost?.adv && mate.elBoost.pct === 0.25 && c.lin.elCd === 2;
  ACT['bt-lin'](); const off = document.querySelector('[data-act="cl-el"][data-arg="adv"]').disabled; closeModal();
  const eb = clBoostTake(mate); const gone = !mate.elBoost; UI.btT = null;
  return ok1 && off && eb.adv && eb.pct === 0.25 && gone && /ÉL VANTAGEM/.test(clTagsHTML(st, { elBoost: { adv: true, pct: 0 } })); })()`));
check('#6 Él: ataque real com Fortalecer rola com vantagem (2 d50) e consome o bônus', await ev(`(() => {
  const st = cmbState(); const me = st.list.find(y => y.ref === '${ely}'); me.elBoost = { adv: true, pct: 0.25 };
  const t = st.list.find(y => y.side === 'foe'); UI.btT = t.id; const rt = window.rollTest; let ex = null;
  window.rollTest = (o, a) => { ex = a.extra; return rt(o, a); };
  try { btFight(me, t); document.getElementById('ca-sk').value = '-1'; ACT['cmb-act-ok'](); } finally { window.rollTest = rt; }
  closeModal(); return ex === 1 && !me.elBoost; })()`));

// #6 Demon Gazer
await ev(turnTo(gaz));
check('#6 Gazer: Gaze no inimigo paga o custo dele; golpe final dele vira Demon Key; Gazer Bolt cobra base + dano e entra em recarga 3', await ev(`(() => {
  const c = S.chars.find(x => x.id === '${gaz}'); const st = cmbState(); const me = st.list[st.turn]; const t = st.list.find(y => y.side === 'foe');
  c.aff.Fogo = { v: 2, rel: 'Res' };
  UI.btT = t.id; const m0 = c.magn.cur; ACT['bt-lin'](); document.querySelector('[data-act="cl-gaze"]').click();
  const gz = c.lin.gaze?.cid === t.id && m0 - c.magn.cur === 120;
  const m1 = c.magn.cur; ACT['bt-lin'](); document.querySelector('.cl-bolt-t').checked = true; document.querySelector('[data-act="cl-bolt"]').click();
  const bolt = c.lin.boltCd === 3 && m1 - c.magn.cur >= 30 + 5 * c.level;
  const k0 = c.keys.length; cmbStats(t).hp.cur = 1; const r = applyDamage(me, t, 9, ''); if (r.killed) clOnKill(me, t);
  window.__gz = [gz, bolt, c.keys.length - k0, !!c.lin.gaze]; return gz && bolt && c.keys.length === k0 + 1 && !c.lin.gaze; })()`), await ev('window.__gz'));

// #6 invocar/retornar (Devil Summoner)
await ev(turnTo(dev));
check('#6 Devil Summoner: invoca pelo PODER, o demônio entra logo depois dele; 3ª invocação na rodada é recusada', await ev(`(() => {
  const c = S.chars.find(x => x.id === '${dev}'); const st = cmbState(); const me = st.list[st.turn]; const n0 = st.list.length;
  ACT['bt-lin'](); document.querySelectorAll('[data-act="cl-summon"]')[0].click(); document.querySelectorAll('[data-act="cl-summon"]')[0].click();
  const third = document.querySelector('[data-act="cl-summon"]'); const blocked = third.disabled && /2 nesta rodada/.test(third.title);
  closeModal(); const i = st.list.indexOf(me);
  return st.list.length === n0 + 2 && st.list[st.turn] === me && st.list[i + 1].kind === 'demon' && st.list[i + 2].kind === 'demon' && blocked
    && c.demons.filter(d => d.summoned).length === 2; })()`));
check('#6 retornar no meio da luta: sai da ordem sem mexer na vez, guarda efeitos; só volta na próxima rodada, com os efeitos', await ev(`(() => {
  const c = S.chars.find(x => x.id === '${dev}'); const st = cmbState(); const me = st.list[st.turn]; const d = c.demons.find(y => y.summoned);
  const e = st.list.find(y => y.ref === d.id); e.effects.push(newEffect('Veneno', 30)); e.buffs.taru = 1;
  ACT['bt-lin'](); document.querySelector('[data-act="cl-unsummon"][data-arg="' + d.id + '"]').click();
  const out = !st.list.includes(e) && st.list[st.turn] === me && !d.summoned;
  const btn = document.querySelector('[data-act="cl-summon"][data-arg="' + d.id + '"]'); const wait = btn.disabled && /próxima/.test(btn.title); closeModal();
  ACT['cmb-round'](); st.turn = st.list.indexOf(me); refresh(); ACT['bt-lin'](); document.querySelector('[data-act="cl-summon"][data-arg="' + d.id + '"]').click(); closeModal();
  const back = st.list.find(y => y.ref === d.id);
  return out && wait && back === e && back.effects.some(f => f.n === 'Veneno') && back.buffs.taru === 1 && st.list[st.turn] === me; })()`));
await ev(turnTo(star));
check('#6 Star Summoner: invocação paga SP e entra pela iniciativa sem tirar a vez de ninguém', await ev(`(() => {
  const c = S.chars.find(x => x.id === '${star}'); const st = cmbState(); const me = st.list[st.turn]; const sp = c.res.SP;
  ACT['bt-lin'](); document.querySelector('[data-act="cl-summon"]').click(); closeModal();
  const e = st.list.find(y => y.ref === c.demons[0].id);
  return !!e && e.init != null && st.list[st.turn] === me && c.res.SP < sp; })()`));
check('#6 passar todos os turnos e rodadas com invocações não quebra o estado', await ev(`(() => { const st = cmbState();
  for (let i = 0; i < st.list.length * 3; i++) ACT['cmb-next'](); return st.turn >= 0 && st.turn < st.list.length && st.list.every(x => cmbSrc(x)); })()`));

// #4 dados e #5 avatares
check('#4 bandeja de dados encaixada no espaço próprio da batalha, fora das barras da party', await ev(`(() => {
  go('combat'); UI.sub.combat = 'battle'; refresh(); rollTest(activeChar(), { label: 'Teste' }); const t = document.getElementById('dicetray');
  const dock = document.getElementById('bt-dicedock'); const p = document.querySelector('.bt-party');
  if (!t || !dock || !p) return false; const a = t.getBoundingClientRect(), b = p.getBoundingClientRect();
  return t.parentNode === dock && t.classList.contains('docked') && (a.bottom <= b.top + 1 || a.top >= b.bottom - 1); })()`));
check('#5 registro: cada linha com quem age leva o avatar (imagem ou a inicial)', await ev(`(() => {
  logLine(L_nm('Fera') + ' testou.'); logLine(L_nm('Ninguém Aqui') + ' passou.'); UI.screen = 'log'; refresh();
  const h = logAvatar(L_nm('Ninguém Aqui') + ' x'); return /lav ltr/.test(h) && />N</.test(h) && /lav none/.test(logAvatar('sem nome'));
  })()`));
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
