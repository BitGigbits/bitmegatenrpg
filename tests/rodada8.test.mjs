// Rodada 8: ícone e título 女神転生, descanso (livro e botões), nomes numerados no registro, Mais Um! (regras, bastão, AUTO)
// e simulador sem testes de morte (HP para em 0).
//   node build.mjs && node tests/rodada8.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · rodada 8');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
await ev(`(() => { window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);
const master = on => ev(`(() => { ${on ? "sessionStorage.setItem('mt-master', S.settings.masterHash)" : "sessionStorage.removeItem('mt-master')"}; refresh(); return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Viajante'; c.level = 5; c.hp.cur = c.hp.max = 60; c.mp.cur = c.mp.max = 40; S.chars.push(c); S.activeId = c.id;
  c.skills.push({ name: 'Bufu', category: 'Mágica', element: 'Gelo', formula: '1d6 + MAG', mp: 8, tier: 1 }); saveState(); return true; })()`);

// ═══ ícone e título ═══
check('ícone da aba: pentagrama', await ev(`(() => { refresh(); const l = document.querySelector('link[rel=icon]'); return !!l && /^data:image\\/png/.test(l.href); })()`));
check('título 女神転生 no alto', await ev(`(() => { const i = document.querySelector('#topbar img.brand-jp'); return !!i && i.alt === '女神転生' && i.naturalWidth > 0; })()`));

// ═══ descanso ═══
check('livro: seção Descanso com longo e as três faixas do curto', await ev(`(() => { const t = MT_BOOK.text; const i = t.indexOf('\\nDescanso\\n'); const s = t.slice(i, i + 900);
  return i > 0 && /7 horas ou mais/.test(s) && /1 a 2 horas: recupera 25%/.test(s) && /3 a 5 horas: recupera 50%/.test(s) && /6 horas: recupera 75% do HP e do MP/.test(s) && /2 descansos curtos a cada 24 horas/.test(s); })()`));
check('regra: 25/50/75/100% do máximo, sem passar do máximo nem baixar', await ev(`restPct(1) === 0.25 && restPct(5) === 0.5 && restPct(6) === 0.75 && restPct(9) === 1 && restPct(0) === 0
  && restGain(0, 17, 0.25) === 5 && restGain(15, 17, 0.25) === 17 && restGain(20, 17, 0.5) === 20 && restGain(3, 17, 1) === 17`));
check('ficha do personagem: CURTO 1–2h recupera 25% de HP e MP; LONGO enche', await ev(`(() => { const c = activeChar(); c.hp.cur = 0; c.mp.cur = 0; go('status', 'resumo'); go('sheet');
  const b = [...document.querySelectorAll('[data-act=rest]')].find(x => x.dataset.arg === 'char|' + c.id + '|c1'); if (!b) return 'sem botão';
  b.click(); const a = [c.hp.cur, c.mp.cur]; document.querySelector('[data-act=rest][data-arg="char|' + c.id + '|longo"]').click();
  return a[0] === 15 && a[1] === 10 && c.hp.cur === 60 && c.mp.cur === 40; })()`));
check('demônio: botões na ficha e no cartão da seção de demônios', await ev(`(() => { const c = activeChar(); const d = normalizeDemon(deep(S.compendium.find(x => x.name === 'Ukobach'))); d.id = uid(); d.summoned = true;
  c.demons.push(d); d.hp.cur = 1; d.mp.cur = 0; const box = document.createElement('div'); box.innerHTML = sheetDemons(c);
  const inCard = !!box.querySelector('[data-scope="demon:' + d.id + '"] [data-act=rest]');
  UI.sub.demons = 'stock'; UI.demonSel = d.id; go('demons'); const b = document.querySelector('.dsheet [data-act=rest][data-arg$="|c3"]'); b.click();
  return inCard && d.hp.cur === Math.min(d.hp.max, 1 + Math.ceil(d.hp.max * 0.5)) && d.mp.cur === Math.min(d.mp.max, Math.ceil(d.mp.max * 0.5)); })()`));
check('NPC (ficha do mestre) também tem os botões', await ev(`(() => { const n = newChar(); n.name = 'Guarda'; n.npc = true; S.chars.push(n); n.hp.cur = 0;
  ACT['rest']({ dataset: { arg: 'char|' + n.id + '|c6' } }); const ok = n.hp.cur === Math.ceil(n.hp.max * 0.75); S.chars = S.chars.filter(x => x !== n); return ok; })()`));
await master(false);
check('descanso do grupo: só o mestre', await ev(`(() => { const c = activeChar(); c.hp.cur = 1; ACT['rest']({ dataset: { arg: 'party||longo' } }); return c.hp.cur === 1; })()`));
await master(true);
check('mestre: DESCANSO DO GRUPO enche personagens e demônios', await ev(`(() => { const c = activeChar(); c.hp.cur = 1; c.demons[0].hp.cur = 1; go('gm'); UI.sub.gm = 'tools'; refresh();
  const b = document.querySelector('[data-act=rest][data-arg="party||longo"]'); b.click(); return c.hp.cur === c.hp.max && c.demons[0].hp.cur === c.demons[0].hp.max; })()`));
await master(false);

// ═══ combate: nomes numerados, Mais Um!, HP para em 0 ═══
await ev(`(() => { S.combat = null; const c = activeChar(); c.demons.forEach(d => { d.summoned = false; }); cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  for (let i = 0; i < 3; i++) { const a = blankAff(); a.Gelo = { rel: 'Fraq', v: 0 }; cmbAdd({ kind: 'npc', side: 'foe', name: 'Kobold', level: 1, hp: { cur: 40, max: 40 }, mp: { cur: 0, max: 0 }, esq: 1, def: 1, attrs: blankAttrs(5), aff: a, skills: [] }); }
  cmbAdd({ kind: 'npc', side: 'ally', name: 'Aliado', level: 1, hp: { cur: 30, max: 30 }, mp: { cur: 0, max: 0 }, esq: 1, def: 1, attrs: blankAttrs(5), aff: blankAff(), skills: [] });
  UI.sub.sim = 'lutar'; go('sim'); window.__act = (x, t, sk, d50, dmg) => { const st = cmbState(); st.turn = st.list.indexOf(x); ACT['cmb-act']({ dataset: { arg: x.id } });
    document.getElementById('ca-t').value = t.id; document.getElementById('ca-sk').value = String(sk); document.getElementById('ca-def').value = 'none';
    const n = S.log.length; __q.length = 0; __q.push(d50, dmg); ACT['cmb-act-ok'](); return S.log.slice(n).map(l => l.h.replace(/<[^>]+>/g, '')).join(' // '); };
  window.__K = i => cmbState().list.filter(y => y.name === 'Kobold')[i]; window.__X = () => cmbState().list.find(y => y.kind === 'char');
  window.__bufu = () => cmbStats(__X()).skills.findIndex(k => k.name === 'Bufu'); return true; })()`);
check('registro e dados com o número do inimigo (Kobold 2)', await ev(`(() => { const labels = []; const g0 = diceGroup; window.diceGroup = (l, e) => { labels.push(l); return g0(l, e); };
  const st = cmbState(); st.round = 1; const h = __act(__X(), __K(1), -1, 30, 2); window.diceGroup = g0; window.__h1 = h;
  return /Kobold 2 recebe/.test(h) && !/Kobold recebe/.test(h) && labels.some(l => /Kobold 2|Viajante/.test(l)); })()`), await ev('window.__h1'));
check('Mais Um!: fraqueza dá a ação extra e devolve 25% do MP da magia', await ev(`(() => { const st = cmbState(); st.round = 2; const x = __X(), o = cmbStats(x).o; o.attrs.MAG = 10;
  const sk = cmbStats(x).skills[__bufu()]; const cost = skillCost(o, sk).mp; const mp0 = o.mp.cur; const h = __act(x, __K(0), __bufu(), 30, 3); window.__h2 = h;
  return /MAIS UM!/.test(h) && /fraqueza/.test(h) && st.oneMore?.id === x.id && o.mp.cur === mp0 - cost + Math.floor(cost * 0.25); })()`), await ev('window.__h2'));
check('o mesmo inimigo não dá outro Mais Um! na rodada (mas outro inimigo dá)', await ev(`(() => { const st = cmbState(); const x = __X();
  const h1 = __act(x, __K(0), __bufu(), 30, 3); const again = st.oneMore; const h2 = __act(x, __K(2), __bufu(), 30, 3);
  return /já deu um Mais Um!/.test(h1) && !again && /MAIS UM!/.test(h2) && st.oneMore?.id === x.id; })()`));
check('crítico em quem anula não dá Mais Um!', await ev(`(() => { const st = cmbState(); st.round = 3; st.oneMore = null; const k = __K(2); cmbStats(k).aff.Gelo = { rel: 'Nul', v: 0 };
  const h = __act(__X(), k, __bufu(), 50, 3); cmbStats(k).aff.Gelo = { rel: 'Fraq', v: 0 }; return /anula/.test(h) && !/MAIS UM!/.test(h) && !st.oneMore; })()`));
check('MAG 28: Mais Um! devolve 50% do MP', await ev(`(() => { const st = cmbState(); st.round = 4; const x = __X(), o = cmbStats(x).o; o.attrs.MAG = 28;
  const cost = skillCost(o, cmbStats(x).skills[__bufu()]).mp; const mp0 = o.mp.cur; __act(x, __K(0), __bufu(), 30, 3); o.attrs.MAG = 10;
  return o.mp.cur === mp0 - cost + Math.floor(cost * 0.5); })()`));
check('passar o bastão: o aliado age e depois a vez segue de quem passou', await ev(`(() => { const st = cmbState(); const x = __X(); const al = st.list.find(y => y.name === 'Aliado');
  st.turn = st.list.indexOf(x); refresh(); const bar = document.querySelector('.bt-om select[data-act-change=om-pass]'); if (!bar) return 'sem faixa';
  ACT['om-pass']({ value: al.id }); const now = st.list[st.turn] === al && st.oneMore?.id === al.id; ACT['cmb-next']();
  return now && st.turn === (st.list.indexOf(x) + 1) % st.list.length && !st.oneMore && !st.baton; })()`));
check('efeito de status em alvo fraco a ele dá Mais Um! (sem devolver MP)', await ev(`(() => { const st = cmbState(); st.round = 5; const x = __X(), k = __K(1); const ef = dbEffects().find(e => e.g);
  const a = cmbStats(k).aff; a[ef.g] = { rel: 'Fraq', v: 0 }; const weak = omEffectWeak(ef, k); a[ef.g] = { rel: '', v: 0 }; const not = omEffectWeak(ef, k);
  const mp0 = cmbStats(x).o.mp.cur; const g = omGrant(st, x, k, { category: 'Efeito' }, 6, 'alvo fraco ao efeito');
  return weak && !not && g && cmbStats(x).o.mp.cur === mp0; })()`));
check('FOR 35 e TEC 35: derrubar dá Mais Um!; sem isso, não', await ev(`(() => { const x = __X(), o = cmbStats(x).o; const a = omWhy(x, { killed: true }, false);
  o.attrs.FOR = 35; o.attrs.TEC = 35; const b = omWhy(x, { killed: true }, false); o.attrs.FOR = 5; o.attrs.TEC = 5; return a === '' && b === 'derrubou o inimigo'; })()`));
check('simulador: HP para em 0, sem "executa" nem testes de morte', await ev(`(() => { const st = cmbState(); const k = __K(1); cmbStats(k).hp.cur = 2; const n = S.log.length;
  applyDamage(null, k, 9, 'Impacto'); const x = __X(); const c = cmbStats(x).o; c.hp.cur = 3; applyDamage(null, x, 20, 'Impacto');
  const h = S.log.slice(n).map(l => l.h).join(' '); const ok = cmbStats(k).hp.cur === 0 && c.hp.cur === 0 && /caiu/.test(h) && !/executa|Teste de morte|sangra/i.test(h) && !c.death.down;
  c.hp.cur = c.hp.max; cmbStats(k).hp.cur = 40; return ok; })()`));
check('combate: DESCANSO DE TODOS NA LUTA e o botão na janela HP±', await ev(`(() => { const st = cmbState(); st.list.forEach(y => { cmbStats(y).hp.cur = 1; }); go('sim');
  const b = document.querySelector('[data-act=rest][data-arg="cmball||longo"]'); b.click(); const all = st.list.every(y => cmbStats(y).hp.cur === cmbStats(y).hp.max);
  const k = __K(0); cmbStats(k).hp.cur = 0; ACT['cmb-hp']({ dataset: { arg: k.id } }); document.querySelector('.modal [data-act=rest][data-arg$="|c1"]').click(); closeModal();
  return all && cmbStats(k).hp.cur === 10; })()`));
check('AUTO usa a ação extra do Mais Um!', await ev(`(async () => { const st = cmbState(); st.round = 9; const x = __X(); st.turn = st.list.indexOf(x); UI.autoFast = true; AUTO.on = true;
  st.oneMore = { id: x.id }; let n = 0; const ok0 = ACT['cmb-act-ok']; ACT['cmb-act-ok'] = () => { n++; return ok0(); };
  try { await autoOneMore(st); } finally { ACT['cmb-act-ok'] = ok0; AUTO.on = false; } return n >= 1; })()`));
check('AUTO passa o bastão quando um aliado tem jogada bem melhor', await ev(`(() => { const st = cmbState(); const x = __X(); const al = st.list.find(y => y.name === 'Aliado'); st.oneMore = { id: x.id };
  const p0 = aiPlan; window.aiPlan = (s, y) => ({ t: __K(0), sk: { name: 'x' }, i: -1, score: y === al ? 60 : 5 }); const r = aiOneMore(st); window.aiPlan = p0; st.oneMore = null;
  return r?.who === al; })()`));

// ═══ ordem do dano, redução fixa, morte instantânea e crítico garantido (decisões #2, #3, #5, #6) ═══
check('dano: crítico e fraqueza SOMAM (+100%), não multiplicam', await ev(`(() => { const st = cmbState(); st.round = 20; st.oneMore = null; const x = __X(), k = __K(1);
  cmbStats(x).o.attrs.MAG = 10; cmbStats(k).hp.cur = 40; cmbStats(x).o.mp.cur = 40; const h = __act(x, k, __bufu(), 50, 3); window.__h9 = h; return /recebe 6 de dano/.test(h); })()`), await ev('window.__h9'));
check('dano: redução fixa (RD) tira no máximo metade', await ev(`(() => { const st = cmbState(); st.round = 21; st.oneMore = null; const x = __X(), k = __K(2);
  cmbStats(k).aff.Gelo = { rel: '', v: 0 }; k.rd = '10'; cmbStats(k).hp.cur = 40; cmbStats(x).o.mp.cur = 40; const h = __act(x, k, __bufu(), 30, 4); k.rd = ''; cmbStats(k).aff.Gelo = { rel: 'Fraq', v: 0 };
  window.__h10 = h; return /recebe 2 de dano/.test(h) && /redução fixa/.test(h); })()`), await ev('window.__h10'));
check('Aura de Batalha: reduz 5 + metade do nível (não anula tudo)', await ev(`(() => { const st = cmbState(); st.round = 22; st.oneMore = null; const x = __X(), k = __K(2);
  cmbStats(k).aff.Gelo = { rel: '', v: 0 }; k.skills = [{ name: 'Aura de Batalha', category: 'Automática' }]; cmbStats(k).hp.cur = 40; cmbStats(x).o.mp.cur = 40; const h = __act(x, k, __bufu(), 30, 6);
  k.skills = []; cmbStats(k).aff.Gelo = { rel: 'Fraq', v: 0 }; window.__h11 = h; return /recebe 3 de dano/.test(h) && /Aura de Batalha/.test(h); })()`), await ev('window.__h11'));
check('morte instantânea: Hama leva a 0 com o d100 alto e falha com o baixo', await ev(`(() => { const st = cmbState(); st.round = 23; const x = __X(), o = cmbStats(x).o, k = __K(1);
  o.skills.push({ ...deep(findSkill('Hama')), slot: 'A' }); o.mp.cur = 40; const i = cmbStats(x).skills.findIndex(s => s.name === 'Hama');
  cmbStats(k).hp.cur = 40; const miss = __act(x, k, i, 1, 0); const hp1 = cmbStats(k).hp.cur; const kill = __act(x, k, i, 100, 0); const hp2 = cmbStats(k).hp.cur;
  o.skills = o.skills.filter(s => s.name !== 'Hama'); cmbStats(k).hp.cur = 40; window.__h12 = [miss, kill];
  return hp1 === 40 && /resistiu/.test(miss) && hp2 === 0 && /semimorte/.test(kill) && /precisa 86/.test(kill); })()`), await ev('window.__h12'));
check('sempre crítico: Corte Crítico dá Mais Um! sem devolver MP', await ev(`(() => { const st = cmbState(); st.round = 24; st.oneMore = null; const x = __X(), o = cmbStats(x).o, k = __K(0);
  o.skills.push({ ...deep(findSkill('Corte Crítico')), slot: 'A' }); o.mp.cur = 40; const i = cmbStats(x).skills.findIndex(s => s.name === 'Corte Crítico');
  const cost = skillCost(o, cmbStats(x).skills[i]).mp; cmbStats(k).hp.cur = 40; const h = __act(x, k, i, 30, 2); const mp = o.mp.cur;
  o.skills = o.skills.filter(s => s.name !== 'Corte Crítico'); window.__h13 = h; return /MAIS UM!/.test(h) && /crítico/.test(h) && mp === 40 - cost && !/recupera/.test(h); })()`), await ev('window.__h13'));

check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
