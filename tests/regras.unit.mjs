// Testes rápidos das regras puras (src/js/rules/): rodam só no Node, em menos de um segundo, sem abrir o navegador.
//   node tests/regras.unit.mjs     (ou node tests/todos.mjs --rapido)
import { makeChecker } from './lib/app.mjs';
import { loadRules } from './lib/rules.mjs';

const R = loadRules();
const { check, done } = makeChecker('COMP · regras (Node)');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const table = (f, rows) => rows.every(([args, want]) => same(f(...args), want));

// ═══ custos ═══
check('afinidade no custo: −15% a cada +2 (até −75%), +15% a cada −1 (até +150%)', [
  [0, 1], [1, 1], [2, 0.85], [3, 0.85], [4, 0.7], [10, 0.25], [14, 0.25], [-1, 1.15], [-4, 1.6], [-10, 2.5], [-30, 2.5], ['x', 1]
].every(([v, w]) => Math.abs(R.affCostMult(v) - w) < 1e-9));
check('custo do livro: número, porcentagem do máximo (para cima), vírgula, vazio', table(R.costValue, [
  [['6', 50], 6], [['5% do Máximo', 50], 3], [['12,5%', 80], 10], [['', 9], 0], [[null, 9], 0], [['10 MP', 0], 10]
]));
check('dano de dois elementos: principal + os da fórmula, metade para cada', same(R.skillDamageEls('Terra', '3d6 + FOR + Terra + Perfurante', ['Terra', 'Perfurante', 'Fogo']), ['Terra', 'Perfurante'])
  && same(R.skillDamageEls('Fogo', '2d6 + MAG + Fogo', ['Fogo', 'Gelo']), ['Fogo'])
  && same(R.damageSplit(15, ['Vento', 'Corte']), [{ el: 'Vento', v: 8 }, { el: 'Corte', v: 7 }]) && same(R.damageSplit(9, ['Fogo']), [{ el: 'Fogo', v: 9 }]));
check('custo final: arredonda, nunca abaixo de 1, zero continua zero', table(R.costApply, [
  [[0, 0.5], 0], [[1, 0.25], 1], [[10, 0.85], 9], [[4, 1.15], 5], [[20, 0.25], 5]
]));

// ═══ efeitos ═══
check('limite de rodadas: 0 = sem limite; sem definição = 3', R.effectLimit({ lim: 0 }) === 0 && R.effectLimit({}) === 3 && R.effectLimit(null) === 3);
check('expressão de atributos: soma com "+", maior no "ou", ignora o que não é atributo', table(R.attrExprSum, [
  [['SOR + MAG', { SOR: 10, MAG: 12 }], 22], [['SOR ou FOR + MAG ou FOR', { SOR: 5, FOR: 9, MAG: 7 }], 18],
  [['—', { SOR: 5 }], 0], [['VIT ou MAG', { VIT: 3, MAG: 8 }], 8], [['', {}], 0]
]));
check('dificuldade para sair: atributos + nível + afinidade do lançador, mínimo 25', R.effectExitDiff({ exit: 'SOR + MAG' }, { SOR: 20, MAG: 20 }, 5, 3) === 48
  && R.effectExitDiff({ exit: 'SOR' }, { SOR: 2 }, 1, 0) === 25 && R.effectExitDiff(null, {}, 0) === 25);
check('a dificuldade cai 6 por rodada, nunca abaixo de 25', table(R.effectDiffNow, [[[40, 2], 28], [[30, 5], 25], [[40, 0], 40], [[undefined, 3], 25]]));
check('bônus para sair: resistência + nível + afinidade do alvo', R.effectEscapeBonus({ res: 'VIT' }, { VIT: 14 }, 3, 2) === 19
  && R.effectAffOf({ g: 'Mente' }, { aff: { Mente: { v: 4 } } }) === 4 && R.effectAffOf({ g: 'Mente' }, {}) === 0);
