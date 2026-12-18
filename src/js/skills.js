// ═══ SKILLS: banco de habilidades do livro + tabelas de referência ═══

const SK_CATS = ['Física', 'Mágica', 'Efeito', 'Suporte', 'Passiva', 'Automática'];
SCREENS.skills = {
  render() {
    const tab = UI.sub.skills || 'db';
    const tabs = `<div class="tabs">${[['db', 'Banco de habilidades'], ['items', 'Itens'], ['fx', 'Efeitos de status'], ['ref', 'TdC e dados'], ['limits', 'Limite por nível']].map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-act="sk-tab" data-arg="${k}">${n}</button>`).join('')}</div>`;
    return tabs + ({ db: skillDb, items: itemsRef, fx: effectsRef, ref: tdcRef, limits: limitsRef }[tab] || skillDb)();
  }
};
ACT['sk-tab'] = el => { UI.sub.skills = el.dataset.arg; refresh(); };
// ── lista de itens para consulta (todos leem; o mestre edita na Área do Mestre → ITENS) ──
function itemsRef() {
  const q = fold(UI.itemRefQ || ''); const all = dbItems();
  const list = all.filter(it => !q || fold(`${it.n} ${it.t || ''} ${it.d || ''} ${it.dmg || ''}`).includes(q));
  const types = [...new Set(list.map(it => it.t || 'Outros'))];
  const stats = it => [it.dmg ? `Dano ${esc(it.dmg)}` : '', it.hit ? `Acerto ${esc(it.hit)}` : '', it.def ? `DEF ${sign(it.def)}` : '', it.esq ? `ESQ ${sign(it.esq)}` : '', it.move ? `Desloc. ${sign(it.move)}` : '', it.armor ? `RD ${esc(it.armor)}` : '', it.dur ? `Durab. ${esc(it.dur)}` : '', `Espaço ${num(it.size, 1)}`].filter(Boolean).join(' · ');
  return `<div class="win rivet"><div class="row filters"><input type="search" class="grow1" placeholder="Buscar item, tipo ou efeito" value="${esc(UI.itemRefQ || '')}" data-act-change="item-ref-q" aria-label="Buscar item">
      <span class="small dim">${list.length} de ${all.length}</span>${isMaster() ? '<button class="btn ghost" data-act="item-ref-edit">EDITAR (MESTRE)</button>' : ''}</div>
    <p class="tiny dim" style="margin:6px 0 0">As regras gerais (limites de equipamento, acerto, alcances, armaduras) estão no SISTEMA, capítulo Itens. Para levar um item à ficha: FICHA → EQUIP./COMP.</p></div>
    ${types.map(t => `<div class="win rivet"><h2>${esc(t.toUpperCase())}</h2><table class="t"><tbody>${list.filter(it => (it.t || 'Outros') === t).map(it => `<tr><td><b>${esc(it.n)}</b><div class="tiny ye">${stats(it)}</div></td><td class="small">${hl(esc(it.d || ''))}</td></tr>`).join('')}</tbody></table></div>`).join('') || '<div class="win"><p class="mut">Nenhum item encontrado.</p></div>'}`;
}
ACT['item-ref-q'] = el => { UI.itemRefQ = el.value; refresh(); };
ACT['item-ref-edit'] = () => { if (isMaster()) go('gm', 'items'); };
function addTarget() {
  const t = UI.addTo || 'char';
  if (t === 'char') { const c = activeChar(); return c ? { o: c, label: c.name } : null; }
  if (/^comp:/.test(t) && !isMaster()) return null;
  const d = findDemon(t.replace(/^(demon|comp):/, '')); return d ? { o: d, label: d.name } : null;
}
// ícones clicáveis da busca: elementos na ordem do livro e as categorias com ícone próprio
const SK_ICON_KEYS = [...AFFS, ...SKILL_CAT_ICONS];
function skillDb() {
  const f = UI.skf || (UI.skf = { q: '', cat: '', ic: '', tier: '' });
  const tgt = addTarget(); const M = isMaster(); const all = dbSkills();
  const list = all.map((s, i) => ({ s, i })).filter(({ s }) =>
    (!f.q || fold(`${s.name} ${s.alias || ''} ${s.desc}`).includes(fold(f.q))) && (!f.cat || s.category === f.cat) && (!f.ic || skillIconKey(s) === f.ic)
    && (!f.tier || (f.tier === '0' ? !s.tier : String(s.tier) === f.tier)));
  const count = {}; all.forEach(s => { const k = skillIconKey(s); count[k] = (count[k] || 0) + 1; });
  const icons = SK_ICON_KEYS.filter(k => count[k]).map(k => `<button class="icbtn ${f.ic === k ? 'on' : ''}" data-act="skf-ic" data-arg="${esc(k)}" title="${esc(affName(k))} (${count[k]})" aria-pressed="${f.ic === k}">${affIcon(k)}<span>${esc(affName(k).replace(' (Elétrico)', ''))}</span></button>`).join('');
  const PAGE = 40; const page = Math.min(UI.skPage || 0, Math.max(0, Math.ceil(list.length / PAGE) - 1)); const shown = list.slice(page * PAGE, page * PAGE + PAGE);
  const open = UI.skOpen || (UI.skOpen = {});
  return `<div class="win rivet"><div class="row filters">
      <input type="search" placeholder="Buscar nome ou efeito" value="${esc(f.q)}" data-act-change="skf" data-arg="q" aria-label="Buscar habilidade" class="grow1">
      <select data-act-change="skf" data-arg="cat" aria-label="Categoria"><option value="">Todas as categorias</option>${SK_CATS.map(x => opt(x, f.cat)).join('')}</select>
      <select data-act-change="skf" data-arg="tier" aria-label="Tier"><option value="">Todos os tiers</option>${[1, 2, 3, 4, 5, 6].map(x => opt(String(x), f.tier, 'Tier ' + x)).join('')}<option value="0" ${f.tier === '0' ? 'selected' : ''}>Sem tier</option></select>
      <span class="small dim">${list.length} de ${all.length}</span>${f.q || f.cat || f.ic || f.tier ? '<button class="btn ghost" data-act="skf-clear">LIMPAR</button>' : ''}</div>
    <div class="icbar" role="group" aria-label="Filtrar pelo ícone">${icons}</div>
    <p class="small" style="margin:6px 0 0">${tgt ? `Adicionando a: <b class="ye">${esc(tgt.label)}</b> ${UI.addTo && UI.addTo !== 'char' ? `<button class="btn ghost" data-act="sk-target-char">USAR O PERSONAGEM</button> <button class="btn ghost" data-act="sk-back">VOLTAR AO DEMÔNIO</button>` : ''}` : '<span class="mut">Sem personagem ativo: só consulta.</span>'}
      <span class="tiny dim"> · Clique num ícone para filtrar (de novo para tirar) · "T?" = tier deduzido pelo padrão da família · "T—" = sem tier.</span></p>
    ${M ? `<div class="row" style="margin-top:6px"><span class="tag mst">MODO MESTRE</span><button class="btn grn" data-act="skdb-new">+ NOVA HABILIDADE NO BANCO</button>${S.db.skills ? `<button class="btn ghost" data-act="skdb-reset">VOLTAR AO BANCO DO LIVRO</button>` : ''}</div>` : ''}</div>
    <div class="skgrid">${shown.map(({ s, i }) => `<div class="skill sm"><div class="hd">${skillIcon(s, '')}<span class="nm">${esc(s.name)}</span>${s.alias && s.alias !== s.name ? `<span class="tiny mut">${esc(s.alias)}</span>` : ''}
      <span class="grow"></span>${tierTag(s)}</div>
      <div class="meta"><span class="tag cat-${esc(s.category)}">${esc(s.category)}</span><span class="tiny dim">${esc(affName(s.element || ''))}</span><span class="grow"></span><span class="tiny ye">${[s.mp ? 'MP ' + esc(s.mp) : '', s.hp ? 'HP ' + esc(s.hp) : '', s.tdc !== null && s.tdc !== undefined ? 'TdC ' + sign(s.tdc) : ''].filter(Boolean).join(' · ')}</span></div>
      <div class="ds ${open[i] ? '' : 'clamp'}">${hl(s.desc)}${s.effectRoll ? `<div class="tiny vi">${esc(s.effectRoll)}</div>` : ''}</div>
      <div class="row ft"><button class="btn ghost" data-act="sk-more" data-arg="${i}">${open[i] ? 'MENOS' : 'MAIS'}</button><span class="grow"></span>${tgt ? `<button class="btn grn" data-act="sk-add" data-arg="${i}">+ ADICIONAR</button>` : ''}${M ? `<button class="btn mst" data-act="skdb-edit" data-arg="${i}">EDITAR</button>` : ''}</div></div>`).join('') || '<div class="win"><p class="mut">Nada encontrado.</p></div>'}</div>
    ${list.length > PAGE ? `<div class="row pager">${Array.from({ length: Math.ceil(list.length / PAGE) }, (_, p) => `<button class="btn ${p === page ? 'ylw' : 'ghost'}" data-act="sk-page" data-arg="${p}">${p + 1}</button>`).join('')}</div>` : ''}`;
}
ACT['skf-ic'] = el => { const f = UI.skf; f.ic = f.ic === el.dataset.arg ? '' : el.dataset.arg; UI.skPage = 0; refresh(); };
ACT['skf-clear'] = () => { UI.skf = { q: '', cat: '', ic: '', tier: '' }; UI.skPage = 0; refresh(); };
ACT['sk-more'] = el => { const o = UI.skOpen || (UI.skOpen = {}); o[el.dataset.arg] = !o[el.dataset.arg]; refresh(); };
ACT.skf = el => { UI.skf[el.dataset.arg] = el.value; UI.skPage = 0; refresh(); };
ACT['sk-page'] = el => { UI.skPage = +el.dataset.arg; refresh(); document.querySelector('.skgrid')?.scrollIntoView({ block: 'start' }); };
ACT['sk-target-char'] = () => { UI.addTo = 'char'; refresh(); };
ACT['sk-back'] = () => { const t = UI.addTo || ''; if (/^comp:/.test(t)) { UI.compSel = t.slice(5); UI.sub.demons = 'comp'; } else { UI.demonSel = t.replace(/^demon:/, ''); UI.sub.demons = 'stock'; } go('demons'); };
// editor do banco (mestre)
ACT['skdb-edit'] = el => {
  if (!isMaster()) return; const i = +el.dataset.arg; const s = dbSkillsEditable()[i]; saveState();
  const f = (k, label, extra = '') => `<label class="f"><span>${label}</span><input type="text" data-bind="${k}" value="${esc(s[k] ?? '')}" ${extra}></label>`;
  openModal(`<h2>EDITAR HABILIDADE DO BANCO</h2><div data-scope="skilldb:${i}">
    <div class="grid g3" style="gap:8px">${f('name', 'NOME')}${f('alias', 'NOME ALTERNATIVO')}
      <label class="f"><span>CATEGORIA</span><select data-bind="category">${SK_CATS.map(x => opt(x, s.category)).join('')}</select></label>
      <label class="f"><span>ELEMENTO</span><select data-bind="element">${[...AFFS, ...(AFFS.includes(s.element) ? [] : [s.element || ''])].map(a => opt(a, s.element, a ? affName(a) : '—')).join('')}</select></label>
      <label class="f"><span>TIER</span><select data-bind="tier" data-num data-nullable>${['', 1, 2, 3, 4, 5, 6].map(t => opt(t, s.tier ?? '', t ? 'Tier ' + t : 'Sem tier')).join('')}</select></label>
      ${f('mp', 'CUSTO MP')}${f('hp', 'CUSTO HP')}
      <label class="f"><span>TdC</span><input type="number" min="-5" max="5" data-bind="tdc" data-nullable value="${s.tdc ?? ''}"></label>
      <label class="f"><span>CHANCE DE EFEITO %</span><input type="number" min="0" max="100" data-bind="chance" data-nullable value="${s.chance ?? ''}"></label></div>
    ${f('formula', 'FÓRMULA (ex.: 2d8 + MAG + Fogo)')}${f('effectRoll', 'ROLAGEM DE EFEITO (texto)')}
    <label class="f"><span>DESCRIÇÃO</span><textarea data-bind="desc" rows="5">${esc(s.desc || '')}</textarea></label></div>
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="modal-close">PRONTO</button><span class="grow"></span><button class="btn red" data-act="skdb-del" data-arg="${i}">APAGAR DO BANCO</button></div>`, () => { delete dbSkillsEditable()[i].tierInferred; saveState(); refresh(); });
};
ACT['skdb-new'] = () => { if (!isMaster()) return; const l = dbSkillsEditable(); l.unshift({ name: 'Nova habilidade', category: 'Mágica', element: 'Fogo', tier: 1, mp: '', desc: '', custom: true }); saveState(); UI.skf = { q: '', cat: '', ic: '', tier: '' }; UI.skPage = 0; refresh(); ACT['skdb-edit']({ dataset: { arg: '0' } }); };
ACT['skdb-del'] = el => { if (!isMaster()) return; const i = +el.dataset.arg; const s = dbSkillsEditable()[i]; askConfirm(`Apagar "${s.name}" do banco de habilidades? Fichas que já têm a habilidade continuam com ela.`, 'APAGAR', () => { dbSkillsEditable().splice(i, 1); saveState(); refresh(); }); };
ACT['skdb-reset'] = () => { if (!isMaster()) return; askConfirm('Descartar todas as edições do banco de habilidades e voltar ao banco do livro?', 'VOLTAR AO LIVRO', () => { delete S.db.skills; saveState(); refresh(); }); };
ACT['sk-add'] = el => {
  const tgt = addTarget(); if (!tgt) { toast('Escolha um personagem (ou entre como mestre para editar o compêndio).', 'bad'); return; } const s = dbSkills()[+el.dataset.arg];
  if (tgt.o.skills.some(x => x.name === s.name && x.element === s.element)) { toast(`${tgt.label} já tem ${s.name}.`, 'info'); return; }
  tgt.o.skills.push({ ...deep(s), slot: slotOfSkill(s) }); saveState();
  toast(`${s.name} → ${tgt.label}.`, 'ok'); logLine(`${L_c(s.name)} registrada em ${L_nm(tgt.label)}.`);
};
function effectsRef() {
  return `<div class="win rivet"><h2>EFEITOS DE STATUS NEGATIVOS</h2>
    <p class="small">"Elemento" é o grupo do efeito (Nervos, Mente ou Maldição): vale a afinidade de cada um nele. Atributos sempre pelo valor total.</p>
    <p class="small"><b class="ye">Aplicar:</b> d100 + nível do lançador + atributo de acerto do efeito + afinidade do lançador no elemento − atributo de resistência do alvo − afinidade do alvo no elemento. Cada +1 de afinidade vale 2% (2 pontos no d100). Afeta se chegar a 101 − chance da habilidade.</p>
    <p class="small"><b class="ye">Dificuldade para sair:</b> nível do lançador + afinidade dele no elemento + os atributos de "sair" dele, mínimo ${EFFECT_MIN_DIFF}; cai ${EFFECT_EASE_PER_ROUND} por rodada já passada.</p>
    <p class="small"><b class="ye">Sair:</b> d50 + nível do alvo + afinidade do alvo no elemento + atributo de resistência. No máximo ${EFFECT_MAX_ROUNDS} rodadas no mesmo efeito (salvo exceções); quem se livra pode agir na mesma rodada. A tela ROLAGENS faz as duas rolagens.</p>
    <div class="tscroll"><table class="t"><thead><tr><th>EFEITO</th><th>GRUPO</th><th>DESCRIÇÃO</th><th>ACERTO</th><th>RESIST.</th><th>SAIR</th><th>DURA</th></tr></thead><tbody>
    ${dbEffects().map(e => `<tr><td class="pk nowrap">${fxIcon(e.n)}${esc(e.n)}</td><td class="dim">${e.g}</td><td class="small">${esc(e.d)}${e.note ? `<div class="tiny ye">${esc(e.note)}</div>` : ''}</td><td>${esc(e.hit)}</td><td>${esc(e.res)}</td><td>${esc(e.exit)}</td><td class="nowrap">${effectLimit(e) ? 'até ' + effectLimit(e) + ' rod.' : '<span class="or">sem limite</span>'}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="win"><h2>BUFFS E DEBUFFS (acumulam até 2)</h2><table class="t"><tbody>${BUFFS.map(b => `<tr><td class="gr">${b.up}</td><td class="rd">${b.down}</td><td>${esc(b.d)}</td></tr>`).join('')}</tbody></table></div>`;
}
// modelo dos tiers 4–6 escolhido pelo mestre (degraus largos, MP caro)
const TIER_MODEL = [
  { t: 4, f: '7d8 + 1,5×ATR + El', mp: 40, avg: 72, pct: 16 },
  { t: 5, f: '10d8 + 2×ATR + El', mp: 80, avg: 96, pct: 22 },
  { t: 6, f: '14d8 + 2,5×ATR + El', mp: 140, avg: 124, pct: 28 }
];
function tdcRef() {
  return `<div class="grid g2"><div class="win rivet"><h2>TEMPO DE CANALIZAÇÃO (TdC)</h2><p class="small dim">De −5 a +5. Maior é mais rápido: quem tem TdC maior pode reagir antes. Entre −3 e +3 é Ação Padrão; +4/+5 Ação Bônus; abaixo de −3 gasta duas ações padrão.</p>
      <table class="t"><tbody>${dbTdc().map(([a, v]) => `<tr><td>${a}</td><td class="num ye">${v}</td></tr>`).join('')}</tbody></table>
      <p class="tiny dim">Bônus de TdC só vêm de Marcos do arquétipo e vantagens (AGI e INT não dão TdC por si). Cada habilidade recebe no máximo +2 de bônus; o TdC final fica entre −5 e +5. O tipo de ação é o do TdC base: bônus nunca transformam Ação Padrão em Ação Bônus.</p></div>
    <div class="win rivet"><h2>NÍVEIS DE DADO</h2><p class="small dim">Se uma habilidade aumenta o nível de dado, avance nesta ordem.</p>
      <div class="row">${DICE_LEVELS.map((d, i) => `<span class="die">${i}·${d}</span>`).join('')}</div>
      <h2 style="margin-top:12px">AFINIDADE AO RECEBER DANO</h2><table class="t"><tbody>
        <tr><td><span class="relb Fraq">FRAQ</span></td><td>+50% de dano e o atacante ganha um Mais Um!</td></tr><tr><td><span class="relb Res">RES</span></td><td>−50% de dano.</td></tr>
        <tr><td><span class="relb Nul">NUL</span></td><td>Anula o dano e cancela as outras ações do atacante.</td></tr><tr><td><span class="relb Ref">REF</span></td><td>Devolve como Almighty, sem esquiva/defesa; cancela as ações do atacante.</td></tr>
        <tr><td><span class="relb Abs">ABS</span></td><td>Absorve o dano como HP; cancela as ações do atacante.</td></tr></tbody></table></div></div>
    <div class="win rivet"><h2>MODELO PARA TIERS 4–6</h2><p class="small dim">Para criar habilidades de tier alto. Alvo único; a versão em área usa os mesmos dados com o atributo ×1 e TdC −1. ATR = atributo da habilidade (FOR/TEC nas físicas, MAG nas mágicas); El = afinidade do elemento. Cura: mesmos dados, com MAG.</p>
      <div class="tscroll"><table class="t"><thead><tr><th>TIER</th><th>FÓRMULA</th><th>MP BASE</th><th>DANO MÉDIO NO NV 30</th></tr></thead><tbody>
        ${TIER_MODEL.map(r => `<tr><td class="ye">T${r.t}</td><td>${esc(r.f)}</td><td class="num">${r.mp}</td><td class="num">~${r.avg} <span class="tiny dim">(${r.pct}% do HP médio)</span></td></tr>`).join('')}</tbody></table></div>
      <p class="tiny dim">O custo cai com a afinidade como qualquer habilidade (−15% a cada +2). Por decisão de equilíbrio, o MP pesa no começo do jogo e volta a pesar nos tiers altos.</p></div>`;
}
function limitsRef() {
  const tag = src => `<span class="tag ${src === 'livro' ? 'gr' : src === 'mestre' ? 'ye' : 'or'}">${src === 'livro' ? 'LIVRO' : src === 'mestre' ? 'MESTRE' : '—'}</span>`;
  const rows = MT_BOOK.archetypes.map(a => { const { lim, src } = archLimits(a); return lim ? `<h3>${esc(a.name.toUpperCase())} ${tag(src)}</h3><div class="tscroll"><table class="t"><thead><tr><th></th>${[1, 2, 3, 4, 5, 6].map(t => `<th>TIER ${t}</th>`).join('')}</tr></thead><tbody>
      ${Object.entries(lim).map(([k, v]) => `<tr><td>${k}</td>${v.map(x => `<td class="num">${x === null || x === undefined ? '—' : 'Nv ' + x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="small"><b>${esc(a.name)}</b>: <span class="mut">sem tabela.</span></p>`; }).join('');
  return `<div class="win rivet"><h2>LIMITAÇÕES DE SKILLS POR ARQUÉTIPO</h2><p class="small dim">Nível em que cada tier pode ser aprendido, por categoria. Cada arquétipo tem a sua tabela no livro${isMaster() ? ' (edite em MESTRE → LIMITES POR NÍVEL)' : ''}.</p>${rows}</div>`;
}
