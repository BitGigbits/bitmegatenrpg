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
check('dificuldade para sair (#7 A): 25 + nível + afinidade + MAIOR atributo de sair − resistência do alvo, mínimo 25',
  R.effectExitDiff({ exit: 'SOR + MAG' }, { SOR: 20, MAG: 14 }, 5, 3) === 53 && R.effectExitDiff({ exit: 'SOR + MAG' }, { SOR: 20, MAG: 14 }, 5, 3, 18) === 35
  && R.effectExitDiff({ exit: 'SOR ou FOR + MAG ou FOR' }, { SOR: 10, FOR: 18, MAG: 12 }, 3) === 46
  && R.effectExitDiff({ exit: 'SOR' }, { SOR: 2 }, 1, 0, 40) === 25 && R.effectExitDiff(null, {}, 0) === 25);
check('#7 A: entre iguais, sair fica perto de 50% / 64% / 76% do nível 10 em diante', [10, 20, 30].every(lv => {
  const d = R.effectExitDiff({ exit: 'SOR + MAG' }, { SOR: 10 + lv, MAG: 10 }, lv, 2, 10 + lv);
  const p = k => Math.max(0, Math.min(50, 51 - (R.effectDiffNow(d, k) - lv - 2))) / 50;
  return Math.abs(p(0) - 0.52) < 0.01 && Math.abs(p(1) - 0.64) < 0.01 && Math.abs(p(2) - 0.76) < 0.01;
}));
check('a dificuldade cai 6 por rodada, nunca abaixo de 25', table(R.effectDiffNow, [[[40, 2], 28], [[30, 5], 25], [[40, 0], 40], [[undefined, 3], 25]]));
check('bônus para sair: nível + afinidade do alvo (a resistência já saiu da dificuldade)', R.effectEscapeBonus({ res: 'VIT' }, { VIT: 14 }, 3, 2) === 5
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
  const neu = R.fusePlanRule([x('A', 4, 'Neutral', 'Neutral'), x('B', 5, 'Light', 'Chaos'), x('C', 6, 'Dark', 'Law')], ctx({ compendium: C3 }));
  const dk = R.fusePlanRule([x('A', 4, 'Dark', 'Chaos'), x('B', 5, 'Dark', 'Chaos'), x('C', 6, 'Neutral', 'Neutral')], ctx({ compendium: C3 }));
  const gm = R.fusePlanRule([x('A', 4, 'Dark', 'Chaos'), x('B', 5, 'Dark', 'Chaos'), x('C', 6, 'Neutral', 'Neutral')], ctx({ compendium: C3, triple: () => 'Deity' }));
  const el = R.fusePlanRule([ing('Elemental Ígneo'), x('B', 5, 'Light', 'Law'), x('C', 6, 'Light', 'Law')], ctx({ compendium: C3 }));
  return neu.kind === 'triple' && same(neu.align, ['Neutral', 'Neutral']) && neu.result.name === 'Deus Alto' && dk.raceRes === 'Tyrant'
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

// ═══ combate: ordem do dano (#5), reduções fixas (#6), sempre crítico (#2), morte instantânea (#3), escudo (#11), TdC (#1) ═══
{
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  check('dano: bônus em % SOMAM (Taru +25% e passiva +25% = +50%; crítico + fraqueza = +100%)',
    near(R.damageSteps({ raw: 20, pct: 0.5 }).dmg, 30) && near(R.damageSteps({ raw: 20, pct: R.DMG_CRIT, weak: true }).dmg, 40));
  check('dano: resistência ×0,5 depois dos bônus; reduções em % somadas, no máximo −75%',
    near(R.damageSteps({ raw: 20, pct: 0.5, res: true }).dmg, 15) && near(R.damageSteps({ raw: 100, red: 0.5 }).dmg, 50) && near(R.damageSteps({ raw: 100, red: 2 }).dmg, 25));
  check('dano: redução fixa tira no máximo metade do que sobrou; empate na DEF corta a metade antes dela',
    near(R.damageSteps({ raw: 20, flat: 22 }).dmg, 10) && near(R.damageSteps({ raw: 20, flat: 4 }).dmg, 16) && near(R.damageSteps({ raw: 40, half: true, flat: 30 }).dmg, 10));
  check('dano: penalidade (Tarunda) entra na soma com sinal negativo e nunca deixa o dano negativo',
    near(R.damageSteps({ raw: 20, pct: -0.25 }).dmg, 15) && R.damageSteps({ raw: 20, pct: -3 }).dmg === 0);
  check('Raku: Rakukaja reduz 25% por aplicação; Rakunda vira +25% nos bônus', JSON.stringify(R.rakuSplit(2)) === '{"red":0.5,"pct":0}' && JSON.stringify(R.rakuSplit(-1)) === '{"red":0,"pct":0.25}');
  check('RD: "3 + 2" = 5, "5" = 5, "4 de redução" = 4, vazio = 0', R.rdNum('3 + 2') === 5 && R.rdNum('5') === 5 && R.rdNum('4 de redução') === 4 && R.rdNum('') === 0);
  check('Aura de Batalha: 5 + metade do nível', R.auraFlat(1) === 5 && R.auraFlat(10) === 10 && R.auraFlat(25) === 17);
  check('Resiliência II: 2, +1 nos níveis da lista (12 no 27); Resiliência I continua 1 → 13', R.resil2Rd(1) === 2 && R.resil2Rd(11) === 7 && R.resil2Rd(27) === 12 && R.resil1Rd(30) === 13);
  check('sempre crítico: reconhece a descrição', R.alwaysCrit({ desc: 'Um ataque cortante que sempre causa dano crítico.' }) && !R.alwaysCrit({ desc: 'Causa dano.' }));
  check('morte instantânea: SOR e afinidade dos dois lados; iguais = exatamente a chance; Guard tira 10',
    R.instakillMod({ sor: 30, aff: 5, tsor: 30, taff: 5 }) === 0 && R.instakillNeed(15) === 86 && R.instakillMod({ sor: 40, aff: 6, tsor: 20, taff: 0, guard: true }) === 16);
  check('morte instantânea: reconhece Hama/Mudo/Mamudo e lê a chance da descrição',
    R.isInstakill({ desc: 'com 20% de chance de causar OH-KO' }) && R.instakillChance({ desc: 'possuindo 15% de chance de levá-lo à semi-morte' }) === 15
    && R.instakillChance({ desc: 'com 15(+2*Escuridão)% de chance' }) === 15 && !R.isInstakill({ desc: 'Causa dano de Luz.' }));
  check('escudo contra efeitos: pontos somados, no máximo 50; Máscara 20 e Resistir <efeito> 40',
    R.effectShield([20, 20, 40]) === 50 && R.effectShield([20, -5]) === 20 && JSON.stringify(R.passiveShield(['Máscara Infernal', 'Resistir Fúria'], 'Fúria')) === '[20,40]'
    && JSON.stringify(R.passiveShield(['Resistir Veneno'], 'Fúria')) === '[]');
  check('TdC: bônus de 0 a +2; final entre −5 e +5; o tipo de ação vem do TdC base',
    R.tdcBonusClamp(5) === 2 && R.tdcBonusClamp(-1) === 0 && R.tdcFinal(4, 2) === 5 && R.tdcFinal(1, 3) === 3 && R.tdcAction(1) === 'Padrão' && R.tdcAction(4) === 'Bônus' && R.tdcAction(-4) === 'Duas Padrão');
  check('rolagem extra: de −1 (desvantagem) a +2', R.extraClamp(5) === 2 && R.extraClamp(-3) === -1 && R.extraClamp(1) === 1);
}

// ═══ progressão: mutação (#12) e EXP dos demônios (#13) ═══
{
  check('mutação: três iguais = dupla; dois iguais só com 3 ou 4 no 1d4; todos diferentes = nada',
    R.mutCount(['FOR', 'FOR', 'FOR']) === 2 && R.mutCount(['FOR', 'FOR', 'AGI'], 3) === 1 && R.mutCount(['FOR', 'FOR', 'AGI'], 4) === 1
    && R.mutCount(['FOR', 'FOR', 'AGI'], 2) === 0 && R.mutCount(['FOR', 'FOR', 'AGI']) === 0 && R.mutCount(['FOR', 'VIT', 'AGI'], 4) === 0
    && R.mutNeedsD4(['MAG', 'INT', 'MAG']) && !R.mutNeedsD4(['MAG', 'MAG', 'MAG']));
  check('mutação: chance por nível ≈ 18% (32,8% de par × 50% + 1,6% de trio)', (() => {
    let p = 0; const K = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    for (const a of K) for (const b of K) for (const c of K) for (let d = 1; d <= 4; d++) p += R.mutCount([a, b, c], d) > 0 ? 1 : 0;
    return Math.abs(p / (512 * 4) - 0.1797) < 0.001;
  })());
  check('EXP base: próximo nível ÷ 6 arredondado a 10 (níveis 1–3: ÷2, ÷3, ÷4), até o 30',
    [1, 2, 3, 4, 10, 20, 21, 30].map(R.expBaseOf).join() === '50,120,230,350,5170,41670,58330,208330');
  check('EXP base: ~6 demônios do mesmo nível por nível, do 4 ao 30', Array.from({ length: 27 }, (_, i) => i + 4).every(lv => Math.abs(R.expNextOf(lv) / R.expBaseOf(lv) - 6) < 0.05));
  check('HP/MP retroativo: +1 de modificador no nível 5 = +4; +0,5 = +2; sem subida = 0',
    R.retroGain(5, 6, 6, 5) === 4 && R.retroGain(5, 5.5, 5.5, 5) === 2 && R.retroGain(3, 3, 3, 12) === 0);
  check('Devil Summoner: demônio invocado age logo depois do dono, sem iniciativa própria', (() => {
    const L = [{ id: 'a' }, { id: 'd1', o: 's' }, { id: 'b' }, { id: 's' }, { id: 'd2', o: 's' }, { id: 'x', o: 'fora' }];
    return R.followOwners(L, x => x.o || null).map(x => x.id).join() === 'a,b,s,d1,d2,x';
  })());
  check('cura em HP negativo vai no máximo a 0 e estabiliza; com HP ≥ 0 cura normal até o máximo',
    R.healFromDown(-8, 20, 30).hp === 0 && R.healFromDown(-8, 20, 30).stable && R.healFromDown(-8, 5, 30).hp === -3
    && R.healFromDown(0, 50, 30).hp === 30 && !R.healFromDown(4, 5, 30).stable && R.PRONE_PEN === 4);
  check('HP/MP retroativo: subida depois da rolagem (mutação 2) conta também para o nível atual',
    R.retroGain(5, 5, 5.5, 5) === 2.5 && R.retroGain(0, 0, 1, 1) === 1);
}

// ═══ Relatório de Personagem (Fase 2): faixas, mín/méd/máx e acerto no d50 ═══
{
  check('relatório: faixa ±15% da média; perto de zero a margem é 0,5; "menos é melhor" inverte; sem referência = média',
    R.repBand(115, [100]).band === 'media' && R.repBand(116, [100]).band === 'acima' && R.repBand(84, [100]).band === 'abaixo'
    && R.repBand(1, [0, 0]).band === 'acima' && R.repBand(0.5, [0]).band === 'media' && R.repBand(3, [1, 1], true).band === 'abaixo'
    && R.repBand(9, []).band === 'media' && same([R.repBand(5, [2, 4, 9]).min, R.repBand(5, [2, 4, 9]).max], [2, 9]));
  check('relatório: 2d6 + 3 = 5/10/15; dado negativo troca mín e máx; multiplicador; dado sem lados ignorado', (() => {
    const a = R.repRange([{ dice: [2, 6] }, { v: 3 }]), b = R.repRange([{ dice: [1, 4], k: -1 }, { v: 10 }]), c = R.repRange([{ dice: [1, 6], k: 1.5 }, { dice: [0, 6] }]);
    return same(a, { min: 5, avg: 10, max: 15 }) && same(b, { min: 6, avg: 7.5, max: 9 }) && same(c, { min: 1.5, avg: 5.25, max: 9 }) && same(R.repRange([]), { min: 0, avg: 0, max: 0 });
  })());
  check('relatório: d50 — 1 sempre erra, 50 sempre acerta (e é crítico), empate na DEF = meio dano', (() => {
    const hi = R.repHit(99, 30, 'esq'), lo = R.repHit(-99, 30, 'esq'), tie = R.repHit(0, 25, 'def'), esq = R.repHit(0, 25, 'esq');
    return hi.hit === 49 / 50 && lo.hit === 1 / 50 && lo.crit === 1 / 50 && Math.abs(lo.factor - 1.5 / 50) < 1e-9
      && tie.half === 1 / 50 && tie.hit === 25 / 50 && esq.hit === 26 / 50;
  })());
  check('relatório: crítico a partir de 45 = 6 em 50 com +50% (aditivo com a fraqueza); o alvo fica com a defesa que mais protege', (() => {
    const c = R.repHit(-99, 99, 'esq', 45, 0.5); const b = R.repHitBest(0, 40, 10);
    return c.crit === 6 / 50 && Math.abs(c.factor - 6 * 2 / 50) < 1e-9 && b.mode === 'esq' && b.factor === R.repHit(0, 40, 'esq').factor
      && R.repHit(0, 25, 'esq', 99).crit === 1 / 50 && R.repHit(0, 25, 'esq', 0).crit === 49 / 50;
  })());
  check('relatório: usos com o MP cheio (custo 0 = sem limite)', R.repCasts(40, 16) === 2 && R.repCasts(40, 0) === Infinity && R.repCasts(5, 8) === 0);
}

// ═══ #21 Atma e Tempo de Recarga inclusivo ═══
{
  const P = (c, h, m) => { const r = R.atmaPassive(c, h, m); return [r.clock, r.loss]; };
  check('Atma: ativo perde 5/h só depois de 24 h; parado: relógio à metade e 2/h; dormindo: relógio anda e não perde',
    same(P(20, 4, 'ativo'), [24, 0]) && same(P(20, 6, 'ativo'), [26, 10]) && same(P(30, 3, 'ativo'), [33, 15])
    && same(P(20, 8, 'parado'), [24, 0]) && same(P(20, 10, 'parado'), [25, 4]) && same(P(40, 1.5, 'parado'), [40.75, 3])
    && same(P(0, 8, 'sono'), [8, 0]) && same(P(30, 8, 'sono'), [38, 0]) && same(P(-5, 0, 'x'), [0, 0]));
  check('Atma: AP comprado com MAGn = 1 por nível por dia (mínimo 1)', R.atmaApDayMax(1) === 1 && R.atmaApDayMax(5) === 5 && R.atmaApDayMax(30) === 30 && R.atmaApDayMax(0) === 1);
  check('recarga inclusiva: 1 → próxima rodada; 2 → alternadas; 3 → duas sem uso; contador nunca negativo',
    R.cdNextRound(1, 1) === 2 && R.cdNextRound(1, 2) === 3 && R.cdNextRound(1, 3) === 4 && R.cdNextRound(4, 0) === 4
    && (() => { let cd = 3, r = 1; while (cd > 0) { r++; cd = R.cdTick(cd); } return r === 4; })() && R.cdTick(0) === 0 && R.cdTick(-1) === 0);
}

// ═══ invocar/desinvocar no meio da luta e alinhamentos em inglês ═══
{
  const L = ids => ids.map(([id, init, initTie = 0]) => ({ id, init, initTie }));
  const ids = o => o.list.map(x => x.id).join('');
  const a = R.initInsert(L([['A', 20], ['B', 15], ['C', 5]]), { id: 'N', init: 10 }, 1);
  const b = R.initInsert(L([['A', 20], ['B', 15], ['C', 5]]), { id: 'N', init: 18 }, 1);
  const c = R.initInsert(L([['A', 20], ['B', 15, 3]]), { id: 'N', init: 15, initTie: 1 }, 0);
  check('invocar: entra pela iniciativa; antes da vez atual só age na próxima rodada e a vez continua com quem agia',
    ids(a) === 'ABNC' && a.turn === 1 && a.now && ids(b) === 'ANBC' && b.turn === 2 && !b.now && ids(c) === 'ABN' && c.turn === 0
    && same(R.initInsert([], { id: 'N', init: 3 }, 0).turn, 0));
  const r1 = R.listRemove(L([['A', 9], ['B', 8], ['C', 7]]), 'A', 2), r2 = R.listRemove(L([['A', 9], ['B', 8], ['C', 7]]), 'C', 2);
  const r3 = R.listRemove(L([['A', 9], ['B', 8]]), 'X', 1), r4 = R.listRemove(L([['A', 9]]), 'A', 0);
  check('desinvocar: a vez não pula ninguém nem sai da lista',
    ids(r1) === 'BC' && r1.turn === 1 && r1.at === 0 && ids(r2) === 'AB' && r2.turn === 1 && r3.gone === null && r3.turn === 1 && r4.turn === 0 && !r4.list.length);
  check('limite de invocação: 2 por rodada, caído não entra, quem voltou ao COMP só na próxima rodada, já invocado ignora o limite',
    R.summonBlock({ used: 1 }) === '' && /2 nesta rodada/.test(R.summonBlock({ used: 2 })) && /Caído/.test(R.summonBlock({ downHp: true }))
    && /próxima/.test(R.summonBlock({ benchedRound: 3, round: 3 })) && R.summonBlock({ benchedRound: 2, round: 3 }) === ''
    && R.summonBlock({ used: 2, already: true, full: true }) === '' && /Limite/.test(R.summonBlock({ full: true })));
  check('alinhamento: tudo vira Law/Chaos/Light/Dark/Neutral',
    ['Neutro', 'neutra', 'NEUTRAL', 'Lei', 'Caos', 'Luz', 'Trevas', 'Escuridão', ''].map(R.alignCanon).join() === 'Neutral,Neutral,Neutral,Law,Chaos,Light,Dark,Dark,Neutral');
}

process.exitCode = done() ? 1 : 0;