check('efeito novo: sem limite fica sem rodadas; rodadas entre 1 e 9; dificuldade mínima 25', (() => {
  const a = R.effectMake({ lim: 0 }, 'Veneno', 10, 3), b = R.effectMake(null, 'X', 40, 0), c = R.effectMake({}, 'Y', 30, 12), d = R.effectMake({}, 'Z', '', '');
  return a.rounds === null && a.diff === 25 && b.rounds === 1 && b.diff === 40 && c.rounds === 9 && d.rounds === 3 && d.diff === 25 && a.age === 0;
})());
check('fim de rodada: conta, envelhece e separa os que acabaram (sem limite nunca acaba)', (() => {
  const L = [{ n: 'A', rounds: 1 }, { n: 'B', rounds: null }, { n: 'C', rounds: 3, age: 1 }];
  const { kept, gone } = R.effectTick(L);
  return same(gone, ['A']) && same(kept.map(e => e.n), ['B', 'C']) && kept[1].rounds === 2 && kept[1].age === 2 && kept[0].age === 1 && kept[0].rounds === null;
})());

// ═══ fusão ═══
const D = (name, sub, level, extra = {}) => Object.assign({ name, sub, level, skills: [] }, extra);
const COMP = [
  D('Pixie', 'Fairy', 2), D('Fada Cinco', 'Fairy', 5), D('Fada Nove', 'Fairy', 9), D('Fera Dois', 'Beast', 2),
  D('Yoma Três', 'Yoma', 3), D('Yoma Seis', 'Yoma', 6), D('Yoma Dez', 'Yoma', 10), D('Noite Oito', 'Night', 8),
  D('Elemental Ígneo', 'Element', 5), D('Bit Um', 'Bit', 1), D('Bit Dois', 'Bit', 2), D('Bit Quatro', 'Bit', 4), D('Bit Seis', 'Bit', 6)
];
const by = n => COMP.find(d => d.name === n);
const ing = (n, extra = {}) => ({ src: 'party', d: Object.assign({}, by(n), extra) });
const ctx = (o = {}) => Object.assign({
  compendium: COMP, recipes: [], chart: (a, b) => (R.fuseKey(a, b) === 'Beast|Fairy' ? 'Yoma' : ''), elemOf: () => 'Fogo', shift: () => 1,
  charLevel: null, gmOk: false, free: false
}, o);
const plan = (list, o) => R.fusePlanRule(list, ctx(o));

check('tabela: o primeiro da raça-resultado com nível ≥ média', (() => {
  const p = plan([ing('Pixie'), ing('Fera Dois')]);
  return p.ok && p.kind === 'normal' && p.raceRes === 'Yoma' && p.result.name === 'Yoma Três' && p.avg === 2;
})());
check('tabela: média acima de todos → o mais alto da raça', plan([ing('Pixie', { level: 12 }), ing('Fera Dois', { level: 12 })]).result.name === 'Yoma Dez');
check('tabela: nunca dá um dos ingredientes', plan([ing('Pixie'), ing('Yoma Três')], { chart: () => 'Yoma' }).result.name === 'Yoma Seis');
check('tabela do mestre vazia: não funde, com o motivo', (() => { const p = plan([ing('Pixie'), ing('Noite Oito')]); return !p.ok && /não funde/.test(p.err); })());
check('mesma sub-raça → o Elemental dela', (() => { const p = plan([ing('Pixie'), ing('Fada Cinco')]); return p.kind === 'elemental' && p.result.name === 'Elemental Ígneo'; })());
check('Elemental + demônio: um degrau acima; sem degrau, explica', (() => {
  const up = plan([ing('Elemental Ígneo'), ing('Yoma Três')]); const down = plan([ing('Elemental Ígneo'), ing('Yoma Três')], { shift: () => -1 });
  return up.kind === 'shift' && up.result.name === 'Yoma Seis' && !down.ok && /abaixo/.test(down.err);
})());
check('Bit + demônio: raça aleatória no nível da média para baixo (empate de distância: o mais baixo)', (() => {
  const p = plan([ing('Bit Quatro'), ing('Yoma Dez')]); // média 7 → 6 e 8 empatam → fica o 6
  return p.kind === 'bit' && p.target === 7 && same(p.pool.map(d => d.name), ['Yoma Seis']) && p.raceRes === 'aleatória';
})());
check('Elemental + Bit: outro Bit, o de nível mais próximo (empate: o mais baixo)', (() => {
  const p = plan([ing('Elemental Ígneo'), ing('Bit Quatro')]); // 2 e 6 estão a 2 de distância → Bit Dois
  return p.kind === 'bitElem' && p.result.name === 'Bit Dois';
})());
check('Bit + Bit e Elemental + Elemental não fundem', !plan([ing('Bit Um'), ing('Bit Seis')]).ok && /Bits/.test(plan([ing('Bit Um'), ing('Bit Seis')]).err)
  && /Elementais/.test(plan([ing('Elemental Ígneo'), ing('Elemental Ígneo')]).err));
