// Rodada 9 (auditoria #14–#29 e Fase 1): custos de Garu/Psi, livro, HP/MP retroativo no level up, registro completo da subida,
// perícias com "Nível X → Y", AUTO com pausa e velocidade, Caído (−4), Nul/Ref/Abs cancelam, Devil Summoner sem iniciativa,
// cura em HP negativo, Star Summoner fora da limitação de tier e teste de morte com Fortitude ×2.
//   node build.mjs && node tests/rodada9.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · rodada 9');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
await ev(`(() => { window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Viajante'; c.level = 4; c.hp.cur = c.hp.max = 60; c.mp.cur = c.mp.max = 40; c.attrs.VIT = 19;
  S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);
const plain = s => `S.log.slice(${s}).map(l => l.h.replace(/<br>/g, ' | ').replace(/<[^>]+>/g, '')).join(' // ')`;

// ═══ livro e banco ═══
check('#15: Garu e Psi custam 80% do padrão do tier (Magarula sobe a 21)', await ev(`(() => { const m = n => num(findSkill(n).mp);
  return [m('Garu'), m('Magaru'), m('Garula'), m('Magarula'), m('Psi'), m('Mapsi'), m('Psio'), m('Mapsio')].join() === '5,8,16,21,5,8,16,18'; })()`));
check('livro: #16 bônus de acerto, #19 Holofotes, #20 tier 7, #25 nesta rodada, #26 modificador, retroativo', await ev(`(() => { const t = MT_BOOK.text;
  return /Bônus de Acerto\\nOs bônus de acerto .* somam todos, sem limite/.test(t) && /independentemente de ele já ter agido/.test(findSkill('Nos Holofotes').desc)
    && /ignora a limitação de tier do arquétipo/.test(t) && /Nulificação: anula o dano do ataque e cancela todas as outras ações e reações que o personagem atacante ainda tenha nesta rodada/.test(t)
    && /modificador = \\(valor − 9\\) ÷ 2/.test(t) && /Retroativo: quando o modificador de VIT/.test(t) && !/ação básica|Ação Principal/.test(t)
    && /−4 na ESQ e −4 na DEF/.test(t) && /agem logo depois do turno do Devil Summoner/.test(t); })()`));

// ═══ level up: HP/MP retroativo e registro completo ═══
check('personagem: +1 no mod de VIT no nível 5 = +4 de HP retroativo, no registro e no histórico', await ev(`(() => { const c = activeChar(); c.exp = 0;
  ACT.levelup(); const z = UI.lv; z.chosen = ['VIT', 'VIT']; z.random = ['FOR', 'FOR']; __q.push(5, 3); ACT['lv-hp'](); hideDice();
  const box = document.getElementById('modal-root').textContent; const hp0 = c.hp.max, roll = z.hp.total; const n = S.log.length; ACT['lv-ok'](); hideDice();
  const h = ${plain('n')}; window.__h1 = h + ' || ' + box.slice(0, 0);
  return /Retroativo: HP \\+4/.test(box) && c.hp.max === hp0 + roll + 4 && c.history.at(-1).hpRetro === 4 && /retroativo \\+4/.test(h)
    && /VIT 19 → 21 \\(mod \\+5 → \\+6\\)/.test(h) && /Coeficientes:/.test(h); })()`), await ev('window.__h1'));
check('validador: o retroativo registrado continua batendo com o HP', await ev(`(() => { const r = validateChar(activeChar()); return !r.some(x => x.g === 'HP e MP' && x.s === 'bad'); })()`),
  await ev(`validateChar(activeChar()).filter(x => x.g === 'HP e MP')`));
check('perícias no level up: "Nível X → Nível Y" de cada escolhida', await ev(`(() => { const c = activeChar(); c.level = 7; c.pericias.Acrobacia = 1; ACT.levelup();
  UI.lv.per = ['Acrobacia', 'Acrobacia', 'Percepção']; renderLevelModal(); const t = document.getElementById('modal-root').textContent; closeModal(); c.level = 5;
  return /Acrobacia: Nível 1 → Nível 3/.test(t) && /Percepção: Nível 0 → Nível 1 \\(nova\\)/.test(t) && /Acrobacia \\(Nv 1 → 2\\)/.test(t); })()`));
check('demônio: VIT do nível entra na rolagem, retroativo e registro completo', await ev(`(() => { const c = activeChar(); const src = S.compendium.find(x => x.name === 'Pixie');
  const d = normalizeDemon(deep(src)); d.id = uid(); d.fromComp = src.id; d.attrs.VIT = 19; c.demons.push(d); const lv0 = num(d.level);
  ACT['dm-level']({ dataset: { arg: d.id } }); UI.dlv.random = ['VIT', 'FOR', 'TEC']; UI.dlv.pick = 'VIT'; renderDemonLevel();
  ACT['dlv-hpmp'](); const used = UI.dlv.rollAttrs.VIT; hideDice(); const hp0 = d.hp.max; const n = S.log.length; ACT['dlv-ok'](); hideDice();
  const h = ${plain('n')}; window.__h2 = h;
  return used === 21 && d.hp.max === hp0 + UI.dlv.hp + lv0 && d.history.at(-1).hpRetro === lv0 && /retroativo/.test(h) && /Coeficientes:/.test(h) && /chegou ao nível/.test(h); })()`),
  await ev('window.__h2'));

// ═══ AUTO: pausa e velocidade ═══
await ev(`(() => { S.combat = null; const c = activeChar(); c.hp.cur = c.hp.max; cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  cmbAdd({ kind: 'npc', side: 'foe', name: 'Kobold', level: 1, hp: { cur: 40, max: 40 }, mp: { cur: 0, max: 0 }, esq: 30, def: 30, attrs: blankAttrs(10), aff: blankAff(), skills: [] });
  UI.sub.sim = 'lutar'; go('sim'); return true; })()`);
check('AUTO: botões no topo; pausar segura o passo, retomar solta; velocidade 1x → 2x → 0,5x → 1x', await ev(`(async () => {
  AUTO.on = true; refresh(); const bar = document.querySelector('.bt > .bt-autobar'); if (!bar) { AUTO.on = false; return 'sem barra'; }
  const sp = () => document.querySelector('[data-act=bt-auto-speed]').textContent; const s0 = sp();
  document.querySelector('[data-act=bt-auto-speed]').click(); const s1 = sp(); document.querySelector('[data-act=bt-auto-speed]').click(); const s2 = sp();
  document.querySelector('[data-act=bt-auto-speed]').click(); const s3 = sp();
  document.querySelector('[data-act=bt-auto-pause]').click(); const paused = AUTO.paused && /RETOMAR/.test(document.querySelector('[data-act=bt-auto-pause]').textContent);
  let done = false; UI.autoFast = true; aiSleep(10).then(() => { done = true; }); await new Promise(r => setTimeout(r, 350)); const held = !done;
  document.querySelector('[data-act=bt-auto-pause]').click(); await new Promise(r => setTimeout(r, 250)); const go2 = done;
  AUTO.on = false; UI.autoFast = false; refresh();
  return /1x/.test(s0) && /2x/.test(s1) && /0,5x/.test(s2) && /1x/.test(s3) && paused && held && go2 && !document.querySelector('.bt-autobar'); })()`));

// ═══ combate ═══
check('#18: Caído no chão tira 4 da ESQ e da DEF', await ev(`(() => { const k = cmbState().list.find(y => y.name === 'Kobold'); const a = cmbStats(k);
  k.prone = true; const b = cmbStats(k); k.prone = false; return a.esq - b.esq === 4 && a.def - b.def === 4; })()`));
check('#25: acertar quem anula cancela as ações restantes do atacante (inclusive o Mais Um!)', await ev(`(() => { const st = cmbState(); st.round = 3;
  const x = st.list.find(y => y.kind === 'char'), k = st.list.find(y => y.name === 'Kobold'); const P = ['Impacto', 'Corte', 'Perfurante']; P.forEach(e => { cmbStats(k).aff[e] = { rel: 'Nul', v: 0 }; });
  st.turn = st.list.indexOf(x); ACT['cmb-act']({ dataset: { arg: x.id } }); document.getElementById('ca-t').value = k.id; document.getElementById('ca-def').value = 'none';
  st.oneMore = { id: x.id }; const n = S.log.length; __q.length = 0; __q.push(30, 3); ACT['cmb-act-ok'](); const h = ${plain('n')}; window.__h3 = h; P.forEach(e => { cmbStats(k).aff[e] = { rel: '', v: 0 }; });
  return /perde as ações e reações/.test(h) && !st.oneMore && x.noReact === st.round; })()`), await ev('window.__h3'));
check('#23: cura em HP negativo para no 0 e estabiliza', await ev(`(() => { const x = cmbState().list.find(y => y.kind === 'char'); const c = cmbStats(x).o;
  c.hp.cur = -6; c.death.down = true; c.death.stable = false; healTarget(x, 20); const ok = c.hp.cur === 0 && c.death.stable; healTarget(x, 5); const ok2 = c.hp.cur === 5;
  c.hp.cur = c.hp.max; c.death = { down: false, succ: 0, fail: 0, rounds: 0, falls: 0, noSelf: false, stable: false, dead: false }; return ok && ok2; })()`));
check('#22: demônio do Devil Summoner age logo depois dele, sem rolar iniciativa', await ev(`(() => { S.combat = null;
  const c = newChar(); c.name = 'Summoner'; c.lineage = 'Devil Summoner'; normalizeChar(c); S.chars.push(c); const d = normalizeDemon(deep(S.compendium.find(x => x.name === 'Pixie')));
  d.id = uid(); c.demons.push(d); cmbAdd({ kind: 'demon', ref: d.id, side: 'ally' }); cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  for (let i = 0; i < 3; i++) cmbAdd({ kind: 'npc', side: 'foe', name: 'Slime ' + i, level: 1, hp: { cur: 9, max: 9 }, mp: { cur: 0, max: 0 }, esq: 1, def: 1, attrs: blankAttrs(10), aff: blankAff(), skills: [] });
  const n = S.log.length; ACT['cmb-init'](); const L = cmbState().list; const iS = L.findIndex(y => y.ref === c.id), iD = L.findIndex(y => y.ref === d.id);
  const h = ${plain('n')}; S.combat = null; S.chars = S.chars.filter(y => y !== c); return iD === iS + 1 && /agem logo depois do Devil Summoner/.test(h) && !/Pixie \\d+[+-]/.test(h); })()`));

// ═══ ficha ═══
check('#20: Star Summoner melhora além da limitação de tier; os outros não', await ev(`(() => { const c = activeChar(); const keep = c.lineage; c.level = 3;
  const s = { ...deep(findSkill('Agi')), slot: 'A' }; skillUpgrade(s, 3); s.tier = num(s.baseTier) + 3;
  c.lineage = 'Star Summoner'; const star = skillCanLearn(c, s); c.lineage = 'Devil Summoner'; const other = skillCanLearn(c, s); c.lineage = keep; c.level = 5;
  return star && !other && s.tier === 4; })()`));
check('#17: teste de morte soma 2 × Fortitude', await ev(`(() => { const c = activeChar(); c.pericias.Fortitude = 2; c.hp.cur = -3;
  c.death = { down: true, succ: 0, fail: 0, rounds: 0, falls: 1, noSelf: false, stable: false, dead: false };
  const n = S.log.length; __q.length = 0; __q.push(23, 1, 1); ACT['death-round'](); const h = ${plain('n')}; window.__h4 = h;
  c.hp.cur = c.hp.max; c.death = { down: false, succ: 0, fail: 0, rounds: 0, falls: 0, noSelf: false, stable: false, dead: false };
  return /Sucesso 23\\+4=27/.test(h); })()`), await ev('window.__h4'));

check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
