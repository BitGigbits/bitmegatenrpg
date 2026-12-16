// ═══ REGRAS · Catedral das Sombras (fusão) ═══
// Regra pura (ver rules/costs.js). O compêndio, a tabela do mestre e as receitas entram por parâmetro (ctx);
// a tela e o sorteio (Bit, acidente) ficam em fusion.js.
// · resultado = primeiro demônio da sub-raça-resultado com nível ≥ média dos ingredientes; acima do nível do personagem não funde
//   (o mestre pode liberar);
// · mesma sub-raça → Elemental; Elemental + demônio = mesma sub-raça um degrau acima ou abaixo; Elemental + Elemental = Mitama;
// · tripla (livre): a soma das tendências dos três (Light/Dark × Law/Chaos) escolhe a sub-raça na tabela tripla;
//   4 ou 5 demônios só por receita especial;
// · Bit: Bit + demônio = raça aleatória, nível = média arredondada para baixo (ou o mais próximo; empate: o mais baixo);
//   Elemental + Bit = outro Bit de nível mais próximo; Bit + Bit não funde;
// · herança: 1 vaga a cada 3 habilidades dos ingredientes (todas; mín. 1, máx. 4); só passam as aprendidas no nível do ingrediente;
//   habilidades únicas ficam travadas.

const FUSE_NO = ['Element', 'Mitama', 'Bit'];
// tendência de cada sub-raça para a tabela padrão: [Light +1 / Dark −1, Law +1 / Chaos −1, degrau de poder 1–5]
const FUSE_TRAITS = {
  Deity: [0, 0, 5], Megami: [1, 0, 4], Amatsu: [1, 1, 4], Enigma: [0, 0, 3], Kishin: [0, 1, 4], Fury: [0, 0, 5], Vile: [-1, -1, 4],
  Lady: [0, -1, 4], Fiend: [-1, -1, 5], Tyrant: [-1, -1, 5], Fallen: [-1, 0, 3], Genma: [1, 0, 3], Night: [-1, -1, 2], Fairy: [1, 0, 1],
  Yoma: [0, 0, 2], Beast: [0, 0, 2], Avatar: [1, 0, 4], Wilder: [-1, -1, 2], Avian: [1, 0, 3], Raptor: [-1, -1, 3], Dragon: [0, 1, 5],
  Snake: [0, 0, 3], Drake: [-1, -1, 4], Foul: [-1, 0, 1], Vermin: [-1, -1, 1], Haunt: [-1, 0, 1], Machine: [0, 1, 2], Undead: [-1, 0, 1],
  Touki: [0, -1, 3], Brute: [0, -1, 2], Femme: [-1, -1, 3], Jaki: [-1, -1, 2], Jirae: [0, 0, 1]
};
const ELEMENTALS = [
  { k: 'Fogo', n: 'Elemental Ígneo' }, { k: 'Gelo', n: 'Elemental Glacial' },
  { k: 'Trovão', n: 'Elemental Fulgurante' }, { k: 'Vento', n: 'Elemental Eólico' }
];
// Elemental + Elemental = Mitama (o par decide qual)
const MITAMA_PAIRS = { 'Trovão|Vento': 'Nigi', 'Gelo|Trovão': 'Ara', 'Fogo|Trovão': 'Kusi', 'Gelo|Vento': 'Kusi', 'Fogo|Vento': 'Ara', 'Fogo|Gelo': 'Saki' };
const mitamaOf = (ka, kb) => (ka === kb ? '' : MITAMA_PAIRS[[ka, kb].sort().join('|')] || '');
// fusão tripla: tendência somada dos três (+1 Light/Law, −1 Dark/Chaos; ±2 ou mais vira o lado) → sub-raça
// alinhamento sempre em inglês (Law, Chaos, Light, Dark e Neutral); aceita as formas antigas em português ("Neutro", "Caos"…)
const ALIGN_ALIAS = { neutral: 'Neutral', neutro: 'Neutral', neutra: 'Neutral', neutros: 'Neutral', neutras: 'Neutral', neutralidade: 'Neutral',
  law: 'Law', lei: 'Law', ordem: 'Law', chaos: 'Chaos', caos: 'Chaos', caotico: 'Chaos', light: 'Light', luz: 'Light',
  dark: 'Dark', trevas: 'Dark', escuridao: 'Dark', sombra: 'Dark' };
