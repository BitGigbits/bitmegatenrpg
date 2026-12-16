// ═══ COMBATE: duração dos buffs e ícones de efeitos/buffs embaixo das barras ═══
// Buffs e debuffs (-kaja/-nda) duram 3 rodadas e acumulam até 2 (descrição das habilidades no livro). Cada novo grau
// renova a contagem; a vantagem "Aprimoramento de Aumentos" de quem lança dá +1 rodada. Os efeitos (rules/effects.js)
// já contam as rodadas sozinhos; aqui só aparecem como ícone.
const BUFF_ROUNDS = 3;
const BUFF_PLUS = 'Aprimoramento de Aumentos';
// muda um buff no combatente; caster: a ficha de quem lançou (para a vantagem)
function buffApply(x, k, delta, caster) {
  x.buffs ||= {}; x.buffT ||= {};
  x.buffs[k] = clamp(num(x.buffs[k]) + delta, -2, 2); btFxHit(x.id, delta > 0 ? 'buff' : 'debuff');
  x.buffT[k] = x.buffs[k] ? BUFF_ROUNDS + ((caster?.vantagens || []).includes(BUFF_PLUS) ? 1 : 0) : 0;
  return x.buffs[k];
}
// fim de rodada: conta os buffs; o que chega a 0 some (buff posto à mão sem contagem ganha as 3 rodadas)
function buffTick(x) {
  const gone = []; x.buffT ||= {};
  BUFFS.forEach(b => {
    if (!num(x.buffs?.[b.k])) { x.buffT[b.k] = 0; return; }
    if (!num(x.buffT[b.k])) { x.buffT[b.k] = BUFF_ROUNDS; return; }
    x.buffT[b.k] -= 1; if (x.buffT[b.k] <= 0) { gone.push(x.buffs[b.k] > 0 ? b.up : b.down); x.buffs[b.k] = 0; x.buffT[b.k] = 0; }
  });
  return gone;
}
// ── ícones ──
const fxImg = k => (typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.fx?.[k]) || '';
// buff: ícone do grau (Maka só tem um desenho por lado: o grau vai no número)
function buffIconKey(k, v) { const s = v > 0 ? '+' : '-'; const a = Math.min(2, Math.abs(v)); return fxImg(`${k}${s}${a}`) ? `${k}${s}${a}` : `${k}${s}1`; }
function fxChip(img, label, title, badge, cls = '') {
  return `<span class="fxi ${cls}" title="${esc(title)}">${img ? `<img src="${img}" alt="${esc(label)}">` : `<b>${esc(label.slice(0, 3))}</b>`}${
    badge !== '' && badge != null ? `<i>${esc(String(badge))}</i>` : ''}</span>`;
}
// todos os ícones de um combatente: efeitos (rodadas que faltam), buffs (grau e rodadas) e Guard
function fxIconsHTML(x) {
  if (!x) return ''; const o = cmbSrc(x) || x; const out = [];
  (x.effects || []).forEach(e => out.push(fxChip(fxImg(e.n), e.n, `${e.n}${e.rounds != null ? ` · ${e.rounds} rodada(s)` : ' · sem limite'}`,
    e.rounds ?? '∞', 'bad')));
  BUFFS.forEach(b => {
    const v = num(x.buffs?.[b.k]) + (x.kind === 'char' ? num(o.buffs?.[b.k]) : 0); if (!v) return; const key = buffIconKey(b.k, v);
    const t = num(x.buffT?.[b.k]); const nm = v > 0 ? b.up : b.down;
    const x2 = Math.abs(v) > 1 && key.endsWith('1') ? ' x2' : '';
    out.push(fxChip(fxImg(key), nm, `${nm} ${sign(v)}: ${b.d}${t ? ` · ${t} rodada(s)` : ''}`, t || '', (v > 0 ? 'up' : 'down') + x2));
  });
  if (x.guard) out.push(fxChip(fxImg('guard'), 'Guard', 'Guard: −25% do próximo dano', '', 'up'));
  return out.length ? `<span class="bt-fx">${out.join('')}</span>` : '';
}
