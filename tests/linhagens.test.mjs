// Linhagens: ferramentas de cada uma (Star, Devil, Gazer, Elysium, Atma, Demi-Fiend, Thenian), subida 1→30 em todas,
// "Corrigir rapidamente" do validador e barras de HP/MP só nos demônios do jogador.
//   node build.mjs && node tests/linhagens.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · linhagens');
const { ev, check, mouse, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
async function realClick(sel, i = 0) {
  const r = await ev(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  if (!r) throw new Error('não achei ' + sel);
  await mouse.click(r[0], r[1]); await sleep(160);
}
const make = (lin, arch, name) => ev(`(() => { wizNew(); const z = WIZ; z.c.name = '${name}'; z.c.lineage = '${lin}'; z.c.archetype = '${arch}';
  z.vals = [10, 12, 9, 14, 11, 8, 13, 10]; z.dice = z.vals.map(() => [1, 5, 5, 6, 6]); ATTR_KEYS.forEach((k, i) => { z.assign[k] = i; });
  ['FOR', 'VIT', 'TEC', 'AGI', 'INT'].forEach(k => { z.points[k] = 5; });
  z.override = { 0: true, 1: true, 2: true, 3: true, 4: true, 5: true }; z.step = 6; go('create'); if (lineageOf(z.c).extraAttr) ACT['wiz-demi'](); ACT['wiz-hp'](); hideDice(); ACT['wiz-finish']();
  const c = activeChar(); c.bonusChoice = 0; c.skills = ['Agi', 'Dia'].map(n => findSkill(n)).filter(Boolean).map(s => ({ ...deep(s), slot: slotOfSkill(s) }));
  c.pericias = { Acrobacia: 1, Furtividade: 1, 'Percepção': 2, 'Investigação': 2, 'Lábia': 3, 'Intuição': 3 };
  const A = archetypeOf(c); const two = A.vantagens.find(v => v.peso === 2); c.vantagens = two ? [two.name] : A.vantagens.filter(v => v.peso === 1).slice(0, 2).map(v => v.name);
  saveState(); return c.id; })()`);
// sobe até "lv" só com AUTOMÁTICO + CONFIRMAR
const climb = (lv = 30) => ev(`(() => { const c = activeChar(); const errs = [];
  while (c.level < ${lv}) { const l0 = c.level; c.exp = expToNext(c.level); ACT.levelup(); ACT['lv-auto'](); hideDice(); const b = document.querySelector('[data-act=lv-ok]'); if (!b || b.disabled) { errs.push('travou no ' + (l0 + 1)); break; } ACT['lv-ok'](); hideDice(); if (c.level !== l0 + 1) { errs.push('nível ' + (l0 + 1)); break; } }
  closeModal(); hideDice(); return { errs, lv: c.level }; })()`);
const bad = () => ev(`validateChar(activeChar()).filter(x => x.s === 'bad').map(x => x.g + ': ' + x.t)`);
const A = (name, arg = '', extra = '') => `ACT['${name}']({ dataset: { arg: ${JSON.stringify(String(arg))} ${extra} }, value: ${JSON.stringify(String(arg))} })`;
await ev(`(() => { S.compendium.forEach(d => { d.lvMax = Math.max(num(d.lvMax), num(d.level)); }); return true; })()`);

// ═══ VALIDADOR · CORRIGIR RAPIDAMENTE ═══
await make('Devil Summoner', 'Guardião', 'Bagunça');
check('validador mostra CORRIGIR TUDO e ESCOLHER quando há algo corrigível', await ev(`(() => { const c = activeChar(); c.attrs.FOR = 60; c.hp.cur = 9999; c.magn.max = 3; c.pericias.Acrobacia = 7; ACT.validate(); const t = document.getElementById('modal-root').textContent;
  return !!document.querySelector('[data-act=vfix-all]') && !!document.querySelector('[data-act=vfix-pick]') && /CORRIGÍVEL/.test(t); })()`));
check('ESCOLHER: só o que fica marcado é corrigido', await ev(`(() => { const c = activeChar(); ACT['vfix-pick'](); const boxes = [...document.querySelectorAll('.vfix-cb')]; const ids = boxes.map(b => b.value);
  boxes.forEach(b => { b.checked = b.value === 'hp-cur'; }); ACT['vfix-go'](); return ids.includes('hp-cur') && ids.includes('magn') && c.hp.cur === c.hp.max && c.magn.max === 3 && c.attrs.FOR === 60; })()`));
check('CORRIGIR TUDO: atributo, MAGn e perícia voltam às regras e nada corrigível sobra', await ev(`(() => { const c = activeChar(); ACT['vfix-all']();
  const left = validateChar(c).filter(x => x.fix).map(x => x.fix.id); return c.attrs.FOR <= ATTR_MAX && c.magn.max === magnMaxOf(c) && c.pericias.Acrobacia <= PERICIA_MAX && !left.length && !!document.querySelector('.valbox'); })()`), await ev(`validateChar(activeChar()).filter(x => x.fix).map(x => x.fix.id)`));
check('correção vai para o registro', await ev(`/Ficha corrigida/.test(S.log.at(-1).h) || S.log.slice(-3).some(l => /Ficha corrigida/.test(l.h))`));
check('pelo mouse: VALIDAR → ESCOLHER → CORRIGIR SELECIONADOS', await (async () => {
  await ev(`(() => { closeModal(); const c = activeChar(); c.mp.cur = 9999; go('status', 'resumo'); return true; })()`);
  await realClick('#screen .actmenu summary'); await realClick('[data-act=validate]'); await sleep(300); await realClick('[data-act=vfix-pick]'); await sleep(300); await realClick('[data-act=vfix-go]'); await sleep(200);
  return ev(`activeChar().mp.cur === activeChar().mp.max`);
})());
check('demônios em excesso: corrigir retorna os invocados a mais', await ev(`(() => { const c = activeChar(); c.demons = [1, 2, 3, 4].map(i => newDemon({ name: 'D' + i, level: 1, summoned: true })); ACT['vfix-all'](); const n = c.demons.filter(d => d.summoned).length; c.demons = []; closeModal(); return n === demonLimits(c).summoned; })()`));

// ═══ COMPÊNDIO: barras só no demônio do jogador ═══
check('compêndio sem barras de HP/MP', await ev(`(() => { UI.sub.demons = 'comp'; go('demons'); return !!document.querySelector('.dsheet') && !document.querySelector('.dsheet .bar.hp') && !document.querySelector('.dsheet .bar.mp'); })()`));
check('demônio do jogador continua com as barras', await ev(`(() => { const c = activeChar(); const d = newDemon({ name: 'Meu' }); c.demons.push(d); UI.demonSel = d.id; UI.sub.demons = 'stock'; go('demons'); const ok = !!document.querySelector('.dsheet .bar.hp') && !!document.querySelector('.dsheet .bar.mp'); c.demons = []; return ok; })()`));

// ═══ SUBIDA 1 → 30 EM CADA LINHAGEM ═══
const LINS = [['Star Summoner', 'Trapaceiro'], ['Devil Summoner', 'Guardião'], ['Demon Gazer', 'Polímata'], ['Elysium Traveler', 'Feiticeiro'], ['Atma Avatar', 'Batedor'], ['Demi-Fiend', 'Guardião'], ['Thenian', 'Batedor']];
for (const [lin, arch] of LINS) {
  await make(lin, arch, 'L-' + lin.split(' ')[0]);
  if (lin === 'Atma Avatar') await ev(`(() => { ${A('atma-roll-ok', 'FOR')}; return true; })()`);
  const r = await climb(30);
  const info = await ev(`(() => { const c = activeChar(); const d = derived(c); return { lv: c.level, slots: d.slots, magn: c.magn.max, magnExp: magnMaxOf(c), sp: c.res.SP, spMax: spMaxOf(c), el: c.res.EL, elMax: elMaxOf(c), keys: keySlots(c), lim: demonLimits(c), log: S.log.slice(-40).map(l => l.h).join(' ') }; })()`);
  check(`${lin}: 29 subidas automáticas`, r.lv === 30 && !r.errs.length, r.errs);
  const b = await bad();
  check(`${lin}: validador sem erro no nível 30`, !b.length, b.slice(0, 3));
  if (lin === 'Star Summoner') check('Star: Star Power acompanha o máximo a cada nível', info.sp === info.spMax && info.spMax > 50, info);
  if (lin === 'Devil Summoner') check('Devil: 7 no corpo no nível 30 (5, +1 no 8 e no 16) e MAGn 15.500', info.lim.stock === 7 && info.magn === 15500, info);
  if (lin === 'Demon Gazer') check('Gazer: 9 slots de chave no nível 30 e MAGn certa', info.keys === 9 && info.magn === info.magnExp, info);
  if (lin === 'Elysium Traveler') {
    check('Elysium: Él máximo 35 e Él atual subiu junto', info.elMax === 35 && info.el > 6, info);
    check('Elysium: as 3 bênçãos saem na própria subida (5, 10, 15) e o validador fica limpo', await ev(`(() => { const c = activeChar(); const r = validateChar(c); go('status', 'resumo');
      return c.lin.blessings.map(b => b.lv).join() === '5,10,15' && c.lin.blessings.every(b => b.r >= 1 && b.r <= 5) && !document.querySelector('.vitals [data-act=ely-bless]') && !r.some(x => x.s === 'bad') && !r.some(x => /ainda não rolada/.test(x.t)); })()`), await ev(`[activeChar().lin.blessings, validateChar(activeChar()).filter(x => x.s === 'bad')]`));
    check('Elysium: bênção pendente (ficha antiga) aparece, abre a janela com as escolhas e aplica', await ev(`(() => { const c = activeChar(); c.lin.blessings = c.lin.blessings.filter(b => b.lv !== 15); go('status', 'resumo');
      const shown = !!document.querySelector('.vitals [data-act=ely-bless]') && validateChar(c).some(x => /Bênção de Elysium do nível 15/.test(x.t));
      ACT['ely-bless'](); hideDice(); const m = UI.bl.muts[0]; const opened = /BÊNÇÃO DE ELYSIUM · NÍVEL 15/.test(document.getElementById('modal-root').textContent) && m.r >= 1 && m.r <= 5;
      mutAutoChoose(c, m); renderBlessModal(); ACT['bless-ok'](); const b = c.lin.blessings.find(x => x.lv === 15);
      return shown && opened && !!b && b.r === m.r && !document.querySelector('#modal-root .modal') && !elyBlessPending(c).length; })()`), await ev(`[UI.bl, activeChar().lin.blessings, document.getElementById('modal-root').textContent.slice(0, 300)]`));
  }
  if (lin === 'Atma Avatar') check('Atma: reduções da forma somem no nível 10 e o validador só pede os pontos ímpares', await ev(`(() => { const c = activeChar(); return ATTR_KEYS.every(k => c.atmaDelta[k] >= 0) && atmaOddPending(c) === 14; })()`), await ev(`[activeChar().atmaDelta, atmaOddPending(activeChar())]`));
  if (lin === 'Demi-Fiend') check('Demi-Fiend: 4 no corpo e 1 invocado', info.lim.stock === 4 && info.lim.summoned === 1, info.lim);
  if (lin === 'Thenian') check('Thenian: slots ativos 4 + 1 a cada 5 níveis', info.slots.A === 10, info.slots);
}
// Atma transformado subindo de nível: a forma continua somando HP e o validador desconta
await make('Atma Avatar', 'Batedor', 'Forma');
check('Atma: subir de nível transformado mantém o extra da forma e o validador fecha', await ev(`(() => { const c = activeChar(); ${A('atma-roll-ok', 'VIT')}; c.magn.cur = 99999; ACT['atma-toggle'](); const x0 = c.lin.atmaHp;
  for (let i = 0; i < 4; i++) { c.exp = expToNext(c.level); ACT.levelup(); ACT['lv-auto'](); hideDice(); ACT['lv-ok'](); hideDice(); }
  const ok = c.atmaForm && c.lin.atmaHp === atmaExtra(c).hp && c.lin.atmaHp > x0; const r = validateChar(c).filter(x => x.g === 'HP e MP' && x.s === 'bad'); return ok && !r.length; })()`), await ev(`validateChar(activeChar()).filter(x => x.g === 'HP e MP')`));

// ═══ STAR SUMMONER ═══
await make('Star Summoner', 'Trapaceiro', 'Estrela'); await climb(8);
check('Star: +ABATE dá 2 + 1 a cada 4 níveis (nível 8: +4)', await ev(`(() => { const c = activeChar(); c.res.SP = 0; ${A('sp-gain', 'kill')}; const a = c.res.SP; ${A('sp-gain', 'assist')}; return a === 4 && c.res.SP === 7; })()`));
check('Star: melhorar Agi custa 5 × tier e vira "Agi +1" (T2)', await ev(`(() => { const c = activeChar(); c.res.SP = 100; const i = c.skills.findIndex(s => s.name === 'Agi'); ACT['sk-up']({ dataset: { arg: String(i) } }); return true; })()`) && await ev(`(() => { const c = activeChar(); const s = c.skills.find(s => /^Agi/.test(s.name)); return s.name === 'Agi +1' && s.tier === s.baseTier + 1 && c.res.SP === 100 - 5 * s.baseTier; })()`));
check('Star: máximo de 3 melhorias (tier sobe até baseTier + 3)', await ev(`(() => { const c = activeChar(); const i = c.skills.findIndex(s => /^Agi/.test(s.name)); for (let k = 0; k < 5; k++) ACT['sk-up']({ dataset: { arg: String(i) } }); const s = c.skills[i]; return s.up === 3 && s.name === 'Agi +3' && s.tier === s.baseTier + 3; })()`));
check('Star: o que a melhoria muda é anotado só pelo mestre (jogador lê)', await ev(`(() => { const c = activeChar(); const h = sessionStorage.getItem('mt-master'); const i = c.skills.findIndex(s => /^Agi/.test(s.name));
  sessionStorage.removeItem('mt-master'); go('status', 'lin'); const pl = !document.querySelector('#screen [data-bind="skills.' + i + '.upNote"]') && /ainda não anotou/.test(document.getElementById('screen').textContent);
  S.settings.masterHash = MASTER_HASH_DEFAULT; sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT); refresh(); const ms = !!document.querySelector('#screen [data-bind="skills.' + i + '.upNote"]');
  c.skills[i].upNote = 'dano 2d8 + MAG'; sessionStorage.removeItem('mt-master'); go('status', 'skills'); const shown = /Melhoria \\+3: dano 2d8/.test(document.getElementById('screen').textContent);
  if (h) sessionStorage.setItem('mt-master', h); refresh(); return pl && ms && shown; })()`));
check('Star: botão +1 aparece no cartão da habilidade (aba SKILLS)', await ev(`(() => { activeChar().skills.find(s => s.name === 'Dia').tier = 1; go('status', 'skills'); return !!document.querySelector('[data-act=sk-up]') && !!document.querySelector('[data-act=sk-reserve]'); })()`), await ev(`[UI.screen, JSON.stringify(UI.sub), activeChar().skills.map(s => s.name + ':' + s.tier + ':' + s.up), document.querySelector('#screen').textContent.slice(0, 300)]`));
check('Star: guardar é livre, retomar custa 2 × tier de SP', await ev(`(() => { const c = activeChar(); const i = c.skills.findIndex(s => s.name === 'Dia'); c.skills[i].tier = 1; const sp = c.res.SP; ACT['sk-reserve']({ dataset: { arg: String(i) } }); const g = c.skills[i].reserve && c.res.SP === sp; ACT['sk-reserve']({ dataset: { arg: String(i) } }); return g && !c.skills[i].reserve && c.res.SP === sp - 2 * c.skills[i].tier; })()`));
check('Star: demônio no nível máximo de habilidades dá SP e abre o Demon Whisper', await (async () => {
  await ev(`(() => { const c = activeChar(); c.res.SP = 0; const src = S.compendium.find(d => d.skills.length >= 2 && d.lvMax > d.level) || S.compendium[0]; const d = normalizeDemon(deep(src)); d.id = uid(); d.level = num(d.lvMax) - 1; c.demons.push(d); UI.dlv = { id: d.id, random: ['FOR', 'VIT', 'TEC'], pick: 'AGI', muts: [], hp: 1, mp: 1, hpR: { total: 1, text: '' }, mpR: { total: 1, text: '' } }; renderDemonLevel(); ACT['dlv-ok'](); return true; })()`);
  await sleep(200);
  return ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); return c.res.SP === Math.min(spMaxOf(c), d.level + 2 + 2) && /DEMON WHISPER/.test(document.getElementById('modal-root').textContent); })()`);
})());
check('Star: Demon Whisper ensina as marcadas e não abre de novo', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); const n = c.skills.length; const marked = document.querySelectorAll('input[name=wh]:checked').length; ACT['whisper-ok']({ dataset: { arg: d.id } }); return d.whispered && c.skills.length === n + marked; })()`));
check('Star: invocar custa SP e a manutenção de 4 horas cobra de novo', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); c.res.SP = 50; ACT['dm-summon']({ dataset: { arg: d.id } }); const cost = Math.ceil(d.level / 2) + 1; const a = c.res.SP; ACT['dm-upkeep']({ dataset: { arg: d.id } }); return d.summoned && a === 50 - cost && c.res.SP === 50 - 2 * cost; })()`));
check('Star: EXP do combate 150% invocado aprendendo, 50% no espectro', await ev(`(() => { const c = activeChar(); const d0 = c.demons.at(-1); const d1 = newDemon({ name: 'Guardado', level: 1, lvMax: 9 }); c.demons.push(d1); d0.lvMax = d0.level + 5;
  const r = expShare(c, 100); const a = r.demons.find(x => x.d === d0).p, b = r.demons.find(x => x.d === d1).p; UI.expIn = 100; ACT['exp-split'](); document.getElementById('exp-in').value = 100; const e0 = c.exp, x0 = num(d0.exp), x1 = num(d1.exp); ACT['exp-split-ok']();
  return a === 1.5 && b === 0.5 && c.exp === e0 + 100 && d0.exp === x0 + 150 && d1.exp === x1 + 50; })()`));

// ═══ DEVIL SUMMONER ═══
await make('Devil Summoner', 'Guardião', 'Caçador'); await climb(5);
check('Devil: contrato com demônio acima do nível é recusado', await ev(`(() => { const c = activeChar(); const hi = S.compendium.find(d => d.level > c.level); if (!hi) return true; ACT['dm-from-comp'](); document.getElementById('dmc').value = hi.id; const n = c.demons.length; ACT['dm-from-comp-ok'](); closeModal(); return c.demons.length === n; })()`));
check('Devil: contrato no nível certo entra e guarda o nível do contrato', await ev(`(() => { const c = activeChar(); const ok = S.compendium.filter(d => d.level <= c.level); for (const s of ok.slice(0, 3)) { ACT['dm-from-comp'](); document.getElementById('dmc').value = s.id; ACT['dm-from-comp-ok'](); } return c.demons.length === Math.min(3, ok.length) && c.demons.every(d => d.contractAt === 5); })()`));
check('Devil: demônio que passou do nível depois do contrato não é erro', await ev(`(() => { const c = activeChar(); const d = c.demons[0]; d.level = 20; const r = validateChar(c); d.level = d.lvAtContract; return !r.some(x => x.s === 'bad' && x.g === 'Demônios') && r.some(x => /Passaram do seu nível/.test(x.t)); })()`));
check('Devil: manutenção de 1 hora paga primeiro com a MAGn alocada', await ev(`(() => { const c = activeChar(); const d = c.demons[0]; d.magnCost = 100; c.magn.cur = 1000; c.macca = 9999; ACT['dm-summon']({ dataset: { arg: d.id } }); const m1 = c.magn.cur; go('status', 'dm'); document.getElementById('alloc-' + d.id).value = 150; ACT['dm-alloc']({ dataset: { arg: d.id } });
  ACT['dm-upkeep']({ dataset: { arg: d.id } }); const a = d.alloc === 50 && c.magn.cur === m1 - 150; ACT['dm-upkeep']({ dataset: { arg: d.id } }); return a && d.alloc === 0 && c.magn.cur === m1 - 150 - 50; })()`));
check('Devil: invocar, manutenção e ceifar ficam na ficha (aba DEMÔNIOS)', await ev(`(() => { go('status', 'dm'); const s = document.getElementById('screen'); const inSheet = !!s.querySelector('[data-act=reap]') && !!s.querySelector('[data-act=dm-upkeep]') && !!s.querySelector('[data-act=exp-split]'); go('demons'); const link = !!document.querySelector('#screen [data-act=go-dm-panel]'); return inSheet && link; })()`));
check('aba DEMÔNIOS da ficha só nas linhagens que invocam', await ev(`(() => { const c = activeChar(); const has = l => sheetTabsOf({ ...c, lineage: l }).some(t => t[0] === 'dm');
  return ['Devil Summoner', 'Star Summoner', 'Demi-Fiend'].every(has) && !['Elysium Traveler', 'Thenian', 'Atma Avatar', 'Demon Gazer'].some(has); })()`),
  await ev(`LINEAGES.map(l => l.n + ':' + !!l.demons).join(' ')`));
check('Devil: "mestre deixou" só aparece para o mestre e libera no validador', await ev(`(() => { const c = activeChar(); const h = sessionStorage.getItem('mt-master'); const d = c.demons[0]; const keep = [d.lvAtContract, d.contractAt, d.gmOk];
  d.lvAtContract = c.level + 3; d.contractAt = c.level; d.gmOk = false;
  sessionStorage.removeItem('mt-master'); go('status', 'dm'); const hidden = !document.querySelector('#screen [data-act-change=dm-gmok]'); ACT['dm-gmok']({ checked: true, dataset: { arg: d.id } }); const refused = !d.gmOk;
  const bad1 = validateChar(c).some(x => x.s === 'bad' && x.g === 'Demônios');
  S.settings.masterHash = MASTER_HASH_DEFAULT; sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT); refresh(); const box = document.querySelector('#screen [data-act-change=dm-gmok]'); box.checked = true; ACT['dm-gmok'](box);
  const ok = d.gmOk === true && !validateChar(c).some(x => x.s === 'bad' && x.g === 'Demônios') && /MESTRE DEIXOU/.test(document.getElementById('screen').textContent);
  [d.lvAtContract, d.contractAt, d.gmOk] = keep; if (h) sessionStorage.setItem('mt-master', h); else sessionStorage.removeItem('mt-master'); refresh();
  return hidden && refused && bad1 && ok; })()`));
check('Devil: EXP metade para você, metade para cada invocado com ajuste de nível', await ev(`(() => { const c = activeChar(); const d = c.demons[0]; d.level = c.level - 1; const r = expShare(c, 200); return r.char === 100 && r.base === 100 && r.demons.length === 1 && r.demons[0].p === 1.5; })()`));
check('Devil: ceifar dá 50% do custo de MAGn', await ev(`(() => { const c = activeChar(); ACT.reap(); const v = S.compendium.find(d => num(d.magnCost) > 0); document.getElementById('reap-d').value = v.id; const m = c.magn.cur; ACT['reap-ok'](); return c.magn.cur === m + Math.round(v.magnCost * 0.5); })()`));
check('Devil: estoque cheio recusa contrato', await ev(`(() => { const c = activeChar(); while (c.demons.length < demonLimits(c).stock) c.demons.push(newDemon({ name: 'X' })); ACT['dm-from-comp'](); const lo = S.compendium.find(d => d.level <= c.level); document.getElementById('dmc').value = lo.id; const n = c.demons.length; ACT['dm-from-comp-ok'](); closeModal(); return c.demons.length === n; })()`));

// ═══ DEMON GAZER ═══
await make('Demon Gazer', 'Polímata', 'Olhos'); await climb(4);
const keyDemon = await ev(`(S.compendium.find(d => d.key && d.key.skills && d.key.skills.length) || S.compendium[0]).id`);
check('Gazer: + DEMON KEY do compêndio traz traços e skills com custo', await ev(`(() => { const c = activeChar(); ACT['key-add'](); document.getElementById('key-d').value = '${keyDemon}'; ACT['key-add-ok'](); const k = c.keys[0]; return c.keys.length === 1 && k.skills.length > 0 && c.lin.keyOn === k.id; })()`));
check('Gazer: chave repetida soma desconto de 25% em vez de ocupar slot', await ev(`(() => { const c = activeChar(); ACT['key-add'](); document.getElementById('key-d').value = '${keyDemon}'; ACT['key-add-ok'](); const k = c.keys[0]; k.skills[0].magn = 400; return c.keys.length === 1 && k.dupes === 1 && keySkillCost(k, k.skills[0]) === 300; })()`));
check('Gazer: aprender skill da chave gasta MAGn com desconto', await ev(`(() => { const c = activeChar(); const k = c.keys[0]; k.skills[0].name = 'Bufu'; c.magn.cur = 1000; ACT['key-learn']({ dataset: { arg: k.id + '|0' } }); return k.skills[0].learned && c.magn.cur === 700 && c.skills.some(s => s.name === 'Bufu'); })()`));
check('Gazer: chave equipada aparece no resumo com Gaze e Bolt', await ev(`(() => { go('status', 'resumo'); const v = document.querySelector('.vitals .vt.kg'); return !!v && !!v.querySelector('select') && !!v.querySelector('[data-act=gaze]') && !!v.querySelector('[data-act=bolt]'); })()`));
check('Gaze: paga o valor do demônio e abre 3 rodadas; RODADA conta; fecha com 4 de recarga', await ev(`(() => { const c = activeChar(); c.magn.cur = 5000; ACT.gaze(); const d = S.compendium.find(x => num(x.magnCost) > 0); document.getElementById('gaze-d').value = d.id; ACT['gaze-pay']();
  const paid = c.magn.cur === 5000 - d.magnCost && c.lin.gaze.rounds === 3; ACT['fx-round'](); ACT['fx-round'](); const two = c.lin.gaze && c.lin.gaze.rounds === 1; ACT['fx-round'](); return paid && two && !c.lin.gaze && c.lin.gazeCd === 4; })()`));
check('Gaze: absorver dentro das 3 rodadas vira Demon Key', await ev(`(() => { const c = activeChar(); c.lin.gazeCd = 0; c.magn.cur = 5000; ACT.gaze(); const d = S.compendium.find(x => num(x.magnCost) > 0 && x.id !== '${keyDemon}'); document.getElementById('gaze-d').value = d.id; ACT['gaze-pay'](); const n = c.keys.length; ACT['gaze-absorb'](); return c.keys.length === n + 1 && !c.lin.gaze; })()`));
check('Gaze: não pagar deixa 1 hora de recarga', await ev(`(() => { const c = activeChar(); c.lin.gazeCd = 0; ACT.gaze(); ACT['gaze-no'](); go('status', 'resumo'); return c.lin.gazeCd === -1 && document.querySelector('.vitals [data-act=gaze]').disabled; })()`));
check('Gazer Bolt: só com elemento resistido; cobra base + dano e entra em recarga', await ev(`(() => { const c = activeChar(); AFFS.forEach(a => { c.aff[a].v = Math.min(0, c.aff[a].v); c.aff[a].rel = ''; }); c.lin.keyOn = ''; ACT.bolt(); const blocked = !document.getElementById('bolt-el');
  c.aff.Gelo.v = 1; ACT.bolt(); document.getElementById('bolt-n').value = 1; c.magn.cur = 5000; ACT['bolt-go'](); hideDice(); const spent = 5000 - c.magn.cur; const base = 30 + 5 * c.level; const n = 4 + Math.floor(c.level / 4);
  return blocked && spent >= base + n && spent <= base + 6 * n && c.lin.boltCd === 3; })()`));
check('Gazer Bolt: 3 rodadas de recarga', await ev(`(() => { const c = activeChar(); ACT['fx-round'](); ACT['fx-round'](); const a = c.lin.boltCd === 1; ACT['fx-round'](); return a && c.lin.boltCd === 0; })()`));

// ═══ ELYSIUM TRAVELER ═══
await make('Elysium Traveler', 'Feiticeiro', 'Viajante'); await climb(6);
check('Él: Fortalecer gasta 1 e trava o Él por 2 rodadas', await ev(`(() => { const c = activeChar(); c.res.EL = 10; ${A('el-power', 'adv')}; const a = c.res.EL === 9 && c.lin.elCd === 2; ${A('el-power', 'act')}; const b = c.res.EL === 9; ACT['fx-round'](); ACT['fx-round'](); ${A('el-power', 'act')}; return a && b && c.res.EL === 7; })()`));
check('Él: Revigorar também respeita a recarga', await ev(`(() => { const c = activeChar(); c.hp.cur = 1; ${A('el-use', '1')}; return c.hp.cur === 1 && c.res.EL === 7; })()`));
check('Él: descanso longo zera a recarga e recupera 3 + nível/3', await ev(`(() => { const c = activeChar(); c.res.EL = 0; ACT['el-rest'](); return c.res.EL === 5 && c.lin.elCd === 0; })()`));
check('Él: essência de Guardião Nv 10 dá 5; de Elysium Nv 4 dá 4', await ev(`(() => { const c = activeChar(); c.res.EL = 0; ACT['el-menu'](); document.getElementById('el-lv').value = 10; ${A('el-absorb', 'guard')}; const a = c.res.EL; ACT['el-menu'](); document.getElementById('el-lv').value = 4; ${A('el-absorb', 'ely')}; return a === 5 && c.res.EL === 9; })()`));
check('Él: Conhecimento dos que se foram rola d(N) e ensina ou devolve', await ev(`(() => { const c = activeChar(); c.res.EL = 10; ACT['el-menu'](); const d = S.compendium.find(x => x.skills.length >= 2); document.getElementById('el-dead').value = d.id; ACT['el-learn'](); hideDice();
  const modal = document.querySelector('[data-act=el-learn-ok]'); if (modal) { const n = c.skills.length; ACT['el-learn-ok'](); return c.res.EL === 8 && c.skills.length === n + 1; } return c.res.EL === 10 || c.res.EL === 8; })()`));
check('Él: dar Él para outro Elysium (até 5)', await ev(`(() => { const c = activeChar(); const id = c.id; c.res.EL = 8; wizNew(); const z = WIZ; z.c.name = 'Outro'; z.c.lineage = 'Elysium Traveler'; S.chars.push(normalizeChar(deep(z.c))); const o = S.chars.at(-1); o.res.EL = 0; S.activeId = id; ACT['el-menu'](); document.getElementById('el-to').value = o.id; document.getElementById('el-n').value = 9; ACT['el-give'](); return c.res.EL === 3 && o.res.EL === 5; })()`));
check('Bênção: sai na subida do nível 5 e nunca é a mutação 6 (200 rolagens)', await ev(`(() => { const c = activeChar(); const b = c.lin.blessings[0]; let six = 0; for (let i = 0; i < 200; i++) if (mutRoll(c, { noSix: true }).r === 6) six++; hideDice();
  return c.level >= 5 && b && b.lv === 5 && b.r >= 1 && b.r <= 5 && !elyBlessPending(c).length && six === 0; })()`), await ev(`[activeChar().level, activeChar().lin.blessings]`));

// ═══ ATMA AVATAR ═══
await make('Atma Avatar', 'Batedor', 'Fera'); await climb(3);
check('Atma: transformar cobra MAGn/SAN e soma HP e MP da forma', await ev(`(() => { const c = activeChar(); c.magn.cur = 5000; c.res.SAN = 100; const h = c.hp.max, m = c.mp.max; const x = atmaExtra(c); ACT['atma-toggle']();
  return c.atmaForm && c.magn.cur === 5000 - (35 + 7 * c.level) && c.res.SAN === 95 && c.hp.max === h + x.hp && c.mp.max === m + x.mp && x.hp >= 2; })()`));
check('Atma: RODADA cobra; ABATE deixa a próxima rodada de graça', await ev(`(() => { const c = activeChar(); const m = c.magn.cur; ACT['atma-round'](); const a = c.magn.cur === m - (5 + 3 * c.level) && c.res.SAN === 93; ACT['atma-kill'](); const m2 = c.magn.cur; ACT['atma-round'](); return a && c.magn.cur === m2 && c.res.SAN === 93 && c.lin.atmaImmune === 0; })()`));
check('Atma: a rodada do combate cobra sozinha', await ev(`(() => { const c = activeChar(); S.combat = { round: 1, turn: 0, list: [{ id: 'x1', kind: 'char', ref: c.id, init: 10, effects: [] }] }; const m = c.magn.cur; ACT['cmb-round'](); const ok = c.magn.cur === m - (5 + 3 * c.level); S.combat = { round: 1, turn: 0, list: [] }; return ok; })()`));
check('Atma: destransformar tira o extra da forma', await ev(`(() => { const c = activeChar(); const x = c.lin.atmaHp; const h = c.hp.max; ACT['atma-toggle'](); return !c.atmaForm && c.hp.max === h - x && c.lin.atmaHp === 0 && c.hp.cur <= c.hp.max; })()`));
check('Atma: mantra recebe o AP na ordem e ensina a habilidade', await ev(`(() => { const c = activeChar(); ACT['mantra-add'](); document.getElementById('mt-n').value = 'Fogo Interno'; document.getElementById('mt-s').value = 'Bufu (1)\\nMabufu (2)'; ACT['mantra-add-ok']();
  atmaGainAP(c, 2, 'teste'); const m = c.mantras[0]; return m.skills[0].paid === 1 && m.skills[1].paid === 1 && c.skills.some(s => s.name === 'Bufu') && !c.skills.some(s => s.name === 'Mabufu'); })()`));
check('Atma: habilidade de tier travado entra adormecida', await ev(`(() => { const c = activeChar(); const hi = dbSkills().find(s => s.tier && !skillCanLearn(c, s) && skillTierNeed(c, s) !== Infinity && !c.skills.some(x => x.name === s.name)); c.mantras[0].skills.push({ name: hi.name, ap: 1, paid: 0 }); atmaGainAP(c, 2, 'teste'); const s = c.skills.find(x => x.name === hi.name); return !!s && s.dormant === true; })()`));
check('Atma: mantra completo desperdiça o AP', await ev(`(() => { const c = activeChar(); const n = S.log.length; atmaGainAP(c, 3, 'teste'); return /desperdiçado/.test(S.log.at(-1).h) && c.res.AP === 0; })()`));
check('Atma: devorar um demônio dá SAN 8, a MAGn do custo e 1 AP', await ev(`(() => { const c = activeChar(); c.res.SAN = 50; ACT['atma-devour'](); const d = S.compendium.find(x => num(x.magnCost) > 0); document.getElementById('dv-t').value = 'Demônio'; document.getElementById('dv-d').value = d.id; document.getElementById('dv-lv').value = c.level; ACT['dv-prev']();
  const m = c.magn.cur; c.lin.mantraOn = ''; c.mantras = []; ACT['dv-ok'](); return c.res.SAN === 58 && c.magn.cur === m + d.magnCost && c.res.AP === 1; })()`));
check('Atma: alvo 5 níveis abaixo não dá AP', await ev(`(() => { const c = activeChar(); c.level = 10; ACT['atma-devour'](); document.getElementById('dv-t').value = 'Devil Summoner'; document.getElementById('dv-lv').value = 5; const r = devourCalc(c); c.level = 3; closeModal(); return r.ap === 0 && r.san === 8; })()`));
check('Atma: 100 MAGn → 8 SAN só 5 vezes por dia', await ev(`(() => { const c = activeChar(); c.magn.cur = 5000; c.res.SAN = 10; for (let i = 0; i < 7; i++) ACT['atma-magn-san'](); const a = c.res.SAN === 50 && c.lin.sanDay === 5; ACT['atma-new-day'](); ACT['atma-magn-san'](); return a && c.res.SAN === 58; })()`));
check('Atma: cair inconsciente tira 30 de Sanidade', await ev(`(() => { const c = activeChar(); c.res.SAN = 58; c.death.down = false; c.hp.cur = 0; applyHpState(c); const ok = c.res.SAN === 28; c.hp.cur = c.hp.max; c.death.down = false; return ok; })()`));
check('Atma: Sanidade baixa mostra FÚRIA no resumo', await ev(`(() => { const c = activeChar(); c.res.SAN = 12; go('status', 'resumo'); return !!document.querySelector('.vitals [data-act=atma-fury]') && /FÚRIA/.test(document.querySelector('.vitals').textContent); })()`));

// ═══ DEMI-FIEND ═══
await make('Demi-Fiend', 'Guardião', 'Meio'); await climb(5);
check('Demi-Fiend: EXP 175% para demônio de nível menor', await ev(`(() => { const c = activeChar(); const d = newDemon({ name: 'Pequeno', level: 2, summoned: true }); c.demons.push(d); const r = expShare(c, 100); return r.char === 100 && r.demons[0].p === 1.75; })()`));
check('Demi-Fiend: manutenção a cada 3 horas cobra MAGn e Macca', await ev(`(() => { const c = activeChar(); const d = c.demons[0]; d.magnCost = 50; d.maccaCost = 20; c.magn.cur = 500; c.macca = 100; ACT['dm-upkeep']({ dataset: { arg: d.id } }); return c.magn.cur === 450 && c.macca === 80; })()`));
check('Demi-Fiend: Sussurro ensina só UMA habilidade', await ev(`(() => { const c = activeChar(); const d = c.demons[0]; d.skills = ['Zio', 'Garu'].map(n => ({ ...deep(findSkill(n)), slot: 'A' })); openWhisper(c, d); const radios = document.querySelectorAll('input[name=wh][type=radio]'); radios[0].checked = true; const n = c.skills.length; ACT['whisper-ok']({ dataset: { arg: d.id } }); return radios.length === 2 && c.skills.length === n + 1 && d.whispered; })()`));
check('Demi-Fiend: Contrato Demoníaco exige troca dos dois lados', await ev(`(() => { const c = activeChar(); const o = S.chars.find(x => x !== c); o.mp.cur = 50; c.hp.cur = 40; ACT['demi-contract'](); document.getElementById('ct-who').value = o.id; document.getElementById('ct-gr').value = 'HP'; document.getElementById('ct-gv').value = 10; document.getElementById('ct-rr').value = 'MP'; document.getElementById('ct-rv').value = 0; ACT['demi-contract-ok']();
  const refused = c.hp.cur === 40; document.getElementById('ct-rv').value = 20; const m = c.mp.cur, oh = o.hp.cur; ACT['demi-contract-ok'](); return refused && c.hp.cur === 30 && c.mp.cur === m + 20 && o.mp.cur === 30 && o.hp.cur === oh + 10; })()`));

// ═══ THENIAN ═══
await make('Thenian', 'Batedor', 'Lobo'); await climb(4);
check('Thenian: característica de demônio custa 10 × nível + 60 de MAGn', await ev(`(() => { const c = activeChar(); c.magn.cur = 5000; ACT['dtrait-add'](); const d = S.compendium.find(x => x.traits.length && x.lvMax > x.level) || S.compendium.find(x => x.traits.length); document.getElementById('dt-d').value = d.id; ACT['dt-prev'](); ACT['dtrait-add-ok']();
  return c.dtraits.length === 1 && c.magn.cur === 5000 - (10 * d.level + 60) && c.dtraits[0].demon === d.name; })()`));
check('Thenian: só 4 slots', await ev(`(() => { const c = activeChar(); while (c.dtraits.length < 4) c.dtraits.push({ ...c.dtraits[0], id: uid() }); ACT['dtrait-add'](); const open = !!document.getElementById('dt-d'); closeModal(); c.dtraits = c.dtraits.slice(0, 1); return !open; })()`));
check('Thenian: invocação temporária custa o custo + 45 por nível aumentado e dura 3 rodadas', await ev(`(() => { const c = activeChar(); const t = c.dtraits[0]; t.lvInit = 1; t.lvMax = 3; t.magnCost = 40; c.magn.cur = 1000; ACT['then-temp']({ dataset: { arg: t.id } });
  const ok = c.magn.cur === 1000 - (40 + 45 * 2) && c.lin.temp.lv === 3; ACT['fx-round'](); ACT['fx-round'](); ACT['fx-round'](); return ok && !c.lin.temp; })()`));
check('Thenian: aprender habilidade custa nível máximo do demônio + 25 × tier', await ev(`(() => { const c = activeChar(); c.magn.cur = 5000; ACT['then-learn'](); const d = S.compendium.find(x => x.skills.some(s => s.tier === 1 && !c.skills.some(k => k.name === s.name))); document.getElementById('tl-d').value = d.id; ACT['tl-prev']();
  const j = d.skills.findIndex(s => s.tier === 1 && !c.skills.some(k => k.name === s.name)); document.getElementById('tl-s').value = j; ACT['then-learn-ok'](); return c.magn.cur === 5000 - (num(d.lvMax) + 25) && c.skills.some(s => s.name === d.skills[j].name); })()`));
check('Thenian: aba LINHAGEM com raça, características e botões', await ev(`(() => { go('status', 'lin'); const t = document.body.textContent; return /CARACTERÍSTICAS DE DEMÔNIOS/.test(t) && !!document.querySelector('[data-act=then-learn]') && !!document.querySelector('[data-act=dtrait-add]'); })()`));

// ═══ telas de linhagem abrem sem erro ═══
check('aba LINHAGEM e resumo abrem em todas as linhagens', await ev(`(() => { const c = activeChar(); const out = []; ${JSON.stringify(LINS.map(x => x[0]))}.forEach(l => { c.lineage = l; go('status', 'lin'); if (/ERRO NO PROGRAMA/.test(document.querySelector('#screen').textContent)) out.push(l + ' lin'); go('status', 'resumo'); if (/ERRO NO PROGRAMA/.test(document.querySelector('#screen').textContent)) out.push(l + ' resumo'); }); c.lineage = 'Thenian'; return !out.length; })()`), await ev(`(() => { const c = activeChar(); const out = [document.querySelector('#screen').textContent.indexOf('ERRO NO PROGRAMA'), (document.body.textContent.match(/.{80}ERRO NO PROGRAMA.{120}/s) || [''])[0]]; for (const l of ['Star Summoner','Devil Summoner','Demon Gazer','Elysium Traveler','Atma Avatar','Demi-Fiend','Thenian']) { c.lineage = l; try { sheetLineage(c); lineageResHTML(c, derived(c), (a,b,x,y='') => x + y); } catch (e) { out.push(l + ': ' + e.message); } } c.lineage = 'Thenian'; return out; })()`));
await ev(`(() => { closeModal(); hideDice(); return true; })()`);
check('nenhum erro de console', await ev(`(window.__errs || []).length === 0`), await ev(`window.__errs`));
await app.finish();
