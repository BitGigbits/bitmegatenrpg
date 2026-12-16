// ═══ ATMA AVATAR: mantra inicial, AP automático (no RESUMO) e o sorteio dos atributos da forma ═══
// Regras do livro: o AP vai sozinho para a próxima habilidade do mantra, na ordem; mantra completo desperdiça.
// No nível 1 o Atma começa com um mantra de tier 1 (no lugar da habilidade inicial) e a 1ª habilidade dele já aprendida.

// mantra que recebe o AP e a próxima habilidade a pagar
function atmaNext(c) {
  const m = c.mantras.find(x => x.id === c.lin.mantraOn) || c.mantras.find(x => x.skills.some(s => s.paid < s.ap)) || null;
  return { m, s: m ? m.skills.find(s => s.paid < s.ap) || null : null };
}
// AP guardado (ganho sem mantra) entra sozinho assim que houver um mantra
function atmaFlushStock(c) {
  const n = num(c.res.AP); if (!n || !c.mantras.length) return;
  c.res.AP = 0; atmaGainAP(c, n, 'guardado');
}
// cartão do RESUMO: AP na próxima habilidade, barra, mantra que recebe
function atmaApCard(c) {
  const { m, s } = atmaNext(c);
  if (!m) {
    return { val: `<input type="number" min="0" data-act-change="atma-ap-set" value="${num(c.res.AP)}" aria-label="Pontos de Atma guardados">`
      + ' <span class="tiny dim">sem mantra: fica guardado</span>', bar: '' };
  }
  if (!s) return { val: `<b class="lg gr">✓</b> <span class="tiny dim">${esc(m.name)} masterizado: AP novo é desperdiçado</span>`, bar: atmaPick(c) };
  const val = `<input type="number" min="0" max="${s.ap}" data-act-change="atma-ap-set" value="${s.paid}" aria-label="AP em ${esc(s.name)}">`
    + ` <span class="tiny dim">/ ${s.ap} · ${esc(s.name)}</span>`;
  return { val, bar: `<div class="bar ap"><b style="width:${barPct(s.paid, s.ap)}%"></b></div>${atmaPick(c)}` };
}
const atmaPick = c => (c.mantras.length > 1 ? `<select class="tiny" data-act-change="mantra-on-sel" aria-label="Mantra que recebe o AP">${
  c.mantras.map(x => opt(x.id, atmaNext(c).m?.id, `◆ ${x.name}`)).join('')}</select>` : '');
ACT['mantra-on-sel'] = el => { const c = activeChar(); c.lin.mantraOn = el.value; saveState(); refresh(); };
// mudar o número à mão: subir = ganhar AP (aloca sozinho); descer = tira da habilidade em andamento
ACT['atma-ap-set'] = el => {
  const c = activeChar(); const v = Math.max(0, num(el.value)); const { m, s } = atmaNext(c);
  if (!m) { c.res.AP = v; saveState(); refresh(); return; }
  if (!s) { refresh(); return; }
  if (v > s.paid) atmaGainAP(c, v - s.paid, 'ficha'); else s.paid = v;
  saveState(); refresh();
};

// ── mantra inicial (criação) ──
const atmaStartPool = () => dbMantras().filter(m => num(m.tier, 1) === 1 && (m.skills || []).length);
function atmaStartMantra(c, m) {
  const old = c.mantras[0]; if (old) c.skills = c.skills.filter(s => s.from !== 'Mantra ' + old.name);
  c.mantras = []; c.lin.mantraOn = ''; if (!m) return;
  const x = mantraForChar(m); const first = x.skills[0]; first.paid = first.ap;
  c.mantras.push(x); c.lin.mantraOn = x.id; giveSkill(c, first.name, 'Mantra ' + x.name, { dormant: true });
}
function wizMantraHTML(c) {
  const cur = c.mantras[0]; const pool = atmaStartPool();
  return `<p class="small dim">Atma Avatar: no lugar da habilidade inicial, escolha um <b>mantra de tier 1</b>.
      A primeira habilidade dele já vem aprendida.</p>
    <select class="full" data-act-change="wiz-mantra" aria-label="Mantra inicial"><option value="">— escolha o mantra —</option>
      ${pool.map(m => opt(m.id, cur?.src, `${m.name}: ${(m.skills || []).map(s => `${s.name} (${num(s.ap)})`).join(', ')}`)).join('')}</select>
    ${cur ? `<p class="small">Aprendida: <b class="gr">${esc(cur.skills[0].name)}</b>
      · próximas: ${esc(cur.skills.slice(1).map(s => s.name).join(', '))}</p>` : ''}`;
}
ACT['wiz-mantra'] = el => { atmaStartMantra(WIZ.c, mantraById(el.value)); saveState(); refresh(); };

