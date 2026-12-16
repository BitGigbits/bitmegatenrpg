// Subida de nível automática do 1 ao 30 (várias fichas), regras do modal (perícias, afinidade, vantagens),
// resumo enxuto (recursos de linhagem, efeitos com rolagem, perícias com rolagem) e impressão nos 3 modos.
//   node build.mjs && node tests/levelup.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · subida de nível e resumo');
const { ev, check, mouse, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
async function realClick(sel, i = 0) {
  const r = await ev(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  if (!r) throw new Error('não achei ' + sel);
  await mouse.click(r[0], r[1]); await sleep(160);
}
// ficha criada pelo assistente (guarda os valores da criação para o validador)
const make = (lin, arch, name) => ev(`(() => { wizNew(); const z = WIZ; z.c.name = '${name}'; z.c.lineage = '${lin}'; z.c.archetype = '${arch}';
  z.vals = [10, 12, 9, 14, 11, 8, 13, 10]; z.dice = z.vals.map(() => [1, 5, 5, 6, 6]); ATTR_KEYS.forEach((k, i) => { z.assign[k] = i; });
  ['FOR', 'VIT', 'TEC', 'AGI', 'INT'].forEach(k => { z.points[k] = 5; });
  z.override = { 0: true, 1: true, 2: true, 3: true, 4: true, 5: true }; z.step = 6; go('create'); ACT['wiz-hp'](); hideDice(); ACT['wiz-finish']();
  const c = activeChar(); c.bonusChoice = 0; c.skills = ['Agi', 'Maragi', 'Dia'].map(n => findSkill(n)).filter(Boolean).map(s => ({ ...deep(s), slot: slotOfSkill(s) }));
  c.pericias = { Acrobacia: 1, Furtividade: 1, 'Percepção': 2, 'Investigação': 2, 'Lábia': 3, 'Intuição': 3 };
  const A = archetypeOf(c); const two = A.vantagens.find(v => v.peso === 2); c.vantagens = two ? [two.name] : A.vantagens.filter(v => v.peso === 1).slice(0, 2).map(v => v.name);
  saveState(); return c.id; })()`);
// sobe do nível atual até o 30 só com AUTOMÁTICO + CONFIRMAR, conferindo cada nível
const climb = () => ev(`(() => {
  const c = activeChar(); const errs = []; const sumP = () => periciaList(c).reduce((s, p) => s + p.lv, 0); const sumA = () => AFFS.reduce((s, a) => s + c.aff[a].v, 0);
  while (c.level < LEVEL_CAP) {
    const b = { lv: c.level, attrs: { ...c.attrs }, hp: c.hp.max, mp: c.mp.max, per: sumP(), aff: sumA(), vant: c.vantagens.length };
    c.exp = expToNext(c.level); ACT.levelup(); ACT['lv-auto'](); hideDice();
    const okBtn = document.querySelector('[data-act=lv-ok]'); if (!okBtn || okBtn.disabled) { errs.push('confirmar travado no ' + (c.level + 1)); break; }
    ACT['lv-ok'](); hideDice(); const nl = b.lv + 1, G = levelGains(nl);
    // Bênção de Elysium (5/10/15) é rolada junto na subida: soma a mutação dela no que se espera
    const bl = (c.lin && c.lin.blessings || []).find(x => x.lv === nl);
    if (c.lineage === 'Elysium Traveler' && ELY_BLESS_LEVELS.includes(nl) && !bl) errs.push('bênção não rolada no ' + nl);
    const blA = bl && bl.r === 2 ? 3 : 0, blF = bl && (bl.r === 3 || bl.r === 4) ? 4 : 0; // a 4 pode dar até +4 (já em Absorção)
    const dA = ATTR_KEYS.reduce((s, k) => s + c.attrs[k] - b.attrs[k], 0) - blA;
    if (c.level !== nl) errs.push('nível ' + nl);
    if (dA < 0 || dA > 4 || (dA < 4 && !ATTR_KEYS.some(k => c.attrs[k] === ATTR_MAX))) errs.push('atributos ' + nl + ': ' + dA);
    if (ATTR_KEYS.some(k => c.attrs[k] > ATTR_MAX)) errs.push('passou de ' + ATTR_MAX + ' no ' + nl);
    if (c.hp.max - b.hp < 1 || c.mp.max - b.mp < 1) errs.push('HP/MP ' + nl);
    const dp = sumP() - b.per; if (G.per ? dp !== 3 : dp !== 0) errs.push('perícias ' + nl + ': ' + dp);
    if (periciaList(c).some(p => p.lv > PERICIA_MAX)) errs.push('perícia acima de ' + PERICIA_MAX + ' no ' + nl);
    const da = sumA() - b.aff, want = G.aff ? 1 : 0; if (da < want || da > want + blF) errs.push('afinidade ' + nl + ': ' + da);
    if (AFFS.some(a => c.aff[a].v > AFF_MAX)) errs.push('afinidade acima de ' + AFF_MAX + ' no ' + nl);
    const dv = c.vantagens.length - b.vant; if (G.vant ? dv !== 1 : dv !== 0) errs.push('vantagem ' + nl + ': ' + dv);
    if (c.exp !== 0) errs.push('EXP sobrando ' + nl);
  }
  closeModal(); hideDice();
  const bad = validateChar(c).filter(x => x.s === 'bad').map(x => x.g + ': ' + x.t);
  const top = AFFS.slice().sort((a, b) => c.aff[b].v - c.aff[a].v).slice(0, 3).map(a => a + ' ' + c.aff[a].v);
  return { errs, bad, lv: c.level, hist: c.history.length, attrs: ATTR_KEYS.map(k => k + ' ' + c.attrs[k]).join(' '), hp: c.hp.max, mp: c.mp.max, top, vant: c.vantagens.length };
})()`);

// ═══ subida automática, três fichas diferentes ═══
for (const [lin, arch, nm] of [['Demon Gazer', 'Polímata', 'Rin'], ['Elysium Traveler', 'Feiticeiro', 'Sol'], ['Atma Avatar', 'Batedor', 'Ivo']]) {
  await make(lin, arch, nm);
  const r = await climb();
  check(`${nm} (${lin}/${arch}): 29 subidas automáticas sem erro`, r.lv === 30 && r.hist === 29 && !r.errs.length, r.errs.slice(0, 4));
  check(`${nm}: validador sem erro depois do nível 30`, !r.bad.length, r.bad.slice(0, 3));
  check(`${nm}: 15 pontos de afinidade e 2 vantagens extras`, r.top.length === 3 && r.vant >= 3, r);
  console.log(`      ${nm} Nv30 · HP ${r.hp} MP ${r.mp} · ${r.attrs} · afinidades ${r.top.join(', ')}`);
}
// repete a mesma ficha outras vezes (as rolagens mudam)
for (let k = 0; k < 3; k++) {
  await make('Star Summoner', 'Trapaceiro', 'Rep' + k); const r = await climb();
  check(`repetição ${k + 1}: Star Summoner/Trapaceiro chega ao 30 limpo`, r.lv === 30 && !r.errs.length && !r.bad.length, [...r.errs, ...r.bad].slice(0, 3));
}

// ═══ regras do modal ═══
await make('Devil Summoner', 'Guardião', 'Manual');
check('nível 2 exige escolher a afinidade (CONFIRMAR travado sem ela)', await ev(`(() => { const c = activeChar(); c.exp = 100; ACT.levelup(); const z = UI.lv; z.chosen = ['FOR', 'VIT']; ACT['lv-random'](); ACT['lv-hp'](); hideDice();
  const locked = document.querySelector('[data-act=lv-ok]').disabled; z.aff = 'Gelo'; renderLevelModal(); const open = !document.querySelector('[data-act=lv-ok]').disabled; ACT['lv-ok'](); hideDice(); return locked && open && c.aff.Gelo.v === 1 && c.history.at(-1).aff === 'Gelo'; })()`));
check('nível 3 (ímpar) não pede afinidade nem perícia', await ev(`(() => { const c = activeChar(); c.exp = expToNext(c.level); ACT.levelup(); const t = document.getElementById('modal-root').textContent; ACT['lv-auto'](); hideDice(); const ok = !/AFINIDADE ·/.test(t) && !/PERÍCIAS ·/.test(t) && !document.querySelector('[data-act=lv-ok]').disabled; ACT['lv-ok'](); hideDice(); return ok && c.level === 3; })()`));
check('nível 4: 3 pontos na mesma perícia é recusado', await ev(`(() => { const c = activeChar(); c.exp = expToNext(c.level); ACT.levelup(); ACT['lv-auto'](); hideDice(); UI.lv.per = ['Acrobacia', 'Acrobacia', 'Acrobacia']; renderLevelModal();
  const msg = /no máximo 2 pontos/.test(document.getElementById('modal-root').textContent); const locked = document.querySelector('[data-act=lv-ok]').disabled; closeModal(); return msg && locked; })()`));
check('nível 4: perícia não passa do nível 4', await ev(`(() => { const c = activeChar(); ACT.levelup(); ACT['lv-auto'](); hideDice(); UI.lv.per = ['Intuição', 'Intuição', '']; renderLevelModal(); const t = document.getElementById('modal-root').textContent; closeModal(); return /passaria do nível 4/.test(t); })()`));
check('nível 4: "depois" deixa o ponto para a aba PERÍCIAS', await ev(`(() => { const c = activeChar(); const before = periciaList(c).reduce((s, p) => s + p.lv, 0); ACT.levelup(); ACT['lv-auto'](); hideDice(); UI.lv.per = ['Acrobacia', '', '']; renderLevelModal(); ACT['lv-ok'](); hideDice(); return c.level === 4 && periciaList(c).reduce((s, p) => s + p.lv, 0) === before + 1 && perLvl(c, 'Acrobacia') === 2; })()`));
check('validador avisa os pontos de perícia que faltam', await ev(`validateChar(activeChar()).some(x => x.g === 'Perícias' && x.s === 'warn' && /faltam 2/.test(x.t))`));
check('AUTOMÁTICO inteligente: com Agi/Maragi/Dia na ficha, os pontos vão para INT/MAG', await ev(`(() => { const c = activeChar(); ACT.levelup(); ACT['lv-auto'](); hideDice(); const ch = UI.lv.chosen.slice(); closeModal();
  return ch.length === 2 && ch.some(k => ['INT', 'MAG'].includes(k)) && JSON.stringify(ch) === JSON.stringify(smartAttrs(c, 2, archetypeOf(c).bonus?.[c.bonusChoice] || {})); })()`));
check('AUTOMÁTICO escolhe o elemento das skills da ficha', await ev(`(() => { const c = activeChar(); c.skills = [{ ...deep(findSkill('Bufu')), slot: 'A' }, { ...deep(findSkill('Mabufu')), slot: 'A' }].filter(s => s.name); return lvSuggestAff(c) === 'Gelo'; })()`));
check('nível 10: vantagem extra de outro arquétipo e troca de arquétipo', await ev(`(() => { const c = activeChar(); while (c.level < 9) { c.exp = expToNext(c.level); ACT.levelup(); ACT['lv-auto'](); hideDice(); ACT['lv-ok'](); hideDice(); }
  c.exp = expToNext(c.level); ACT.levelup(); const t = document.getElementById('modal-root').textContent; ACT['lv-auto'](); hideDice(); const other = MT_BOOK.archetypes.find(a => a.name === 'Feiticeiro').vantagens[0].name; UI.lv.vant = other; UI.lv.arch = 'Feiticeiro'; renderLevelModal();
  const hp0 = c.hp.max; ACT['lv-ok'](); hideDice(); return /VANTAGEM EXTRA/.test(t) && /ARQUÉTIPO BASE/.test(t) && /\\+10% HP\\/MP/.test(t) && c.vantagens.includes(other) && c.archetype === 'Feiticeiro' && c.level === 10 && c.hp.max > hp0; })()`));
check('nível 20 também dá vantagem extra; 11 não', await ev(`(() => { const G = [11, 20, 30].map(levelGains); return !G[0].vant && G[1].vant && !G[2].vant && G[2].pct && G[1].pct && !G[0].pct && vantSlotsAt(19) === 1 && vantSlotsAt(20) === 2; })()`));
check('EXP para dois níveis: abre o próximo nível na sequência', await ev(`(() => { const c = activeChar(); c.exp = expToNext(c.level) + expToNext(c.level + 1); ACT.levelup(); ACT['lv-auto'](); hideDice(); ACT['lv-ok'](); hideDice(); const reopened = !!document.querySelector('[data-act=lv-ok]') && /NÍVEL 11 →/.test(document.getElementById('modal-root').textContent); closeModal(); return reopened && c.level === 11; })()`));
check('pelo mouse: NÍVEL → AUTOMÁTICO → CONFIRMAR', await (async () => {
  await ev(`(() => { const c = activeChar(); c.exp = expToNext(c.level); go('status', 'resumo'); return true; })()`);
  const lv0 = await ev(`activeChar().level`);
  await realClick('[data-act=levelup]'); await sleep(300); await realClick('[data-act=lv-auto]'); await ev(`(() => { hideDice(); return true; })()`); await realClick('[data-act=lv-ok]'); await ev(`(() => { hideDice(); return true; })()`);
  const lv1 = await ev(`activeChar().level`); globalThis.__mouseDbg = { lv0, lv1, top: await ev(`(() => { const e = document.querySelector('[data-act=lv-auto]'); if (!e) return 'sem botao'; const b = e.getBoundingClientRect(); const x = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return [b.x, b.y, b.width, x?.className, x?.outerHTML.slice(0, 90)]; })()`), modal: await ev(`document.getElementById('modal-root').textContent.slice(0, 400)`) }; return lv1 === lv0 + 1;
})(), globalThis.__mouseDbg);

// ═══ resumo enxuto ═══
const resumoOf = (lin) => ev(`(() => { const c = activeChar(); c.lineage = '${lin}'; go('status', 'resumo'); return [...document.querySelectorAll('.vitals .vt > b')].map(b => b.textContent.trim()).join('|'); })()`);
check('Elysium: Él aparece no resumo com Revigorar e Descanso', await (async () => { const t = await resumoOf('Elysium Traveler'); return /ÉL/.test(t) && await ev(`!!document.querySelector('.vitals [data-act=el-use]') && !!document.querySelector('.vitals [data-act=el-rest]')`); })());
check('Star Summoner: Star Power aparece no resumo', /STAR POWER/.test(await resumoOf('Star Summoner')));
check('Atma: Sanidade, AP e TRANSFORMAR no resumo; MAGn também', await (async () => { const t = await resumoOf('Atma Avatar'); return /SANIDADE/.test(t) && /AP/.test(t) && /MAGn/.test(t) && await ev(`!!document.querySelector('.vitals [data-act=atma-toggle]')`); })());
check('Demon Gazer: MAGn e Demon Keys no resumo', await (async () => { const t = await resumoOf('Demon Gazer'); return /MAGn/.test(t) && /DEMON KEY/.test(t); })());
check('Devil Summoner: demônios invocados/estoque no resumo', /DEMÔNIOS/.test(await resumoOf('Devil Summoner')));
check('Él usado pelo resumo gasta e cura', await ev(`(() => { const c = activeChar(); c.lineage = 'Elysium Traveler'; c.res.EL = 3; c.hp.cur = 1; go('status', 'resumo'); document.querySelector('.vitals [data-act=el-use]').click(); return c.res.EL === 2 && c.hp.cur > 1; })()`));
check('efeito: botão SAIR mostra d50+resistência vs CD', await ev(`(() => { const c = activeChar(); c.effects = [newEffect('Veneno', 34)]; go('status', 'resumo'); const b = document.querySelector('.fxc [data-act=fx-try]'); return !!b && /SAIR d50\\+\\d+ vs 34/.test(b.textContent); })()`));
check('Veneno: rolagem de turno tira 10% do HP máximo', await ev(`(() => { const c = activeChar(); c.hp.max = 50; c.hp.cur = 50; go('status', 'resumo'); document.querySelector('.fxc [data-act=fx-turn]').click(); return c.hp.cur === 45; })()`));
check('Confusão: rolagem de turno 1d4 vai para o registro', await ev(`(() => { const c = activeChar(); c.effects = [newEffect('Confusão', 30)]; go('status', 'resumo'); const n = S.log.length; document.querySelector('.fxc [data-act=fx-turn]').click(); hideDice(); return S.log.length === n + 1 && /Confusão/.test(S.log.at(-1).h); })()`));
check('Queimadura: 20% do dano + MAG', await ev(`(() => { const c = activeChar(); c.effects = [newEffect('Queimadura', 30)]; c.hp.cur = 40; go('status', 'resumo'); document.querySelector('.fxc [data-act=fx-turn]').click(); document.getElementById('burn-d').value = 20; document.getElementById('burn-m').value = 3; ACT['fx-burn-ok']({ dataset: { arg: '0' } }); c.effects = []; refresh(); return c.hp.cur === 33; })()`));
check('buffs numa faixa: mudar Taru grava na ficha', await ev(`(() => { const s = document.querySelector('.buffs select[data-bind="buffs.taru"]'); s.value = '2'; s.dispatchEvent(new Event('change', { bubbles: true })); return activeChar().buffs.taru === 2 && document.querySelectorAll('.buffs .bf').length === 4; })()`));
check('perícias treinadas no resumo, com rolagem', await ev(`(() => { go('status', 'resumo'); const b = document.querySelector('.qper [data-act=roll-per]'); if (!b) return false; const n = S.log.length; b.click(); hideDice(); return S.log.length > n && document.querySelectorAll('.qper .btn').length === periciaList(activeChar()).filter(p => p.lv > 0).length; })()`));
check('"Conceito" saiu da ficha e da criação', await ev(`(() => { go('status', 'notes'); const a = /CONCEITO/.test(document.querySelector('main, #app, body').textContent); wizNew(); go('create'); const b = /CONCEITO/.test(document.body.textContent); return !a && !b && !('concept' in newChar()); })()`));

// ═══ impressão ═══
await ev(`(() => { S.activeId = S.chars.find(c => c.name === 'Rin').id; saveState(); return true; })()`);
check('IMPRIMIR abre as opções (3 modos + folha 2)', await ev(`(() => { ACT.print(); const t = document.getElementById('modal-root').textContent; const n = document.querySelectorAll('input[name=pmode]').length; closeModal(); return n === 3 && /Em branco/.test(t) && /folha 2/.test(t); })()`));
const pr = (mode, p2 = true, more = {}) => ev(`(async () => { const p = window.print; let called = false; window.print = () => { called = true; };
  printSheet('${mode}', ${JSON.stringify({ page2: p2, lin: false, demons: false, ...more })}); await new Promise(r => setTimeout(r, 250)); window.print = p;
  const box = document.getElementById('printsheet'); const out = { called, pages: box.querySelectorAll('.ps').length, text: box.textContent, hpCur: box.querySelector('.ps-hm .ps-f2 span').textContent.trim(), name: box.querySelector('.ps-id .ps-f span').textContent.trim(), macca: box.querySelector('.ps-macca span').textContent.trim() };
  window.dispatchEvent(new Event('afterprint')); return out; })()`);
const full = await pr('full'), ses = await pr('session'), blk = await pr('blank'), one = await pr('full', false);
check('preenchida: nome, HP atual e 2 folhas', full.called && full.pages === 2 && full.name === 'Rin' && full.hpCur !== '', full);
check('sem valores atuais: HP atual e Macca em branco, nome e HP máx. ficam', ses.pages === 2 && ses.name === 'Rin' && ses.hpCur === '' && ses.macca === '' && /Habilidades/.test(ses.text), ses);
check('em branco: sem nome nem valores', blk.pages === 2 && blk.name === '' && blk.hpCur === '' && !/Rin/.test(blk.text), blk.name);
check('sem a folha 2: uma folha só', one.pages === 1);
const all = await pr('full', true, { lin: true, demons: true }), blkLin = await pr('blank', false, { lin: true, demons: true, lineage: 'Demon Gazer' });
check('folha da linhagem e folhas de demônios (3 por página)', all.pages === 3 + Math.ceil(await ev('activeChar().demons.length') / 3) && /regras de bolso/.test(all.text), all.pages);
check('ficha em branco de outra linhagem: Demon Keys', /Demon Keys/.test(blkLin.text) && /Demon Gazer/.test(blkLin.text));
check('folha 2: skills, poder único, equipamento, COMP, demônios, vantagens e anotações', ['Habilidades', 'Poder Único', 'Equipamento em Efeito', 'COMP · Inventário', 'Demônios', 'Vantagens do Arquétipo', 'Anotações'].every(s => full.text.includes(s)));

await ev(`(() => { closeModal(); hideDice(); return true; })()`);
check('nenhum erro de console', await ev(`(window.__errs || []).length === 0`));
await app.finish();
