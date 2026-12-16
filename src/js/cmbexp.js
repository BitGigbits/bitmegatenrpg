// ═══ EXP DA LUTA: soma o EXP dos inimigos derrotados e divide entre os personagens aliados ═══
// Livro: o EXP de um demônio vem do nível inicial (Valores Bases por nível) com o bônus da diferença para o nível máximo
// (+25% / +50%); a dificuldade do combate soma +10% / +25% / +50%. NPC humano: o mestre define (sugestão: o valor base
// do nível dele). O total é dividido em partes iguais entre os personagens; cada parte segue a regra da linhagem
// com os demônios invocados (expShare, lineage.js).
const EXP_DIFF = [['facil', 'Fácil', 0], ['razoavel', 'Razoável', 0.1], ['dificil', 'Difícil', 0.25], ['desafiador', 'Desafiador', 0.5]];
const cmbFoesDown = st => st.list.filter(x => x.side === 'foe' && num(cmbStats(x).hp.cur) <= 0);
function cmbFoeExp(x) {
  const o = cmbSrc(x) || x;
  if (x.kind === 'npc' && (o.race || o.sub) && !x.fromChar) return demonExpValue(o);
  return EXP_BASE[clamp(num(o.level, 1), 1, EXP_BASE.length - 1)];
}
const cmbExpChars = st => st.list.filter(x => x.kind === 'char' && x.side === 'ally').map(cmbSrc).filter(Boolean);
// encerrar com inimigos derrotados e sem EXP dado: abre a tela (devolve true para não perguntar de novo)
function cmbExpAsk() {
  const st = cmbState(); if (st.expDone || !cmbFoesDown(st).length || !cmbExpChars(st).length) return false;
  ACT['cmb-exp']({ dataset: { arg: 'end' } }); return true;
}
ACT['cmb-exp'] = el => {
  const st = cmbState(); const end = el?.dataset?.arg === 'end';
  UI.cexp = { end, diff: UI.cexp?.diff || 'facil', vals: Object.fromEntries(cmbFoesDown(st).map(x => [x.id, cmbFoeExp(x)])) };
  cmbExpRender();
};
function cmbExpTotal(z) {
  const base = Object.values(z.vals).reduce((s, v) => s + num(v), 0); const d = EXP_DIFF.find(x => x[0] === z.diff) || EXP_DIFF[0];
  return Math.round(base * (1 + d[2]));
}
function cmbExpRender() {
  const st = cmbState(); const z = UI.cexp; const foes = cmbFoesDown(st); const chars = cmbExpChars(st);
  const total = cmbExpTotal(z); const each = chars.length ? Math.round(total / chars.length) : 0;
  const rows = foes.map(x => `<tr><td>${esc(cmbName(x))} <span class="tiny dim">Nv ${cmbStats(x).level}</span></td>
    <td class="num"><input type="number" class="w80" min="0" value="${num(z.vals[x.id])}" data-act-change="cexp-v" data-arg="${esc(x.id)}"
      aria-label="EXP de ${esc(cmbName(x))}"></td></tr>`).join('');
  const who = chars.map(c => {
    const r = expShare(c, each); const dm = r.demons.map(d => `${esc(d.d.name)} +${fmt(Math.round((r.base ?? each) * d.p))}`);
    return `<li><b>${esc(c.name)}</b> +${fmt(r.char)}${dm.length ? ` <span class="tiny dim">· ${dm.join(' · ')}</span>` : ''}</li>`; }).join('');
  openModal(`<h2>EXP DA LUTA</h2>
    ${foes.length ? `<table class="t"><thead><tr><th>Derrotado</th><th class="num">EXP</th></tr></thead><tbody>${rows}</tbody></table>`
      : '<p class="mut small">Nenhum inimigo derrotado.</p>'}
    <label class="f"><span>DIFICULDADE DO COMBATE</span><select data-act-change="cexp-diff">
      ${EXP_DIFF.map(([k, n, p]) => opt(k, z.diff, `${n}${p ? ` (+${p * 100}%)` : ''}`)).join('')}</select></label>
    <p>Total <b class="ye">${fmt(total)}</b>${chars.length > 1 ? ` ÷ ${chars.length} personagens = <b class="ye">${fmt(each)}</b> cada` : ''}</p>
    <ul class="small">${who || '<li class="mut">Nenhum personagem aliado no combate.</li>'}</ul>
    <p class="tiny dim">Cada parte segue a regra da linhagem com os demônios invocados (Devil Summoner: metade para os demônios).</p>
    <div class="row"><button class="btn grn" data-act="cexp-ok" ${chars.length && total ? '' : 'disabled'}>
      ${z.end ? 'DAR O EXP E ENCERRAR' : 'DAR O EXP'}</button>
      ${z.end ? '<button class="btn ghost" data-act="cexp-skip">ENCERRAR SEM EXP</button>' : ''}
      <button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
}
ACT['cexp-v'] = el => { UI.cexp.vals[el.dataset.arg] = Math.max(0, num(el.value)); cmbExpRender(); };
ACT['cexp-diff'] = el => { UI.cexp.diff = el.value; cmbExpRender(); };
ACT['cexp-ok'] = () => {
  const st = cmbState(); const z = UI.cexp; const chars = cmbExpChars(st); if (!chars.length) return;
  const total = cmbExpTotal(z); const each = Math.round(total / chars.length); const parts = [];
  chars.forEach(c => {
    const r = expShare(c, each); const base = r.base ?? each; c.exp = num(c.exp) + r.char; parts.push(`${c.name} +${fmt(r.char)}`);
    r.demons.forEach(x => { const v = Math.round(base * x.p); x.d.exp = num(x.d.exp) + v; parts.push(`${x.d.name} +${fmt(v)}`); });
  });
  st.expDone = true; closeModal(); logLine(`${L_c('EXP da luta')} (${fmt(total)}): ${esc(parts.join(' · '))}.`);
  const up = [...chars.filter(c => c.exp >= expToNext(c.level) && c.level < LEVEL_CAP).map(c => c.name),
    ...chars.flatMap(c => c.demons.filter(demonCanLevel).map(d => d.name))];
  if (up.length) toast(`Pode subir de nível: ${up.join(', ')}.`, 'ok');
  if (z.end) cmbEndNow(); else { saveState(); refresh(); }
};
ACT['cexp-skip'] = () => { cmbState().expDone = true; closeModal(); cmbEndNow(); };