// ── atributos da forma: 1 escolhido +2; 2 sorteados +1 (podem cair no escolhido); 4 sorteados −1 (nunca o escolhido) ──
// O sorteio vale uma vez; depois, só o mestre refaz. atmaBase guarda o que saiu (para os pontos de nível ímpar e o nível 10).
const atmaRolled = c => !!c.lin.atmaBase || ATTR_KEYS.some(k => num(c.atmaDelta[k]));
ACT['atma-roll'] = () => {
  const c = activeChar(); if (atmaRolled(c) && !isMaster()) { toast('O sorteio da forma já foi feito: só o mestre refaz.', 'bad'); return; }
  openModal(`<h2>SORTEAR ATRIBUTOS DA FORMA</h2><p>Escolha o atributo que recebe +2 (não pode ser reduzido):</p>
    <div class="row">${ATTR_KEYS.map(k => `<button class="btn" data-act="atma-roll-ok" data-arg="${k}">${k}</button>`).join('')}</div>
    <p class="tiny dim">Depois, 1d8 sorteia 2 atributos com +1 (pode cair no escolhido) e 4 com −1 (nunca o escolhido; no nível 10 as reduções somem).
      Número repetido rola de novo. 1 FOR · 2 VIT · 3 TEC · 4 AGI · 5 INT · 6 MAG · 7 CAR · 8 SOR</p>`);
};
// 1d8 até sair um atributo que pode (os repetidos rolam de novo)
function atmaDraw(ok) { for (let i = 0; i < 60; i++) { const k = ATTR_KEYS[die(ATTR_KEYS.length) - 1]; if (ok(k)) return k; } return ATTR_KEYS.find(ok); }
ACT['atma-roll-ok'] = el => {
  const c = activeChar(), pick = el.dataset.arg; if (atmaRolled(c) && !isMaster()) return;
  const d = blankAttrs(0); d[pick] = 2; const ups = [], downs = [];
  const gu = diceGroup('Forma Atma · +1 em 2 atributos (1d8)');
  while (ups.length < 2) ups.push(atmaDraw(k => !ups.includes(k)));
  gu.note = ups.join(', '); ups.forEach(k => { d[k] += 1; });
  if (c.level < 10) {
    const gd = diceGroup('Forma Atma · −1 em 4 atributos (1d8)');
    while (downs.length < 4) downs.push(atmaDraw(k => k !== pick && !ups.includes(k) && !downs.includes(k)));
    gd.note = downs.join(', '); downs.forEach(k => { d[k] -= 1; });
  }
  c.atmaDelta = d; c.lin.atmaBase = { ...d }; closeModal(); saveState();
  logLine(`Forma Atma de ${L_nm(c.name)}: +2 ${pick}, +1 ${ups.join(', ')}${downs.length ? `, −1 ${downs.join(', ')}` : ''}.`); refresh();
};
// pontos de nível ímpar ainda não distribuídos (o que passou do sorteio)
function atmaOddPending(c) {
  const dl = c.atmaDelta; const base = c.lin.atmaBase;
  if (!base) { const pos = ATTR_KEYS.reduce((s, k) => s + Math.max(0, num(dl[k])), 0); return pos ? Math.max(0, 4 + Math.floor((c.level - 1) / 2) - pos) : 0; }
  const spent = ATTR_KEYS.reduce((s, k) => s + num(dl[k]) - num(base[k]), 0);
  return Math.max(0, Math.floor((c.level - 1) / 2) - spent);
}
// nível 10: as reduções do sorteio somem (mesmo se um ponto de nível ímpar foi posto em cima delas)
function atmaLv10(c) {
  const base = c.lin.atmaBase;
  if (!base) { ATTR_KEYS.forEach(k => { if (num(c.atmaDelta[k]) < 0) c.atmaDelta[k] = 0; }); return; }
  ATTR_KEYS.forEach(k => { if (num(base[k]) < 0) { c.atmaDelta[k] = num(c.atmaDelta[k]) - num(base[k]); base[k] = 0; } });
}
