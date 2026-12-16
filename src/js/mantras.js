// ═══ MANTRAS (Atma Avatar): seção própria no Grimório, ao lado do Compêndio ═══
// Lista do livro em MT_BOOK.mantras; o mestre edita/cria (S.db.mantras). O Atma puxa daqui os mantras que tem.
function dbMantras() { return S.db.mantras || MT_BOOK.mantras || []; }
function dbMantrasEditable() { if (!S.db.mantras) S.db.mantras = deep(MT_BOOK.mantras || []); return S.db.mantras; }
const mantraById = id => dbMantras().find(m => m.id === id) || null;
const mantraSkillsTxt = m => (m.skills || []).map(s => `${s.name} (${num(s.ap)})`).join('\n');
// "Nome (AP)" por linha → [{ name, ap }]
function mantraParseSkills(txt) {
  return String(txt || '').split('\n').map(l => l.trim().replace(/^\d+\.\s*/, '')).filter(Boolean).map(l => {
    const m = l.match(/^(.+?)\s*\((\d+)\s*(AP)?\)\.?$/i); return { name: (m ? m[1] : l).trim(), ap: m ? +m[2] : 1 };
  });
}
// cópia na ficha do Atma (AP pago começa em 0)
const mantraForChar = m => ({ id: uid(), name: m.name, src: m.id, tier: num(m.tier),
  skills: (m.skills || []).map(s => ({ name: s.name, ap: num(s.ap), paid: 0 })) });
const charHasMantra = (c, m) => !!c?.mantras?.some(x => x.src === m.id || fold(x.name) === fold(m.name));