check('receita vale antes da tripla (nome sem acento e sem caixa)', (() => {
  const L = [ing('Pixie'), ing('Fera Dois'), ing('Yoma Três')];
  const no = plan(L); const yes = plan(L, { recipes: [{ ingr: ['pixie', 'FERA DOIS', 'yoma tres'], result: 'Fada Nove' }] });
  return no.kind === 'triple' && yes.ok && yes.kind === 'recipe' && yes.result.name === 'Fada Nove';
})());
check('nível do personagem: acima não funde; o mestre libera', (() => {
  const L = [ing('Pixie'), ing('Fera Dois')];
  return plan(L, { charLevel: 3 }).ok && !plan(L, { charLevel: 2 }).ok && /acima do seu nível/.test(plan(L, { charLevel: 2 }).blocked) && plan(L, { charLevel: 2, gmOk: true }).ok;
})());
check('preço: só os registrados no COMP pagam; no modo mestre é de graça', (() => {
  const L = [{ src: 'reg', d: D('R', 'Fairy', 2, { fusePrice: 100 }) }, { src: 'party', d: D('P', 'Beast', 2, { fusePrice: 50 }) }, { src: 'other', d: D('O', 'Yoma', 2, { fusePrice: 7 }) }];
  return R.fusePriceOf(L, false) === 100 && R.fusePriceOf(L, true) === 0;
})());
check('herança: só o aprendido no nível do ingrediente; única travada; o que o resultado já tem não repete', (() => {
  const L = [{ d: { name: 'A', level: 3, skills: [{ name: 'Agi', learn: 1 }, { name: 'Bufu', learn: 5 }, { name: 'Sig', unique: true }] } },
    { d: { name: 'B', level: 6, skills: [{ name: 'Bufu', learn: 4 }, { name: 'Dia' }] } }];
  const P = R.fusePoolRule(L, { skills: [{ name: 'Dia' }] }, s => s.name); const g = n => P.find(p => p.k === n);
  return R.fusePickable(g('Agi')) && R.fusePickable(g('Bufu')) && g('Bufu').from === 'B' && g('Sig').locked && g('Dia').dup && P.length === 4;
})());
check('vagas de herança: 1 a cada 3 habilidades (sem as únicas), entre 1 e 4', (() => {
  const L = n => [{ d: { skills: Array.from({ length: n }, () => ({})).concat([{ unique: true }]) } }];
  return R.fuseSlots(L(0)) === 1 && R.fuseSlots(L(4)) === 1 && R.fuseSlots(L(6)) === 2 && R.fuseSlots(L(15)) === 4;
})());
check('tabela padrão: o mesmo par dá sempre a mesma raça, nunca uma das duas', (() => {
  const subs = Object.keys(R.FUSE_TRAITS); const a = R.fuseDefault('Beast', 'Fairy', subs), b = R.fuseDefault('Fairy', 'Beast', subs);
  return a === b && !!R.FUSE_TRAITS[a] && a !== 'Beast' && a !== 'Fairy' && R.fuseDefault('Beast', 'Nada', subs) === '';
})());

