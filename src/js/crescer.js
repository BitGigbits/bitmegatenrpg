// ═══ Crescimento de HP e MP: o dado que der 1 pode ser re-rolado uma única vez ═══
// Vale para a criação (wizard.js), o level up de personagens (levelup.js) e de demônios (demons.js).
// r: resultado de evalFormula (com r.rolls); min: piso do total (1 por nível).

// rola o crescimento já com o piso; r.raw guarda o total sem o piso (para a re-rolagem somar certo)
function growRoll(subject, formula, label, min = 1) {
  diceGroup(label);
  const r = evalFormula(formula, subject); r.raw = r.total; r.total = Math.max(min, r.raw); r.min = min; r.label = label;
  return r;
}
const growHasOne = r => !!r && !r.rerolled && (r.rolls || []).some(x => x.v === 1);
// re-rola os 1 (uma vez só); devolve quantos dados re-rolou
function growRerollOnes(r) {
  if (!r || r.rerolled) return 0; r.rerolled = true;
  const ones = (r.rolls || []).filter(x => x.v === 1); if (!ones.length) return 0;
  const g = diceGroup(`${r.label || 'Crescimento'} · re-rolando os 1`);
  let raw = num(r.raw ?? r.total);
  ones.forEach(x => { const v = die(x.s); raw += (v - 1) * x.m; x.v = v; });
  r.raw = roundMT(raw); r.total = Math.max(num(r.min, 1), r.raw); g.total = r.total;
  r.text = `${r.text} · 1 re-rolado: ${ones.map(x => x.v).join(', ')}`;
  return ones.length;
}
// subidas automáticas: re-rolar um 1 nunca piora, então já re-rola
const growAuto = (subject, formula, label) => { const r = growRoll(subject, formula, label); growRerollOnes(r); return r.total; };
// enquanto os dados da bandeja ainda giram, não dá para confirmar
function diceBusy() {
  if (!document.querySelector('#dicetray .dslot.rolling')) return false;
  toast('Espere os dados pararem na tela.', 'info'); return true;
}
// botão "re-rolar os 1" (aparece só se algum dado deu 1 e ainda não re-rolou)
const growOnesBtn = (act, ...rs) => (rs.some(growHasOne)
  ? `<button class="btn ylw" data-act="${act}" title="Cada dado que deu 1 pode ser rolado de novo, uma única vez">RE-ROLAR OS 1</button>` : '');