const alignCanon = v => {
  const t = String(v || '').trim(); return ALIGN_ALIAS[t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()] || t || 'Neutral';
};
const TRIPLE_LD = ['Dark', 'Neutral', 'Light'], TRIPLE_LC = ['Chaos', 'Neutral', 'Law'];
const FUSE_TRIPLE_DEFAULT = {
  'Light|Law': 'Amatsu', 'Light|Neutral': 'Megami', 'Light|Chaos': 'Avatar', 'Neutral|Law': 'Kishin', 'Neutral|Neutral': 'Deity',
  'Neutral|Chaos': 'Fury', 'Dark|Law': 'Vile', 'Dark|Neutral': 'Fiend', 'Dark|Chaos': 'Tyrant'
};
const ALIGN_V = { Light: 1, Law: 1, Dark: -1, Chaos: -1 };
const alignSide = (list, k) => { const s = list.reduce((a, x) => a + (ALIGN_V[alignCanon(x.d[k])] || 0), 0); return s >= 2 ? 2 : s <= -2 ? 0 : 1; };
const tripleAlign = list => [TRIPLE_LD[alignSide(list, 'alignLD')], TRIPLE_LC[alignSide(list, 'alignLC')]];
const FUSE_ACC = ['', 'outra sub-raça', 'outra sub-raça', 'outra sub-raça', 'mutação', 'mutação', 'sem herança', 'demônio aleatório', 'demônio aleatório'];
const fuseKey = (a, b) => [a, b].sort().join('|');
const strHash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
// nome sem acento e sem caixa (para comparar nomes de demônios)
const rFold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// tabela padrão: a sub-raça mais próxima da média das duas (luz/trevas, lei/caos e o degrau de poder, que pesa um pouco mais),
// meio degrau acima no poder, nunca uma das duas; empate decidido pelo par (sempre o mesmo resultado).
// subs = sub-raças que fundem (padrão: as da tabela de tendências, que são as mesmas das raças do livro menos Element/Mitama/Bit)
function fuseDefault(a, b, subs = Object.keys(FUSE_TRAITS)) {
  const A = FUSE_TRAITS[a], B = FUSE_TRAITS[b]; if (!A || !B) return '';
  const t = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2 + 0.5];
  const score = s => { const x = FUSE_TRAITS[s]; return Math.abs(x[0] - t[0]) + Math.abs(x[1] - t[1]) + 1.25 * Math.abs(x[2] - t[2]); };
  const cand = subs.filter(s => s !== a && s !== b && FUSE_TRAITS[s]); const best = Math.min(...cand.map(score));
  const ties = cand.filter(s => score(s) === best); return ties[strHash(fuseKey(a, b)) % ties.length];
}
const elemKeyOf = d => d.elemKey || ELEMENTALS.find(e => e.n === d.name)?.k || '';
const elemName = k => ELEMENTALS.find(e => e.k === k)?.n || 'Elemental';
const fuseBySub = (comp, s) => comp.filter(d => d.sub === s).sort((a, b) => rNum(a.level) - rNum(b.level) || a.name.localeCompare(b.name));
// preço: só os registrados no COMP (re-invocação) pagam o preço do mestre; no modo mestre (free) nada é cobrado
const fusePriceOf = (list, free) => (free ? 0 : list.filter(x => x.src === 'reg').reduce((s, x) => s + rNum(x.d.fusePrice), 0));

