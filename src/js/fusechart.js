// ═══ CATEDRAL: tabela de fusão para consulta (dropdown no fim da Catedral) ═══
// triângulo sub-raça × sub-raça (abreviado), colunas dos Elementais (+1 / −1), Elemental × Elemental → Mitama e a tripla

// abreviação de 4 letras; se duas sub-raças colidem, as duas ganham 5
function fuseAbbrevs(subs) {
  const cut = (s, n) => s.slice(0, n); const out = {};
  subs.forEach(s => { const c = subs.filter(o => cut(o, 4) === cut(s, 4)).length; out[s] = cut(s, c > 1 ? 5 : 4); });
  return out;
}
// uma linha do triângulo: sub-raça i com todas as anteriores, a diagonal (Elemental) e as colunas dos Elementais
function fuseChartRow(a, i, subs, ab) {
  const cells = subs.slice(0, i).map(b => {
    const r = fuseChart(a, b); const t = `${a} + ${b} → ${r || 'não funde'}`;
    return `<td class="${r ? '' : 'no'}" title="${esc(t)}">${r ? esc(ab[r] || r.slice(0, 4)) : '—'}</td>`;
  }).join('');
  const el = elemOfSub(a); const diag = `<td class="dg" title="${esc(`${a} + ${a} → ${elemName(el)}`)}">${esc(el.slice(0, 4))}</td>`;
  const sh = ELEMENTALS.map(e => { const v = elemShift(e.k, a);
    return `<td class="${v > 0 ? 'up' : 'dn'}" title="${esc(`${e.n} + ${a}: um degrau ${v > 0 ? 'acima' : 'abaixo'}`)}">${v > 0 ? '+1' : '−1'}</td>`;
      }).join('');
  return `<tr><th title="${esc(a)}">${esc(ab[a])}</th>${cells}${diag}${'<td class="pad"></td>'.repeat(subs.length - i - 1)}<td class="gap"></td>${sh}</tr>`;
}
function fuseChartMitama() {
  const head = ELEMENTALS.map(e => `<th title="${esc(e.n)}">${esc(e.k.slice(0, 4))}</th>`).join('');
  const rows = ELEMENTALS.map(a => `<tr><th title="${esc(a.n)}">${esc(a.k.slice(0, 4))}</th>${ELEMENTALS.map(b => {
    const m = mitamaOf(a.k, b.k); return `<td class="${m ? 'mi' : 'no'}">${m ? esc(m) : '—'}</td>`; }).join('')}</tr>`).join('');
  return `<table class="fchart"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}
function fuseChartTriple() {
  const rows = TRIPLE_LD.slice().reverse().map(ld => `<tr><th>${ld}</th>${TRIPLE_LC.slice().reverse().map(lc => {
    const r = fuseTripleOf(ld, lc); return `<td class="${r ? '' : 'no'}">${r ? esc(r) : '—'}</td>`; }).join('')}</tr>`).join('');
  return `<table class="fchart"><thead><tr><th></th><th>Law</th><th>Neutral</th><th>Chaos</th></tr></thead><tbody>${rows}</tbody></table>`;
}
function fuseChartRef() {
  const subs = FUSE_SUBS; const ab = fuseAbbrevs(subs);
  const head = subs.map(s => `<th title="${esc(s)}"><span>${esc(ab[s])}</span></th>`).join('');
  const elHead = ELEMENTALS.map(e => `<th title="${esc(e.n)}"><span>${esc(e.k.slice(0, 4))}</span></th>`).join('');
  const rows = subs.map((a, i) => fuseChartRow(a, i, subs, ab)).join('');
  const legend = subs.map(s => `<b>${esc(ab[s])}</b> ${esc(s)}`).join(' · ');
  return `<details class="win fchart-box"><summary class="px">TABELA DE FUSÃO (CONSULTA)</summary>
    <p class="tiny dim">Linha + coluna → sub-raça do resultado. A diagonal é o Elemental que a mesma sub-raça gera. Nas colunas dos
      Elementais, <span class="lg">+1</span> sobe um degrau e <span class="rd">−1</span> desce. Passe o mouse para o nome inteiro.</p>
    <div class="tscroll"><table class="fchart tri"><thead><tr><th></th>${head}<th class="gap"></th>${elHead}</tr></thead><tbody>${rows}</tbody></table></div>
    <div class="grid g2" style="margin-top:8px"><div><h3>ELEMENTAL + ELEMENTAL = MITAMA</h3>${fuseChartMitama()}</div>
      <div><h3>FUSÃO TRIPLA (TENDÊNCIA SOMADA)</h3>${fuseChartTriple()}
        <p class="tiny dim">Light/Law +1, Dark/Chaos −1 de cada um; 2 ou mais vira o lado, senão Neutral. Quatro ou cinco só por receita.</p></div></div>
    <p class="tiny dim">${legend}</p></details>`;
}
