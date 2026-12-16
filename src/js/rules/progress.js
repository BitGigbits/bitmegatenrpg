// ═══ REGRAS · progressão: EXP dos demônios e mutação na subida de nível ═══
// Regra pura (ver rules/costs.js): sem tela nem estado, tudo por parâmetro.

// EXP para o próximo nível (zera a cada nível): tabela do livro até o 20; depois +100 mil por nível
const EXP_NEXT_BOOK = [0, 100, 350, 900, 2100, 3900, 6000, 10700, 16000, 23000, 31000, 40000, 50000, 61000, 73000, 86000,
  100000, 120000, 150000, 190000, 250000];
const expNextOf = level => (level < EXP_NEXT_BOOK.length ? EXP_NEXT_BOOK[level] : 250000 + (level - 20) * 100000);
// Valor base de EXP de um demônio = EXP para o próximo nível do mesmo nível ÷ 6, arredondado a 10.
// Níveis 1, 2 e 3 dividem por 2, 3 e 4 (o começo sobe mais rápido). Dá cerca de 6 demônios do mesmo nível por nível.
const EXP_BASE_DIV = { 1: 2, 2: 3, 3: 4 };
const expBaseOf = level => {
  const lv = Math.max(1, Math.round(rNum(level, 1)));
  return Math.round(expNextOf(lv) / (EXP_BASE_DIV[lv] || 6) / 10) * 10;
};

// Mutação na subida de nível do demônio (3 atributos aleatórios no 1d8):
// três iguais = mutação dupla; dois iguais = role 1d4, e com 3 ou 4 há mutação; todos diferentes = nada.
const MUT_D4_MIN = 3;
function mutPairOf(random) {
  const counts = {}; (random || []).forEach(k => { counts[k] = (counts[k] || 0) + 1; });
  return Math.max(0, ...Object.values(counts));
}
const mutNeedsD4 = random => mutPairOf(random) === 2;
function mutCount(random, d4) {
  const r = mutPairOf(random);
  if (r >= 3) return 2;
  if (r === 2) return rNum(d4) >= MUT_D4_MIN ? 1 : 0;
  return 0;
}

// HP/MP retroativo (livro: Aumentando de nível). O modificador de VIT (HP) ou MAG (MP) que sobe neste nível
// já entra na rolagem deste nível e vale também para cada nível já passado (nível novo − 1), com frações.
// before = modificador antes da subida; roll = o usado na rolagem deste nível; final = o de depois (com mutação);
// o que subiu depois da rolagem (mutação 2, ponto escolhido depois de rolar) conta também para este nível; o que saiu
// depois de rolar (ponto desfeito) é descontado. Ex.: +1 de MAG no nível 5 = +4 de MP.
function retroGain(before, roll, final, newLevel) {
  const past = Math.max(0, Math.round(rNum(newLevel, 1)) - 1);
  const gain = (rNum(final) - rNum(before)) * past + (rNum(final) - rNum(roll));
  return Math.round(gain * 100) / 100;
}