// ── plano de uma fusão: resultado, motivo de não fundir, preço ──
// list: [{ src, d }]; ctx: { compendium, recipes, chart(a, b), elemOf(sub), shift(elemKey, sub), charLevel (null = sem limite), gmOk, free }
function fusePlanRule(list, ctx) {
  const P = { ok: false, err: '', ings: list, price: fusePriceOf(list, ctx.free) };
  if (list.length < 2) { P.err = 'Escolha pelo menos dois demônios.'; return P; }
  P.avg = list.reduce((s, x) => s + rNum(x.d.level), 0) / list.length;
  const names = list.map(x => rFold(x.d.name)).sort().join('|');
  const rec = (ctx.recipes || []).find(r => (r.ingr || []).map(rFold).sort().join('|') === names);
  let err;
  if (rec) err = fuseRecipe(P, rec, ctx);
  else if (list.length > 5) err = 'No máximo 5 demônios numa fusão.';
  else if (list.length > 3) err = 'Quatro ou cinco demônios só fundem por receita especial (o mestre cadastra).';
  else if (list.length === 3) err = fuseTriple(P, list, ctx);
  else err = fusePair(P, list, ctx);
  if (err) { P.err = err; return P; }
  if (ctx.charLevel != null && rNum(P.result.level) > ctx.charLevel && !ctx.gmOk) {
    P.blocked = `${P.kind === 'bit' ? 'O resultado' : P.result.name} é Nv ${P.result.level}, acima do seu nível (${ctx.charLevel}).`;
  }
  P.ok = !P.blocked; return P;
}
// cada caso preenche P (kind, result, raceRes…) e devolve o motivo de não fundir, ou ''
function fuseRecipe(P, rec, ctx) {
  P.kind = 'recipe'; P.result = ctx.compendium.find(d => rFold(d.name) === rFold(rec.result));
  return P.result ? '' : `Receita especial: ${rec.result} não está no compêndio.`;
}
function fusePair(P, list, ctx) {
  const [a, b] = list.map(x => x.d);
  const ea = a.sub === 'Element', eb = b.sub === 'Element', ba = a.sub === 'Bit', bb = b.sub === 'Bit';
  if (ea && eb) return fuseMitama(P, a, b, ctx);
  if (ba && bb) return 'Dois Bits não se fundem.';
  if ((ea || eb) && (ba || bb)) return fuseBitElem(P, ba ? a : b, ctx);
  if (ba || bb) return fuseBit(P, list, ctx);
  if (ea || eb) return fuseShift(P, ea ? a : b, ea ? b : a, ctx);
  if (a.sub === b.sub) return fuseElemental(P, a.sub, ctx);
  return fuseNormal(P, a, b, list, ctx);
}
// Elemental + Elemental: a Mitama do par (dois iguais não fundem)
function fuseMitama(P, a, b, ctx) {
  const ka = elemKeyOf(a), kb = elemKeyOf(b); const m = mitamaOf(ka, kb); P.kind = 'mitama'; P.raceRes = 'Mitama';
  if (!m) return 'Dois Elementais iguais não fundem.';
  P.result = ctx.compendium.find(d => d.sub === 'Mitama' && rFold(d.name).includes(rFold(m)));
  return P.result ? '' : `${a.name} + ${b.name} dá ${m} Mitama, que ainda não está no compêndio.`;
}
// tripla: a sub-raça sai da tabela tripla pela tendência somada; o resultado como na dupla (primeiro com nível ≥ média)
function fuseTriple(P, list, ctx) {
  if (list.some(x => FUSE_NO.includes(x.d.sub))) return 'Elementais, Mitamas e Bits não entram na fusão tripla.';
  const [ld, lc] = tripleAlign(list); const rs = ctx.triple ? ctx.triple(ld, lc) : FUSE_TRIPLE_DEFAULT[ld + '|' + lc];
  P.kind = 'triple'; P.raceRes = rs; P.align = [ld, lc];
  if (!rs) return `Tendência ${ld}/${lc} não funde na tripla (tabela do mestre).`;
  const L = fuseBySub(ctx.compendium, rs).filter(d => !list.some(x => rFold(x.d.name) === rFold(d.name)));
  if (!L.length) return `A tripla ${ld}/${lc} dá ${rs}, mas não há demônio ${rs} no compêndio.`;
  P.result = L.find(d => rNum(d.level) >= P.avg) || L[L.length - 1]; return '';
}
// Elemental + Bit: sempre outro Bit, o de nível mais próximo do Bit fundido (empate: o mais baixo)
function fuseBitElem(P, bit, ctx) {
  const lv = rNum(bit.level); const dist = d => Math.abs(rNum(d.level) - lv);
  P.kind = 'bitElem'; P.raceRes = 'Bit';
  P.result = ctx.compendium.filter(d => d.sub === 'Bit' && rFold(d.name) !== rFold(bit.name))
    .sort((x, y) => dist(x) - dist(y) || rNum(x.level) - rNum(y.level) || x.name.localeCompare(y.name))[0];
  return P.result ? '' : `Elemental + ${bit.name} dá outro Bit, mas não há outro Bit no compêndio.`;
}
// Bit + demônio: raça aleatória; nível = média arredondada para baixo (sem ninguém nesse nível: o mais próximo; empate: o mais baixo).
// O sorteio é na hora de fundir; aqui fica a lista de candidatos (P.pool).
function fuseBit(P, list, ctx) {
  const lv = Math.floor(P.avg); P.kind = 'bit'; P.target = lv; P.raceRes = 'aleatória';
  const C = ctx.compendium.filter(d => !FUSE_NO.includes(d.sub) && !list.some(x => rFold(x.d.name) === rFold(d.name)));
  if (!C.length) return 'Bit dá uma raça aleatória, mas não há demônios no compêndio.';
  const best = Math.min(...C.map(d => Math.abs(rNum(d.level) - lv))); const near = C.filter(d => Math.abs(rNum(d.level) - lv) === best);
  const lo = Math.min(...near.map(d => rNum(d.level)));
  P.pool = near.filter(d => rNum(d.level) === lo).sort((x, y) => x.sub.localeCompare(y.sub) || x.name.localeCompare(y.name));
  P.result = P.pool[0]; return '';
}
// Elemental + demônio: a mesma sub-raça, um degrau acima ou abaixo (o mestre escolhe por Elemental e sub-raça)
function fuseShift(P, el, x, ctx) {
  const k = elemKeyOf(el); const step = ctx.shift(k, x.sub); const L = fuseBySub(ctx.compendium, x.sub);
  P.kind = 'shift'; P.step = step; P.raceRes = x.sub;
  const i = L.findIndex(d => rFold(d.name) === rFold(x.name));
  if (i >= 0) P.result = L[i + step];
  else P.result = step > 0 ? L.find(d => rNum(d.level) > rNum(x.level)) : L.filter(d => rNum(d.level) < rNum(x.level)).pop();
  const dir = step > 0 ? 'acima' : 'abaixo';
  return P.result ? '' : `${elemName(k)} leva ${x.name} um degrau ${dir}, mas não há demônio ${x.sub} ${dir} dele no compêndio.`;
}
// mesma sub-raça → o Elemental dela
function fuseElemental(P, sub, ctx) {
  const k = ctx.elemOf(sub); P.kind = 'elemental'; P.raceRes = 'Element';
  P.result = ctx.compendium.find(d => d.sub === 'Element' && elemKeyOf(d) === k);
  return P.result ? '' : `Mesma sub-raça (${sub}) vira o ${elemName(k)}, que ainda não está no compêndio.`;
}
// tabela: sub-raça × sub-raça → sub-raça; o primeiro com nível ≥ média (senão o mais alto); nunca um dos ingredientes
function fuseNormal(P, a, b, list, ctx) {
  const rs = ctx.chart(a.sub, b.sub); P.kind = 'normal'; P.raceRes = rs;
  if (!rs) return `${a.sub} + ${b.sub} não funde (tabela do mestre).`;
  const L = fuseBySub(ctx.compendium, rs).filter(d => !list.some(x => rFold(x.d.name) === rFold(d.name)));
  if (!L.length) return `${a.sub} + ${b.sub} dá ${rs}, mas não há demônio ${rs} no compêndio.`;
  P.result = L.find(d => rNum(d.level) >= P.avg) || L[L.length - 1]; return '';
}