check('Elemental + Elemental → a Mitama do par; dois iguais não fundem; sem a Mitama no compêndio explica', (() => {
  const C2 = COMP.concat([D('Elemental Glacial', 'Element', 6, { elemKey: 'Gelo' }), D('Saki Mitama', 'Mitama', 7)]);
  const ig = by('Elemental Ígneo'); const gl = C2[C2.length - 2]; const P = (l, c = C2) => R.fusePlanRule(l.map(d => ({ src: 'party', d })), ctx({ compendium: c }));
  const ok = P([ig, gl]); const same2 = P([ig, Object.assign({}, ig, { name: 'Outro Ígneo' })]); const miss = P([ig, gl], COMP);
  return ok.kind === 'mitama' && ok.result.name === 'Saki Mitama' && !same2.ok && /iguais/.test(same2.err) && !miss.ok && /Saki/.test(miss.err)
    && R.mitamaOf('Vento', 'Trovão') === 'Nigi' && R.mitamaOf('Fogo', 'Vento') === 'Ara';
})());
check('tripla: soma das tendências escolhe a sub-raça; resultado com nível ≥ média; Elemental/Bit não entram', (() => {
  const C3 = COMP.concat([D('Deus Baixo', 'Deity', 3), D('Deus Alto', 'Deity', 12), D('Tirano', 'Tyrant', 20)]);
  const x = (n, lv, ld, lc) => ({ src: 'party', d: D(n, 'Fairy', lv, { alignLD: ld, alignLC: lc }) });
  const neu = R.fusePlanRule([x('A', 4, 'Neutro', 'Neutro'), x('B', 5, 'Light', 'Chaos'), x('C', 6, 'Dark', 'Law')], ctx({ compendium: C3 }));
  const dk = R.fusePlanRule([x('A', 4, 'Dark', 'Chaos'), x('B', 5, 'Dark', 'Chaos'), x('C', 6, 'Neutro', 'Neutro')], ctx({ compendium: C3 }));
  const gm = R.fusePlanRule([x('A', 4, 'Dark', 'Chaos'), x('B', 5, 'Dark', 'Chaos'), x('C', 6, 'Neutro', 'Neutro')], ctx({ compendium: C3, triple: () => 'Deity' }));
  const el = R.fusePlanRule([ing('Elemental Ígneo'), x('B', 5, 'Light', 'Law'), x('C', 6, 'Light', 'Law')], ctx({ compendium: C3 }));
  return neu.kind === 'triple' && same(neu.align, ['Neutro', 'Neutro']) && neu.result.name === 'Deus Alto' && dk.raceRes === 'Tyrant'
    && dk.result.name === 'Tirano' && gm.raceRes === 'Deity' && !el.ok && /tripla/.test(el.err);
})());
check('quatro ou cinco só por receita; seis nunca', (() => {
  const L = n => COMP.slice(0, n).map(d => ({ src: 'party', d })); const rec = { ingr: COMP.slice(0, 5).map(d => d.name), result: 'Yoma Dez' };
  return /receita/.test(plan(L(4)).err) && /receita/.test(plan(L(5)).err) && plan(L(5), { recipes: [rec] }).result.name === 'Yoma Dez' && /máximo 5/.test(plan(L(6)).err);
})());

// ═══ subida de nível inteligente ═══
{
  const K = ['FOR', 'VIT', 'TEC', 'AGI', 'INT', 'MAG', 'CAR', 'SOR']; const flat = Object.fromEntries(K.map(k => [k, 10]));
  const pick = o => R.lvaiPick({ keys: K, max: 40, ...o });
  check('subida: sem skills nem uso, vai no atributo base mais alto', same(pick({ attrs: { ...flat, AGI: 18 } }), ['AGI']));
  check('subida: skills de magia puxam MAG/INT mesmo com base igual', ['MAG', 'INT'].includes(pick({ attrs: flat, skill: { MAG: 3, INT: 2 } })[0]));
  check('subida: o uso real pesa (quem só usa TEC sobe TEC)', same(pick({ attrs: flat, use: { TEC: 12, FOR: 1 } }), ['TEC']));
  check('subida: o mesmo atributo perde peso a cada ponto (espalha)', new Set(pick({ attrs: { ...flat, FOR: 16, VIT: 15 }, n: 2 })).size === 2);
  check('subida: nunca passa do teto', !pick({ attrs: { ...flat, FOR: 40 }, skill: { FOR: 9 }, n: 3 }).includes('FOR'));
  check('subida: preferência do arquétipo desempata', same(pick({ attrs: flat, prefer: { CAR: 2 } }), ['CAR']));
}

// ═══ descanso (rules/rest.js) ═══
{
  check('descanso: horas → 25% (1–2h), 50% (3–5h), 75% (6h), 100% (7h+)', [1, 2, 3, 5, 6, 7, 12].map(R.restPct).join() === '0.25,0.25,0.5,0.5,0.75,1,1' && R.restPct(0.5) === 0);
  check('descanso: soma a porcentagem do máximo, arredondada para cima', R.restGain(0, 17, 0.25) === 5 && R.restGain(2, 17, 0.5) === 11);
  check('descanso: nunca passa do máximo e não baixa quem está acima', R.restGain(16, 17, 0.75) === 17 && R.restGain(20, 17, 0.25) === 20 && R.restGain(20, 17, 1) === 20);
  check('descanso: longo enche até de HP negativo', R.restGain(-8, 30, 1) === 30 && R.restGain(-8, 30, 0.25) === 0);
  check('descanso: quatro botões, do curto ao longo', R.REST_OPTS.map(o => o.p).join() === '0.25,0.5,0.75,1');
}

process.exitCode = done() ? 1 : 0;