function mantraCard(m, c, M) {
  const atma = c && c.lineage === 'Atma Avatar'; const has = atma && charHasMantra(c, m);
  const sk = (m.skills || []).map((s, i) => { const d = findSkill(s.name);
    return `<li class="small" title="${esc(d?.desc || 'Habilidade fora da lista do livro')}">${i + 1}. ${d ? skillIcon(d, 'sm') + ' ' : ''}`
      + `<b>${esc(s.name)}</b> <span class="tiny pk">${num(s.ap)} AP</span></li>`; }).join('');
  const tot = (m.skills || []).reduce((a, s) => a + num(s.ap), 0);
  return `<div class="win rivet mantra-card"><div class="row sb"><b class="px">${esc(m.name)}</b>
    <span class="row"><span class="tag ye">TIER ${num(m.tier, 1)}</span><span class="tiny dim">${tot} AP</span></span></div>
    ${m.desc ? `<p class="small dim">${esc(m.desc)}</p>` : ''}<ol class="plain">${sk || '<li class="mut small">Sem habilidades.</li>'}</ol>
    <div class="row">${atma ? (has ? '<span class="tag gr">NA FICHA</span>'
      : `<button class="btn grn" data-act="mantra-take" data-arg="${esc(m.id)}">${esc(c.name)} TEM ESTE MANTRA</button>`) : ''}
      ${M ? `<button class="btn ghost" data-act="mantra-edit" data-arg="${esc(m.id)}">EDITAR</button>`
        + `<button class="btn ghost ico" data-act="mantra-db-del" data-arg="${esc(m.id)}" aria-label="Apagar ${esc(m.name)}">×</button>` : ''}</div></div>`;
}
function mantraView() {
  const c = activeChar(); const M = isMaster(); const q = fold(UI.mantraQ || '');
  const L = dbMantras().filter(m => !q || fold(`${m.name} ${(m.skills || []).map(s => s.name).join(' ')}`).includes(q));
  const tiers = [...new Set(L.map(m => num(m.tier, 1)))].sort((a, b) => a - b);
  const body = tiers.map(t => `<h3>TIER ${t}</h3><div class="grid g3">${L.filter(m => num(m.tier, 1) === t).map(m => mantraCard(m, c, M)).join('')}</div>`)
    .join('');
  const who = c && c.lineage === 'Atma Avatar'
    ? `Mantras de ${esc(c.name)} na ficha: <b>${c.mantras.length}</b>. Puxe daqui os que ele tem ou adquiriu no jogo.`
    : 'Só personagens Atma Avatar usam mantras: abra a ficha de um Atma para puxar os dele.';
  return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">MANTRAS</h2><span class="row">
      <input type="search" class="w160" placeholder="buscar mantra ou skill…" value="${esc(UI.mantraQ || '')}"
        data-act-change="mantra-q" aria-label="Buscar mantra">
      ${M ? '<button class="btn grn" data-act="mantra-edit" data-arg="">+ NOVO MANTRA</button>' : ''}
      ${M && S.db.mantras ? '<button class="btn ghost" data-act="mantra-db-reset">VOLTAR À LISTA DO LIVRO</button>' : ''}</span></div>
    <p class="small dim">Os tiers indicam só a raridade e a força dos mantras. ${who}</p></div>${body || '<p class="mut">Nenhum mantra encontrado.</p>'}`;
}
ACT['mantra-q'] = el => { UI.mantraQ = el.value; refresh(); };
ACT['mantra-take'] = el => {
  const c = activeChar(); const m = mantraById(el.dataset.arg);
  if (!c || !m || c.lineage !== 'Atma Avatar' || charHasMantra(c, m)) return;
  const x = mantraForChar(m); c.mantras.push(x); if (!c.lin.mantraOn) c.lin.mantraOn = x.id; atmaFlushStock(c);
  logLine(`${L_nm(c.name)} obteve o mantra ${L_c(m.name)} (${x.skills.length} habilidades).`); saveState(); refresh();
};
// mestre: criar/editar um mantra da lista
ACT['mantra-edit'] = el => {
  if (!isMaster()) return; const m = mantraById(el.dataset.arg) || { id: '', name: '', tier: 1, desc: '', skills: [] };
  openModal(`<h2>${m.id ? 'EDITAR' : 'NOVO'} MANTRA</h2>
    <div class="row"><label class="f grow1"><span>NOME</span><input type="text" id="mte-n" value="${esc(m.name)}"></label>
      <label class="f"><span>TIER</span><input type="number" id="mte-t" class="w40" min="1" max="9" value="${num(m.tier, 1)}"></label></div>
    <label class="f"><span>DESCRIÇÃO (opcional)</span><input type="text" id="mte-d" class="full" value="${esc(m.desc || '')}"></label>
    <label class="f"><span>HABILIDADES NA ORDEM (uma por linha: Nome (AP))</span><textarea id="mte-s" rows="7">${esc(mantraSkillsTxt(m))}</textarea></label>
    <div class="row"><button class="btn grn" data-act="mantra-edit-ok" data-arg="${esc(m.id)}">SALVAR</button>
      <button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['mantra-edit-ok'] = el => {
  if (!isMaster()) return; const L = dbMantrasEditable(); const g = id => document.getElementById(id).value;
  const v = { name: g('mte-n').trim() || 'Mantra', tier: clamp(num(g('mte-t'), 1), 1, 9), desc: g('mte-d').trim(),
    skills: mantraParseSkills(g('mte-s')) };
  const ex = L.find(m => m.id === el.dataset.arg); if (ex) Object.assign(ex, v); else L.push({ id: 'mt-' + uid(), ...v });
  closeModal(); saveState(); toast(`Mantra ${v.name} salvo.`, 'ok'); refresh();
};
ACT['mantra-db-del'] = el => {
  if (!isMaster()) return; const m = mantraById(el.dataset.arg); if (!m) return;
  askConfirm(`Apagar o mantra ${m.name} da lista? Quem já tem na ficha continua com ele.`, 'APAGAR', () => {
    S.db.mantras = dbMantrasEditable().filter(x => x.id !== m.id); saveState(); refresh(); });
};
ACT['mantra-db-reset'] = () => {
  if (!isMaster()) return;
  askConfirm('Voltar à lista de mantras do livro? Os criados e as edições somem (as fichas não mudam).', 'VOLTAR', () => {
    delete S.db.mantras; saveState(); refresh(); });
};
