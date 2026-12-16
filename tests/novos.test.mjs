// Ajustes da rodada "Mais ajustes" (14 itens): botões ±, validador, saída de efeitos, inventário, token,
// nível de demônio, typos, recursos de demônio, ícones, rolagem das caixas, tabelas do livro, busca de skills e backups.
//   node build.mjs && node tests/novos.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · ajustes novos');
const { ev, check, mouse, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
async function realClick(sel, i = 0) {
  const r = await ev(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  if (!r) throw new Error('não achei ' + sel);
  await mouse.click(r[0], r[1]); await sleep(160);
}
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);

// personagem criado pelo assistente (guarda os valores da criação)
await ev(`(() => {
  wizNew(); const z = WIZ; z.c.name = 'Val'; z.c.lineage = 'Demon Gazer'; z.c.archetype = MT_BOOK.archetypes[0].name;
  z.vals = [10, 10, 10, 10, 10, 10, 10, 10]; z.dice = z.vals.map(() => [1, 5, 5, 6, 6]); ATTR_KEYS.forEach((k, i) => { z.assign[k] = i; });
  ['FOR', 'VIT', 'TEC', 'AGI', 'INT'].forEach(k => { z.points[k] = 5; });
  z.override = { 0: true, 1: true, 2: true, 3: true, 4: true, 5: true }; z.step = 6; go('create'); ACT['wiz-hp'](); hideDice(); ACT['wiz-finish'](); return true; })()`);
check('criação guarda os valores tirados (c.creation)', await ev(`(() => { const c = activeChar(); return c.name === 'Val' && !!c.creation && c.creation.vals.length === 8 && c.creation.attrs.FOR === c.attrs.FOR && c.creation.hp === c.hp.max; })()`));

// ═══ 1 · botões − e + ═══
await ev(`(() => { go('status', 'resumo'); return true; })()`);
const for0 = await ev(`activeChar().attrs.FOR`);
await realClick('.attr-row .stepper [data-act=bump][data-arg="1"]');
check('ficha: + aumenta o atributo', await ev(`activeChar().attrs.FOR`) === for0 + 1);
await realClick('.attr-row .stepper [data-act=bump][data-arg="-1"]');
await realClick('.attr-row .stepper [data-act=bump][data-arg="-1"]');
check('ficha: − diminui o atributo', await ev(`activeChar().attrs.FOR`) === for0 - 1);
check('ficha: − não passa do mínimo', await ev(`(() => { const c = activeChar(); c.attrs.SOR = 0; refresh(); const b = document.querySelectorAll('.attr-row')[7].querySelector('[data-act=bump][data-arg="-1"]'); b.click(); return activeChar().attrs.SOR === 0; })()`));
await ev(`(() => { const c = activeChar(); c.attrs.FOR = c.creation.attrs.FOR; c.attrs.SOR = c.creation.attrs.SOR; saveState(); refresh(); return true; })()`);
check('criação: pontos livres com − e +', await ev(`(() => { wizNew(); const z = WIZ; z.c.name = 'P'; z.vals = [9,9,9,9,9,9,9,9]; ATTR_KEYS.forEach((k, i) => { z.assign[k] = i; }); z.step = 1; go('create');
  const plus = () => document.querySelectorAll('[data-scope=wiz] .stepper [data-act=bump][data-arg="1"]')[0]; plus().click(); plus().click();
  document.querySelectorAll('[data-scope=wiz] .stepper [data-act=bump][data-arg="-1"]')[0].click(); return WIZ.points.FOR === 1; })()`));
check('criação: + respeita 5 por atributo e 25 no total', await ev(`(() => { const z = WIZ; z.points = { FOR: 5, VIT: 5, TEC: 5, AGI: 5, INT: 5, MAG: 0, CAR: 0, SOR: 0 }; refresh();
  document.querySelectorAll('[data-scope=wiz] .stepper [data-act=bump][data-arg="1"]')[5].click(); const tot = ATTR_KEYS.reduce((s, k) => s + z.points[k], 0);
  z.points.FOR = 4; refresh(); document.querySelectorAll('[data-scope=wiz] .stepper [data-act=bump][data-arg="1"]')[0].click(); document.querySelectorAll('[data-scope=wiz] .stepper [data-act=bump][data-arg="1"]')[0].click();
  return tot === 25 && z.points.MAG === 0 && z.points.FOR === 5; })()`));
await ev(`(() => { S.wizard = null; WIZ = null; S.activeId = S.chars.find(c => c.name === 'Val').id; return true; })()`);
check('demônio contratado tem − e +; o compêndio não', await ev(`(() => { const c = activeChar(); const d = normalizeDemon(deep(S.compendium[0])); d.id = uid(); c.demons.push(d); UI.demonSel = d.id; UI.sub.demons = 'stock'; go('demons');
  const own = document.querySelectorAll('.dsheet .attr-row .stepper').length; UI.sub.demons = 'comp'; refresh(); const comp = document.querySelectorAll('.dsheet .attr-row .stepper').length; UI.sub.demons = 'stock'; refresh(); return own === 8 && comp === 0; })()`));
check('demônio: + soma no atributo do demônio', await ev(`(() => { const d = activeChar().demons[0]; const v = d.attrs.FOR; document.querySelector('.dsheet .attr-row .stepper [data-act=bump][data-arg="1"]').click(); return activeChar().demons[0].attrs.FOR === v + 1; })()`));

// ═══ 2 · validador ═══
await ev(`(() => { const d = activeChar().demons[0]; d.attrs.FOR -= 1; activeChar().demons = []; go('status'); return true; })()`);
check('validador: ficha recém-criada não tem erro de atributo', await ev(`(() => { const r = validateChar(activeChar()); return !r.some(x => x.g === 'Atributos' && x.s === 'bad') && r.some(x => x.g === 'Atributos' && x.s === 'ok'); })()`), await ev(`validateChar(activeChar()).filter(x => x.s === 'bad')`));
check('validador: ponto a mais aparece como erro', await ev(`(() => { const c = activeChar(); c.attrs.CAR += 2; const r = validateChar(c); c.attrs.CAR -= 2; return r.some(x => x.g === 'Atributos' && x.s === 'bad' && /CAR \\+2/.test(x.t)); })()`));
check('validador: subida de nível pelo app continua batendo', await ev(`(() => { const c = activeChar(); ACT.levelup(); const z = UI.lv; z.chosen = ['FOR', 'VIT']; z.random = ['AGI', 'AGI']; ACT['lv-hp'](); ACT['lv-ok'](); const r = validateChar(c);
  return c.level === 2 && !r.some(x => (x.g === 'Atributos' || x.g === 'HP e MP' || x.g === 'Nível') && x.s === 'bad'); })()`), await ev(`validateChar(activeChar()).filter(x => x.s !== 'ok')`));
check('validador: nível mudado à mão vira aviso', await ev(`(() => { const c = activeChar(); c.level = 5; const r = validateChar(c); c.level = 2; return r.some(x => x.g === 'Nível' && x.s === 'warn'); })()`));
check('validador: regras da linhagem (Demon Gazer: MAGn e Demon Keys)', await ev(`(() => { const r = validateChar(activeChar()); return r.some(x => /MAGn máxima/.test(x.t)) && r.some(x => /Demon Keys/.test(x.t)); })()`));
check('validador: MAGn errada é erro', await ev(`(() => { const c = activeChar(); const m = c.magn.max; c.magn.max = 1; const r = validateChar(c); c.magn.max = m; return r.some(x => x.s === 'bad' && /MAGn/.test(x.t)); })()`));
check('validador: Devil Summoner com demônio acima do nível é erro', await ev(`(() => { const c = activeChar(); const old = c.lineage; c.lineage = 'Devil Summoner'; c.demons.push(newDemon({ name: 'Alto', level: 20 })); const r = validateChar(c); c.demons = []; c.lineage = old; return r.some(x => x.s === 'bad' && /Alto/.test(x.t)); })()`));
check('validador: Atma confere a forma; Thenian confere características', await ev(`(() => { const c = activeChar(); const old = c.lineage; c.lineage = 'Atma Avatar'; const a = validateChar(c).some(x => /Atma/.test(x.t));
  c.lineage = 'Thenian'; c.traitsText = 'a\\nb\\nc\\nd\\ne'; const t = validateChar(c).some(x => x.s === 'bad' && /Thenian/.test(x.t)); c.traitsText = ''; c.lineage = old; return a && t; })()`));
check('validador: ficha sem criação avisa e aceita referência', await ev(`(() => { const c = newChar(); c.name = 'Branca'; S.chars.push(c); S.activeId = c.id; const r1 = validateChar(c).some(x => x.s === 'warn' && /criação/.test(x.t));
  c.creation = { t: Date.now(), manual: true, level: c.level, attrs: { ...c.attrs }, hp: c.hp.max, mp: c.mp.max }; const r2 = validateChar(c).some(x => x.g === 'Atributos' && x.s === 'ok'); S.chars.pop(); S.activeId = S.chars[0].id; return r1 && r2; })()`));
await ev(`(() => { go('status'); return true; })()`);
await realClick('[data-act=validate]');
check('botão VALIDAR FICHA abre o relatório', await ev(`!!document.querySelector('.valbox') && document.querySelectorAll('.vrow').length > 5`));
await ev(`(() => { closeModal(); return true; })()`);

// ═══ 3 · sair de efeitos ═══
check('dificuldade = atributos de sair do lançador + nível, mínimo 25', await ev(`effectExitDiff(effectDef('Veneno'), { SOR: 20, MAG: 15 }, 5) === 50 && effectExitDiff(effectDef('Veneno'), { SOR: 2, MAG: 2 }, 1, 0, 30) === 25 && effectExitDiff(effectDef('Atordoamento'), { SOR: 10, FOR: 18, MAG: 12 }, 3) === 46`));
check('dificuldade cai 6 por rodada sem passar de 25', await ev(`effectDiffNow(40, 2) === 28 && effectDiffNow(40, 5) === 25`));
check('resistência do alvo: "VIT ou MAG" usa o maior', await ev(`effectResistVal(effectDef('Transformação'), { VIT: 12, MAG: 19 }) === 19`));
check('Veneno não acaba sozinho; Lentidão acaba em 3 rodadas', await ev(`(() => { S.combat = null; const st = cmbState(); cmbAdd({ kind: 'npc', name: 'Alvo', level: 1, hp: { cur: 10, max: 10 }, mp: { cur: 0, max: 0 }, attrs: blankAttrs(10), aff: blankAff(), skills: [] });
  const x = st.list[0]; x.effects.push(newEffect('Veneno', 30), newEffect('Lentidão', 30)); for (let i = 0; i < 5; i++) newRound(st); return x.effects.length === 1 && x.effects[0].n === 'Veneno' && x.effects[0].age === 5; })()`));
check('Petrificação não tem teste de saída', await ev(`(() => { go('combat'); const x = cmbState().list[0]; x.effects = [newEffect('Petrificação', 30)]; refresh(); return !document.querySelector('[data-act=cmb-fx-try]') && rollEscape(x.effects[0], {}, 'x') === null; })()`));
check('teste de saída: d50 + nível + afinidade contra a dificuldade da rodada', await ev(`(() => { const x = cmbState().list[0]; x.effects = [newEffect('Medo', 100)]; x.effects[0].age = 1; const o = rollEscape(x.effects[0], { INT: 7 }, 'Alvo'); return o.diff === 94 && o.tot === o.r && o.ok === (o.tot >= 94); })()`));
check('lançador escolhido no combate calcula a dificuldade', await ev(`(() => { const st = cmbState(); cmbAdd({ kind: 'npc', name: 'Bruxo', level: 6, hp: { cur: 10, max: 10 }, mp: { cur: 0, max: 0 }, attrs: { ...blankAttrs(10), SOR: 22, INT: 14 }, aff: blankAff(), skills: [] });
  const alvo = st.list[0], bruxo = st.list[1]; ACT['cmb-more']({ dataset: { arg: alvo.id } }); document.getElementById('cx-fx').value = 'Medo'; document.getElementById('cx-from').value = bruxo.id; ACT['cmb-fx-add']({ dataset: { arg: alvo.id } });
  const e = alvo.effects[alvo.effects.length - 1]; const res = effectResistVal(effectDef('Medo'), cmbStats(alvo).attrs); S.combat = null;
  return e.n === 'Medo' && e.diff === Math.max(25, 25 + 22 + 6 - res) && e.rounds === 3; })()`));
check('tela DADOS: seção de sair do efeito com dificuldade calculada', await ev(`(() => { UI.dzfx = null; go('dice'); const sel = document.getElementById('ef-n'); sel.value = 'Veneno'; sel.dispatchEvent(new Event('change', { bubbles: true }));
  return !!document.querySelector('[data-act=dz-escape]') && /sem limite/.test(document.querySelector('.fxinfo').textContent); })()`));
check('tela DADOS: rolar para sair registra o teste', await ev(`(() => { document.getElementById('ef-exit').value = 30; document.getElementById('ef-lv').value = 4; document.getElementById('ef-round').value = 2; document.getElementById('ef-tres').value = 9; document.getElementById('ef-aff').value = 0; const n = S.log.length; ACT['dz-escape'](); hideDice();
  const l = S.log[S.log.length - 1].h; return S.log.length === n + 1 && /Veneno/.test(l) && /vs 44/.test(l); })()`));
check('ficha: efeito com ↻ para tentar sair', await ev(`(() => { const c = activeChar(); c.effects = [newEffect('Confusão', 30)]; go('status', 'resumo'); const ok = !!document.querySelector('[data-act=fx-try]'); c.effects = []; refresh(); return ok; })()`));

// ═══ 4 · inventário acumula ═══
check('item repetido soma a quantidade', await ev(`(() => { const c = activeChar(); c.inventory = []; go('status', 'equip'); for (let i = 0; i < 3; i++) { document.getElementById('inv-new').value = 'Pedra de Vida'; ACT['inv-add'](); }
  document.getElementById('inv-new').value = 'pedra de vida'; ACT['inv-add'](); return c.inventory.length === 1 && c.inventory[0].qty === 4 && /×4/.test(document.querySelector('#screen').textContent); })()`));
check('itens repetidos salvos antes viram um só ao carregar', await ev(`(() => { const c = activeChar(); c.inventory = [{ n: 'Gota', qty: 1, size: 1 }, { n: 'Gota', qty: 2, size: 1 }, { n: 'Outro', qty: 1, size: 1 }]; normalizeChar(c); return c.inventory.length === 2 && c.inventory[0].qty === 3; })()`));

// ═══ 5 · token ═══
check('personagem e demônio têm foto e token', await ev(`(() => { go('status', 'notes'); const a = document.querySelectorAll('[data-act-change=img-file]').length; const c = activeChar(); const d = normalizeDemon(deep(S.compendium[0])); d.id = uid(); c.demons.push(d); UI.demonSel = d.id; go('demons');
  const b = [...document.querySelectorAll('[data-act-change=img-file]')].map(e => e.dataset.arg.split('|')[1]); return a === 2 && b.includes('img') && b.includes('token'); })()`));
check('token aparece no grupo', await ev(`(() => { const c = activeChar(); c.token = 'data:image/png;base64,iVBORw0KGgo='; renderParty(); const ok = document.querySelector('#party .pt')?.getAttribute('src') === c.token; c.token = ''; renderParty(); return ok; })()`));

// ═══ 6 · nível do demônio ═══
await ev(`(() => { go('demons'); return true; })()`);
const dl = await ev(`activeChar().demons[0].level`);
await realClick('[data-act=dm-level]');
await realClick('[data-act=dlv-roll]'); await sleep(400);
if (await ev(`!!document.querySelector('[data-act=dlv-d4]')`)) { await realClick('[data-act=dlv-d4]'); await sleep(300); } // par no 3d8: 1d4 da mutação
await realClick('[data-act=dlv-pick][data-arg=MAG]');
await realClick('[data-act=dlv-hpmp]'); await sleep(1200);
for (let i = 0; i < 2; i++) if (await ev(`!!document.querySelector('[data-act=dlv-mut]')`)) await realClick('[data-act=dlv-mut]');
// mutação sorteada que pede escolha (atributos, skill): escolhe como o AUTOMÁTICO, senão o CONFIRMAR fica travado
await ev(`(() => { const d = findDemon(UI.dlv.id); UI.dlv.muts.forEach(m => mutAutoChoose(d, m)); renderDemonLevel(); return true; })()`);
await sleep(1300); await realClick('[data-act=dlv-ok]'); await sleep(300);
check('subir nível do demônio atualiza a ficha', await ev(`activeChar().demons[0].level`) === dl + 1 && await ev(`document.querySelector('.dsheet [data-bind=level]').value`) === String(dl + 1));
check('nível em destaque e campo "última skill"', await ev(`(() => { const t = document.querySelector('.dsheet').textContent; return /ÚLTIMA SKILL/.test(t) && /NÍVEL ATUAL/.test(t) && document.querySelector('.dsheet .dstats').textContent.includes('LV'); })()`));
check('demônio sobe até o nível 30', await ev(`(() => { const d = activeChar().demons[0]; d.level = 30; refresh(); const dis = document.querySelector('[data-act=dm-level]').disabled; normalizeDemon(Object.assign(d, { level: 99 })); const cap = d.level === 30; d.level = 2; refresh(); return dis && cap; })()`));
check('livro explica o nível da última habilidade', await ev(`(() => { go('book'); const i = bookChapters().find(c => c.title === 'Experiência:').i; UI.bookCh = i; refresh(); return /última habilidade/.test(document.querySelector('.book')?.textContent || ''); })()`));

// ═══ 7 · typos ═══
check('typos do livro corrigidos', await ev(`!/com um um raio|efeito\\.Efeito|Benção|27 \\./.test(MT_BOOK.text + JSON.stringify(MT_BOOK.skills)) && /Bênção de Elysium/.test(MT_BOOK.text)`));

// ═══ 8 · MAGn e Macca dos demônios ═══
check('demônio começa com 3× MAGn e 2× Macca do custo', await ev(`(() => { const s = S.compendium.find(d => num(d.magnCost) && num(d.maccaCost)); const d = normalizeDemon(deep(s)); return d.magnHeld === 3 * num(s.magnCost) && d.macca === 2 * num(s.maccaCost); })()`));
check('valor ajustado não volta ao padrão', await ev(`(() => { const d = activeChar().demons[0]; d.magnHeld = 0; normalizeDemon(d); return d.magnHeld === 0; })()`));

// ═══ 9 e 10 · ícones ═══
check('ícones trocados de volta (Suporte, Cura, Almighty, Especial)', await ev(`(() => { const I = MT_ASSETS.icons; return I.Suporte.startsWith('data:image/webp;base64,UklGRjo') && I.Cura.startsWith('data:image/webp;base64,UklGRqo') && I.Almighty.startsWith('data:image/webp;base64,UklGRtY') && I.Especial.startsWith('data:image/webp;base64,UklGRq4'); })()`));
check('nome "Almighty" mantido; Todo Poderoso só no livro', await ev(`affName('Almighty') === 'Almighty' && canonAff('Todo Poderoso') === 'Almighty' && /Almighty \\(Todo Poderoso\\)/.test(MT_BOOK.text)`));
check('imagens novas: Impacto, Perfurante, Passiva e Automática', await ev(`['Impacto', 'Perfurante', 'Passiva', 'Automática'].every(k => ['data:image/png', 'data:image/webp'].some(p => MT_ASSETS.icons[k].startsWith(p)))`));
check('ícone da skill: passiva, automática e efeito pelo grupo', await ev(`(() => { const sk = n => dbSkills().find(s => s.name === n); const p = dbSkills().find(s => s.category === 'Passiva'), a = dbSkills().find(s => s.category === 'Automática');
  return skillIconKey(p) === 'Passiva' && skillIconKey(a) === 'Automática' && skillIconKey(sk('Hapilma')) === 'Mente' && skillIconKey(sk('Shibaboo')) === 'Nervos' && skillIconKey(sk('Makajam')) === 'Maldição'; })()`));

// ═══ 11 · caixas não voltam ao topo ═══
await ev(`(() => { go('book'); UI.bookCh = 0; refresh(); return true; })()`);
// rola o índice até o link 20 aparecer (sem mexer na página) e clica com o mouse de verdade
const pt = await ev(`(() => { const t = document.querySelector('.toc'), a = t.querySelectorAll('a')[20]; t.scrollTop = a.offsetTop - t.offsetTop - 40; window.scrollTo(0, 0); const b = a.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
const tocTop = await ev(`document.querySelector('.toc').scrollTop`);
await mouse.click(pt[0], pt[1]); await sleep(250);
check('clicar num capítulo não faz o índice voltar ao topo', tocTop > 0 && Math.abs(await ev(`document.querySelector('.toc').scrollTop`) - tocTop) < 2, [tocTop, await ev(`document.querySelector('.toc').scrollTop`)]);
check('link do índice não muda o endereço (#)', await ev(`location.hash === ''`));

// ═══ 12 · tabelas do livro ═══
check('modificadores: tabela de 2 colunas com cabeçalho', await ev(`(() => { UI.bookCh = bookChapters().find(c => c.title === 'Modificadores:').i; refresh(); const t = document.querySelector('.book table.btable'); return !!t && t.querySelectorAll('thead th').length === 2 && t.querySelectorAll('tbody tr').length === 21 && !document.querySelector('.book .cells'); })()`));
check('limitação de skills: tabela de 7 colunas', await ev(`(() => { const ch = bookChapters().find(c => c.blocks.some(b => b.t === 'table' && b.v[0].length === 7)); return !!ch; })()`));
check('efeitos de status: tabela de 3 colunas', await ev(`bookChapters().some(c => c.blocks.some(b => b.t === 'table' && b.head && b.v[0][0] === 'Efeito' && b.v[0].length === 3 && b.v.length > 15))`));
check('combate dividido em seções (Rodada e Turno, Morte, Guard, Fuga…)', await ev(`(() => { const ch = bookChapters().find(c => c.name === 'Sistema de Combate'); const h = ch.blocks.filter(b => b.t === 'h3').map(b => b.v); return ['Rodada e Turno', 'Morte', 'Guard', 'Mais Um!', 'Fuga', 'Ajuda'].every(x => h.includes(x)) && h.length >= 25; })()`));
check('arquétipos: atributos, evolução, marcos e vantagens em seções', await ev(`['Polímata', 'Batedor', 'Feiticeiro', 'Trapaceiro', 'Guardião'].every(n => { const b = bookChapters().find(c => c.name === n).blocks; const h = b.filter(x => x.t === 'h3').map(x => x.v).join('|'); return /Atributos Base/.test(h) && /Evolução/.test(h) && /Marcos/.test(h) && /Vantagens/.test(h); })`));
check('vantagens viram cartões com peso', await ev(`(() => { const p = bookChapters().flatMap(c => c.blocks.filter(b => b.t === 'perk')); return p.length >= 40 && p.every(x => x.peso >= 1 && x.body.length) && p.some(x => x.name === 'Resiliência II' && x.peso === 2); })()`));
check('opções numeradas e valores base destacados', await ev(`(() => { const b = bookChapters().find(c => c.name === 'Guardião').blocks.flatMap(x => x.t === 'perk' ? x.body : [x]); return b.filter(x => x.t === 'opt').length >= 7 && b.some(x => x.t === 'stats' && x.v[0][0] === 'Defesa Base' && x.v[0][1] === '24'); })()`));
check('linhagens: títulos com e sem ":" no mesmo nível', await ev(`['Demon Gazer', 'Demi-Fiend', 'Thenian', 'Devil Summoner'].every(n => { const h = bookChapters().find(c => c.name === n).blocks.filter(x => x.t === 'h3').map(x => x.v); return h.includes('Resumo da Linhagem') && h.includes('Características e Habilidades'); })`));
check('perícias não são rebaixadas por "Cura"', await ev(`bookChapters().find(c => c.name === 'Perícias').blocks.filter(b => b.t === 'h3').length === 22`));
check('capítulo do livro mostra caixas de seção e cartões', await ev(`(() => { go('book'); UI.bookCh = bookChapters().find(c => c.name === 'Guardião').i; refresh(); return document.querySelectorAll('.book .bsec').length === 4 && document.querySelectorAll('.book .perk').length === 8 && !!document.querySelector('.book .perk-h .tag.peso'); })()`));
check('busca acha texto dentro das vantagens', await ev(`(() => { UI.bookQ = 'Regeneração Espiritual'; refresh(); const ok = !!document.querySelector('.book .perk mark'); UI.bookQ = ''; refresh(); return ok; })()`));
check('nenhum capítulo usa mais as células lado a lado', await ev(`bookChapters().every(c => !c.blocks.some(b => b.t === 'cells'))`));

// ═══ 13 · busca de skills ═══
check('skills de dois em dois', await ev(`(() => { go('skills'); UI.sub.skills = 'db'; refresh(); const g = document.querySelector('.skgrid'); return getComputedStyle(g).gridTemplateColumns.split(' ').length === 2; })()`));
await realClick('.icbtn[data-arg="Passiva"]');
check('filtrar pelo ícone mostra só aquela categoria', await ev(`(() => { const n = document.querySelectorAll('.skgrid .skill').length; return n > 0 && UI.skf.ic === 'Passiva' && [...document.querySelectorAll('.skgrid .skill .tag[class*=cat-]')].every(t => t.textContent === 'Passiva'); })()`));
await realClick('.icbtn[data-arg="Passiva"]');
check('clicar de novo tira o filtro', await ev(`UI.skf.ic === ''`));

// ═══ 14 · livro atualizado, backups rápidos e voltar ao padrão ═══
check('entrar no livro relê o texto do arquivo', await ev(`(() => { go('home'); bookChapters(); const a = BOOK_CHAPS; go('book'); return BOOK_CHAPS !== a; })()`));
check('dados novos do arquivo substituem o compêndio salvo', await ev(`(() => { const d = S.compendium.find(x => x.seedName); d.name = 'Velho'; S.dataHash = 'antigo'; syncBuiltinData(); const n = S.compendium.find(x => x.seedName === d.seedName); return n.name === d.seedName && S.dataHash === builtinHash(); })()`));
check('voltar ao padrão é só do mestre', await ev(`(() => { const h = sessionStorage.getItem('mt-master'); sessionStorage.removeItem('mt-master'); closeModal(); ACT['qb-reset'](); const asked = !!document.querySelector('[data-act=confirm-yes]'); closeModal(); if (h) sessionStorage.setItem('mt-master', h); return !asked; })()`));
await ev(`(() => { S.settings.masterHash = MASTER_HASH_DEFAULT; sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT); saveState(true); return true; })()`);
check('voltar ao padrão mantém fichas e demônios feitos à mão', await ev(`(() => { const nChars = S.chars.length; S.compendium.push(newDemon({ name: 'Meu Demônio' })); S.db.skills = [{ name: 'x' }]; S.compendium[0].name = 'Editado';
  ACT['qb-reset'](); document.querySelector('[data-act=confirm-yes]').click();
  return S.chars.length === nChars && S.compendium.some(d => d.name === 'Meu Demônio') && !S.db.skills && !S.compendium.some(d => d.name === 'Editado'); })()`));
check('backup rápido: fichas, demônios e livro importam (para qualquer um)', await ev(`(() => { if (typeof unlockMaster === 'function') {} const n = S.chars.length; importChars([deep(activeChar())]); const okC = S.chars.length === n + 1 && new Set(S.chars.map(c => c.id)).size === S.chars.length;
  const c = activeChar(); const m = c.demons.length; importDemons([deep(S.compendium[0])]); const okD = c.demons.length === m + 1;
  importBook({ db: { book: { 'Itens': 'texto novo' } }, compendium: [] }); document.querySelector('[data-act=confirm-yes]').click(); const okB = S.db.book?.Itens === 'texto novo';
  ACT['qb-reset'](); document.querySelector('[data-act=confirm-yes]').click(); return okC && okD && okB; })()`));
check('Menu mostra o backup rápido; voltar ao padrão fica na Área do Mestre', await ev(`(() => { go('home'); const m = !!document.querySelector('[data-act=qb-export][data-arg=chars]') && !!document.querySelector('[data-act=qb-export][data-arg=book]') && !document.querySelector('#screen [data-act=qb-reset]'); go('gm', 'pass'); return m && !!document.querySelector('#screen [data-act=qb-reset]'); })()`));

// telas sem texto quebrado
check('telas sem NaN/undefined', await ev(`(() => { const bad = []; for (const s of ['home', 'status', 'demons', 'skills', 'dice', 'combat', 'book', 'gm', 'system']) { go(s); const t = document.getElementById('screen').innerText; const m = t.match(/\\bNaN\\b|undefined|\\[object Object\\]/); if (m) bad.push(s + ': ' + t.slice(Math.max(0, m.index - 40), m.index + 20)); } return bad.length ? bad : true; })()`) === true);
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