// ── herança ──
// habilidade já aprendida no nível do demônio (as herdadas não têm nível de aprendizado: já vêm aprendidas)
const fuseLearned = (s, d) => !rNum(s.learn) || rNum(s.learn) <= rNum(d.level);
// o que dá para herdar: só as aprendidas no nível do ingrediente; nunca as únicas nem as que o resultado já tem.
// baseOf(s) = nome-base da habilidade (para não repetir "Agi" e "Agi +1")
function fusePoolRule(list, res, baseOf) {
  const have = new Set((res?.skills || []).map(baseOf)); const out = [];
  list.forEach(x => x.d.skills.forEach(s => {
    const k = baseOf(s); const learned = fuseLearned(s, x.d); const prev = out.find(p => p.k === k);
    if (prev) { if (prev.notYet && learned) Object.assign(prev, { s, from: x.d.name, notYet: false, locked: !!s.unique }); return; }
    out.push({ s, k, from: x.d.name, locked: !!s.unique, dup: have.has(k), notYet: !learned });
  }));
  return out;
}
const fusePickable = p => !p.locked && !p.dup && !p.notYet;
// vagas: 1 a cada 3 habilidades (não únicas) somadas dos ingredientes (mín. 1, máx. 4)
const fuseSlots = list => rClamp(Math.floor(list.reduce((t, x) => t + x.d.skills.filter(s => !s.unique).length, 0) / 3), 1, 4);
