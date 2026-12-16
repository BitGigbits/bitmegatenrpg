// ═══ DEMÔNIOS: Demon Summoning Program (estoque, invocação) e Compêndio ═══
// O compêndio é do mestre: todos veem, só o mestre edita (scope "comp:ID" exige o modo mestre).

function newDemon(o = {}) {
  return normalizeDemon(Object.assign({ id: uid(), name: 'Demônio', race: 'Fiend', sub: 'Fairy', arcana: '', level: 1, lvInit: 1, lvMax: 2, alignLC: 'Neutral', alignLD: 'Neutral',
    attrs: blankAttrs(8), hp: { cur: 20, max: 20 }, mp: { cur: 10, max: 10 }, magnCost: 0, maccaCost: 0, magnHeld: 0, likes: '', notes: '', summoned: false, exp: 0 }, o));
}
function normalizeDemon(d) {
  d.attrs = Object.assign(blankAttrs(0), d.attrs || {}); d.aff = Object.assign(blankAff(), d.aff || {});
  AFFS.forEach(a => { if (typeof d.aff[a] !== 'object' || !d.aff[a]) d.aff[a] = { v: num(d.aff[a]), rel: '' }; });
  d.skills = d.skills || []; d.buffs = Object.assign({ taru: 0, maka: 0, raku: 0, suku: 0 }, d.buffs || {}); d.effects = d.effects || [];
  d.hp = d.hp || { cur: 1, max: 1 }; d.mp = d.mp || { cur: 0, max: 0 }; d.history = d.history || [];
  d.alignLC = alignCanon(d.alignLC); d.alignLD = alignCanon(d.alignLD);
  d.traits = d.traits || []; demonAtk(d); d.arcana = arcanaCanon(d.arcana) || d.arcana || ''; d.img = d.img || ''; d.token = typeof d.token === 'string' ? d.token : ''; d.key = d.key || null;
  // fichas antigas tinham esq/def prontos: vira a base (sem o modificador)
  if (d.defBase === undefined && d.def !== undefined) { d.defBase = num(d.def) - attrMod(d.attrs.VIT); delete d.def; }
  if (d.esqBase === undefined && d.esq !== undefined) { d.esqBase = num(d.esq) - attrMod(d.attrs.AGI); delete d.esq; }
  // recursos iniciais: MAGn = 3 × custo de MAGn e Macca = 2 × custo de Macca (ponto de partida; o mestre ajusta)
  if (!d.resInit && (num(d.magnCost) || num(d.maccaCost))) {
    if (!num(d.magnHeld)) d.magnHeld = 3 * num(d.magnCost);
    if (!num(d.macca)) d.macca = 2 * num(d.maccaCost);
    d.resInit = true;
  }
  d.level = clamp(num(d.level, 1), 1, LEVEL_CAP); d.macca = Math.max(0, num(d.macca));
  if (d.sub === 'Bit' && d.race === 'Outros') d.race = 'Bit'; // a raça dos Bit se chamava "Outros"
  // Redução de Dano: era a característica "Armadura" (texto do livro); vira campo ao lado de DEF/ESQ/PP
  if (d.rd === undefined) {
    const i = d.traits.findIndex(t => t && fold(t.n || '') === 'armadura'); const t = i >= 0 ? d.traits.splice(i, 1)[0] : null;
    const m = t ? String(t.d || '').match(/^\s*(\d+)\s*de redu[çc][ãa]o de dano\.?\s*$/i) : null; d.rd = t ? (m ? m[1] : String(t.d || '')) : '';
  }
  d.hidden = !!d.hidden;
  return d;
}
// demônio do documento "Compêndio de Demônios" → registro do compêndio
function seedDemon(raw) {
  const skills = raw.skills.map(r => {
    const s = findSkill(r.name); const o = s ? deep(s) : { name: r.name, category: /passiva/i.test(r.cost) ? 'Passiva' : '', element: /passiva/i.test(r.cost) ? 'Passiva' : '', desc: r.desc || '', missing: true };
    o.learn = r.learn; if (r.tier) o.tier = r.tier; o.cost = r.cost;
    const mp = String(r.cost).match(/(\d+)\s*MP/i); if (mp) o.mp = mp[1];
    if (/HP/i.test(r.cost)) o.hp = String(r.cost).replace(/\s*do HP/i, '');
    if (/auto/i.test(r.cost)) o.category = 'Automática'; if (/passiva/i.test(r.cost)) o.category = 'Passiva';
    o.slot = slotOfSkill(o); return o;
  });
  const lvMax = Math.max(raw.lvInit, ...raw.skills.map(s => num(s.learn)));
  return newDemon({
    name: raw.name, seedName: raw.name, race: raceGroupOf(raw.race), sub: raw.race, arcana: raw.arcana, level: raw.lvInit, lvInit: raw.lvInit, lvMax,
    alignLC: raw.alignLC, alignLD: raw.alignLD, attrs: Object.assign(blankAttrs(10), raw.attrs),
    hp: { cur: num(raw.hp, 1), max: num(raw.hp, 1) }, mp: { cur: num(raw.mp), max: num(raw.mp) },
    magnCost: raw.magnCost, maccaCost: raw.maccaCost, defBase: raw.defBase, esqBase: raw.esqBase, ppBase: raw.ppBase,
    aff: deep(raw.aff), traits: deep(raw.traits), skills, key: raw.key ? deep(raw.key) : null,
    img: typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.portraits?.[raw.name] ? 'seed:' + raw.name : ''
  });
}
function findDemon(id) {
  for (const c of S.chars) { const d = c.demons.find(x => x.id === id); if (d) return d; }
  return compFind(id);
}
function demonExpValue(d) { const base = EXP_BASE[clamp(num(d.lvInit, 1), 1, EXP_BASE.length - 1)]; return Math.round(base * EXP_MAXDIFF(num(d.lvMax) - num(d.lvInit))); }

SCREENS.demons = {
  render() {
    const c = activeChar(); const tab = UI.sub.demons || 'stock';
    const tabs = `<div class="tabs"><button class="tab ${tab === 'stock' ? 'on' : ''}" data-act="dm-tab" data-arg="stock">DEMÔNIOS DO USUÁRIO</button><button class="tab ${tab === 'comp' ? 'on' : ''}" data-act="dm-tab" data-arg="comp">COMPÊNDIO (${compVisible().length})</button><button class="tab ${tab === 'mantra' ? 'on' : ''}" data-act="dm-tab" data-arg="mantra">MANTRAS (${dbMantras().length})</button><button class="tab ${tab === 'fuse' ? 'on' : ''}" data-act="dm-tab" data-arg="fuse">CATEDRAL DAS SOMBRAS</button></div>`;
    if (tab === 'comp') return tabs + compendiumView();
    if (tab === 'fuse') return tabs + fuseView();
    if (tab === 'mantra') return tabs + mantraView();
    if (!c) return tabs + noChar();
    const lim = demonLimits(c); const sumN = c.demons.filter(d => d.summoned).length;
    const sel = c.demons.find(d => d.id === UI.demonSel) || c.demons[0];
    const list = c.demons.map(d => `<li class="sel-item ${sel && d.id === sel.id ? 'on' : ''}" data-act="dm-sel" data-arg="${esc(d.id)}" role="button" tabindex="0">
      ${demonImg(d) ? `<img class="thumb" src="${demonImg(d)}" alt="">` : ''}<span class="px dnm">${esc(d.name)}</span><span class="dim tiny">${esc(d.sub)} Nv ${d.level}</span><span class="grow"></span>${d.summoned ? '<span class="tag gr">INVOCADO</span>' : '<span class="tag mut">COMP</span>'}</li>`).join('');
    return tabs + `<div class="grid side md ${UI.dmOpen && sel ? 'md-open' : ''}"><div class="md-list"><div class="win rivet"><h2>DEMON SUMMONING PROGRAM</h2>
        ${lim ? `<p class="small">Invocados <b class="${sumN > lim.summoned ? 'rd' : 'ye'}">${sumN}/${lim.summoned}</b> · Estoque <b class="${c.demons.length > lim.stock ? 'rd' : 'ye'}">${c.demons.length}/${lim.stock}</b></p>` : `<p class="small or">${esc(c.lineage)} não tem limite de demônios definido no livro.</p>`}
        ${list ? `<ul class="menu-list">${list}</ul>` : '<p class="mut">Nenhum contrato ainda.</p>'}
        <hr class="sep"><div class="row"><button class="btn grn" data-act="dm-from-comp">+ DO COMPÊNDIO</button><button class="btn ghost" data-act="dm-new">+ FICHA EM BRANCO</button>
          <label class="btn ghost" title="Demônio exportado (.json)">IMPORTAR DEMÔNIO<input type="file" accept=".json,application/json" data-act-change="dm-import" hidden></label></div></div>
        ${lineageOf(c).demons ? `<div class="win"><p class="small">Invocar, pagar a manutenção, dividir o EXP e ceifar ficam na ficha, aba DEMÔNIOS.</p><button class="btn" data-act="go-dm-panel">ABRIR NA FICHA</button></div>` : ''}</div>
      <div class="md-sheet"><button class="btn ghost md-back" data-act="md-back" data-arg="dm">← LISTA DE DEMÔNIOS</button>${sel ? demonSheet(sel, 'demon:' + sel.id, { owned: true, edit: true }) : '<div class="win"><p class="mut">Contrate um demônio do compêndio ou crie uma ficha.</p></div>'}</div></div>`;
  }
};
ACT['dm-tab'] = el => { UI.sub.demons = el.dataset.arg; UI.dmOpen = false; UI.compOpen = false; refresh(); };
ACT['dm-sel'] = el => { UI.demonSel = el.dataset.arg; UI.dmOpen = true; refresh(); mdTop(); };
ACT['open-demon'] = el => { UI.demonSel = el.dataset.arg; UI.dmOpen = true; UI.sub.demons = 'stock'; go('demons'); };
ACT['dm-new'] = () => { const c = activeChar(); const d = newDemon(); c.demons.push(d); UI.demonSel = d.id; UI.dmOpen = true; saveState(); refresh(); };
ACT['dm-from-comp'] = () => {
  if (!S.compendium.length) { toast('O Compêndio está vazio.', 'info'); return; }
  const c = activeChar();
  openModal(`<h2>CONTRATAR DO COMPÊNDIO</h2><p class="small dim">Cria uma cópia do registro como demônio de ${esc(c.name)}.${c.lineage === 'Devil Summoner' ? ` Devil Summoner: só demônios de nível até ${c.level}.` : ''}</p>
    <div class="dd"><input type="search" id="dmc-q" class="full" placeholder="Digite o nome ou a raça do demônio…" data-act-input="dmc-q" autocomplete="off" aria-label="Buscar demônio no compêndio" aria-controls="dmc-list">
      <input type="hidden" id="dmc" value=""><ul id="dmc-list" class="menu-list dd-list" role="listbox" aria-label="Demônios encontrados"></ul></div>
    <p id="dmc-pick" class="small dim">Nenhum demônio escolhido.</p>
    <label class="row tiny" title="Vazio = o nível inicial do compêndio. Maior só se ele foi encontrado mais forte por aí.">Contratado no nível
      <input type="number" id="dmc-lv" class="w40" min="1" max="${LEVEL_CAP}" placeholder="inicial" aria-label="Nível no contrato"></label>
    ${isMaster() && [LIN_DEVIL, LIN_DEMI].includes(c.lineage) ? '<label class="row tiny" style="margin-top:6px"><input type="checkbox" id="dmc-gm"> Mestre deixou (nível acima do personagem por meio especial da história)</label>' : ''}
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="dm-from-comp-ok">CONTRATAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
  dmcList(''); document.getElementById('dmc-q')?.focus();
};
// lista que filtra enquanto digita (nome, raça ou sub-raça, sem acento)
const DMC_MAX = 40;
function dmcList(q) {
  const c = activeChar(); const f = fold(String(q || '').trim()); const box = document.getElementById('dmc-list'); if (!box) return;
  const cur = document.getElementById('dmc')?.value;
  const all = compVisible().filter(d => !f || fold(`${d.name} ${d.race} ${d.sub}`).includes(f))
    .sort((a, b) => (f ? Number(!fold(b.name).startsWith(f)) - Number(!fold(a.name).startsWith(f)) : 0) || a.sub.localeCompare(b.sub) || a.level - b.level || a.name.localeCompare(b.name));
  const over = d => [LIN_DEVIL, LIN_DEMI].includes(c.lineage) && num(d.level) > c.level;
  box.innerHTML = all.slice(0, DMC_MAX).map(d => `<li class="sel-item ${d.id === cur ? 'on' : ''}" data-act="dmc-pick" data-arg="${esc(d.id)}" role="option" tabindex="0" aria-selected="${d.id === cur}">
      ${demonImg(d) ? `<img class="thumb" src="${demonImg(d)}" alt="">` : ''}<span class="px dnm">${esc(d.name)}</span><span class="dim tiny">${esc(d.race)} · ${esc(d.sub)} · Nv ${d.level}</span><span class="grow"></span>${over(d) ? '<span class="tag or">acima do seu nível</span>' : ''}</li>`).join('')
    + (all.length > DMC_MAX ? `<li class="tiny dim" style="padding:4px 8px">+${all.length - DMC_MAX} outros: continue digitando para filtrar.</li>` : '')
    || '<li class="mut small" style="padding:4px 8px">Nenhum demônio com esse nome ou raça.</li>';
}
ACT['dmc-q'] = el => dmcList(el.value);
ACT['dmc-pick'] = el => {
  const d = compFind(el.dataset.arg); if (!d) return;
  document.getElementById('dmc').value = d.id; document.getElementById('dmc-q').value = d.name;
  const p = document.getElementById('dmc-pick'); p.className = 'small'; p.innerHTML = `Escolhido: <b class="ye">${esc(d.name)}</b> · ${esc(d.race)} · ${esc(d.sub)} · Nv ${d.level}`;
  dmcList(d.name);
};
ACT['dm-from-comp-ok'] = () => {
  const c = activeChar(); const src = compFind(document.getElementById('dmc').value); if (!src) { toast('Escolha um demônio na lista.', 'info'); return; }
  const L = lineageOf(c); const lim = demonLimits(c);
  const gmOk = isMaster() && !!document.getElementById('dmc-gm')?.checked;
  const lv = clamp(num(document.getElementById('dmc-lv')?.value, num(src.lvInit, 1)), num(src.lvInit, 1), LEVEL_CAP); // nunca abaixo do inicial
  if ([LIN_DEVIL, LIN_DEMI].includes(L.n) && lv > c.level && !gmOk) {
    toast(`${L.n} não contrata demônio de nível maior que o seu (${src.name} Nv ${lv}). O mestre pode liberar.`, 'bad'); return; }
  if (lim && c.demons.length >= lim.stock) { toast(`Estoque cheio (${c.demons.length}/${lim.stock}): desfaça um contrato antes.`, 'bad'); return; }
  const d = normalizeDemon(deep(src)); d.level = num(src.lvInit, num(src.level, 1)); d.id = uid(); d.summoned = false; d.fromComp = src.id;
  // pedido acima do nível inicial: sobe sozinho até lá (atributos, mutações e HP/MP rolados)
  const ups = lv > num(d.level) ? demonAutoLevel(d, lv) : 0;
  d.contractAt = c.level; d.lvAtContract = num(d.level); d.whispered = false; if (gmOk && num(d.level) > c.level) d.gmOk = true; c.demons.push(d); UI.demonSel = d.id; closeModal(); saveState();
  logLine(`${L_ok('Contrato')}: ${L_nm(d.name)} (Nv ${lv}) entrou no COMP de ${L_nm(c.name)}.${ups ? ` Subiu ${ups} nível(is) sozinho desde o inicial.` : ''}`);
  UI.sub.demons = 'stock'; refresh();
};

// ficha de um demônio. opts.owned: é de um personagem (invocar); opts.edit: pode editar (dono ou mestre no compêndio)
function demonSheet(d, scope, opts = {}) {
  const ed = !!opts.edit; const subs = DEMON_RACES.find(r => r.g === d.race)?.subs || [d.sub];
  const dc = demonCoef(d); const ri = raceInfo(d.sub); const img = demonImg(d);
  const skills = d.skills.map((s, i) => skillCard(s, i, d, { owner: scope, readonly: !ed && !opts.owned, demonEdit: ed })).join('') || '<p class="mut">Sem habilidades.</p>';
  const ro = ed ? '' : 'disabled';
  // as características inatas são do demônio: fixas depois do registro (só o mestre muda); ficha em branco o dono preenche
  const tEd = ed && (isMaster() || !d.fromComp);
  const coefIn = (k, label, val) => `<label class="f"><span>${label}</span><span class="row nowrap"><input type="number" class="w40" data-bind="${k}" data-nullable value="${d[k] ?? ''}" placeholder="?"> <b class="ye" title="base + modificador">= ${fmt(val)}</b></span></label>`;
  return `<div data-scope="${esc(scope)}" class="dsheet"><fieldset class="plain" ${ro}><div class="win rivet">
      <div class="dtop">${img ? `<div class="portrait"><img src="${img}" alt="Retrato de ${esc(d.name)}"></div>` : ''}
      <div class="grow1">
      <div class="row sb"><input type="text" class="px dname" data-bind="name" value="${esc(d.name)}" aria-label="Nome do demônio">
        <div class="row">${opts.owned ? `<button class="btn ${d.summoned ? 'red' : 'grn'}" data-act="dm-summon" data-arg="${esc(d.id)}">${d.summoned ? 'RETORNAR' : 'INVOCAR'}</button>` : ''}
          ${ed && opts.owned ? `<button class="btn ylw" data-act="dm-level" data-arg="${esc(d.id)}" ${d.level >= LEVEL_CAP ? 'disabled title="Nível limite"' : ''}>▲ NÍVEL ${d.level} → ${Math.min(LEVEL_CAP, d.level + 1)}</button>` : ''}</div></div>
      ${demonActsHTML(d, opts)}
      <p class="dim small" style="margin:4px 0">${esc(d.race)} · <b class="lg">${esc(d.sub)}</b> · ${esc(d.alignLD)}/${esc(d.alignLC)} · EXP ao ser derrotado <b class="ye">${demonExpValue(d)}</b></p>
      <div class="grid g4 dinfo">
        <label class="f"><span>RAÇA</span><select data-bind="race">${DEMON_RACES.map(r => opt(r.g, d.race)).join('')}</select></label>
        <label class="f"><span>SUB-RAÇA</span><select data-bind="sub">${[...new Set([...subs, d.sub])].map(s => opt(s, d.sub)).join('')}</select></label>
        ${demonArcIn(d)}
        ${opts.owned ? `<label class="f"><span>NÍVEL ATUAL</span><input type="number" min="1" max="${LEVEL_CAP}" data-bind="level" value="${d.level}" title="Vai até o nível ${LEVEL_CAP}"></label>` : ''}
        <label class="f" title="Nível inicial do registro e nível em que aprende a última habilidade. Não é o limite: o demônio sobe até o nível ${LEVEL_CAP}."><span>NV INICIAL / ÚLTIMA SKILL</span><span class="row nowrap"><input type="number" class="w40" min="1" max="${LEVEL_CAP}" data-bind="lvInit" value="${d.lvInit}" aria-label="Nível inicial"${opts.owned ? '' : ' data-after="comp-lvinit"'}><input type="number" class="w40" min="1" max="${LEVEL_CAP}" data-bind="lvMax" value="${d.lvMax}" aria-label="Nível da última habilidade"></span></label>
        <label class="f"><span>LIGHT—DARK</span><select data-bind="alignLD">${ALIGN_LD.map(a => opt(a, d.alignLD)).join('')}</select></label>
        <label class="f"><span>LAW—CHAOS</span><select data-bind="alignLC">${ALIGN_LC.map(a => opt(a, d.alignLC)).join('')}</select></label>
        <label class="f"><span>CUSTO MAGn / MACCA</span><span class="row nowrap"><input type="number" class="w40" min="0" data-bind="magnCost" data-nullable value="${d.magnCost ?? ''}" placeholder="?"><input type="number" class="w40" min="0" data-bind="maccaCost" data-nullable value="${d.maccaCost ?? ''}" placeholder="?"></span></label>
        ${coefIn('defBase', 'DEFESA BASE', dc.def)}${coefIn('esqBase', 'ESQUIVA BASE', dc.esq)}${coefIn('ppBase', 'PERCEPÇÃO BASE', dc.pp)}${demonRdIn(d)}
        ${opts.owned ? '' : `<label class="f" title="Preço para usar este demônio do compêndio como ingrediente na Catedral das Sombras. Vazio = não dá para usar."><span>PREÇO NA CATEDRAL (ћ)</span><input type="number" min="0" data-bind="fusePrice" data-nullable value="${d.fusePrice ?? ''}" placeholder="sem preço"></label>`}</div>
      ${d.fusion ? `<p class="tiny dim" style="margin:4px 0 0">Nasceu na Catedral das Sombras: ${d.fusion.from.map(esc).join(' + ')}${d.fusion.inherited?.length ? ` · herdou ${d.fusion.inherited.map(esc).join(', ')}` : ''}${d.fusion.acc ? ` · acidente (1d8 = ${d.fusion.acc})` : ''}.</p>` : ''}${d.test ? '<p class="tiny or" style="margin:4px 0 0">Demônio de TESTE da Catedral das Sombras.</p>' : ''}</div></div>
      ${ed && (opts.owned || isMaster()) ? `<div class="grid g2 imgrow">${imgPicker('demon:' + d.id, 'img', 'Retrato')}${imgPicker('demon:' + d.id, 'token', 'Token')}</div>` : d.token ? `<div class="row" style="margin-top:6px"><img class="tokimg" src="${esc(d.token)}" alt="Token de ${esc(d.name)}"><span class="tiny dim">token</span></div>` : ''}
      <div class="grid g2" style="margin-top:8px">
        <div>${demonStatsHTML(d, opts)}${opts.owned ? restBtnsHTML('demon', d.id) : ''}
          ${ri ? `<div class="raceinfo"><h3>RAÇA ${esc(d.sub.toUpperCase())}</h3>${ri.hp ? `<p class="small">Crescimento: ${hl(ri.hp)} de HP · ${hl(ri.mp || '?')} de MP</p>` : ''}${ri.traits?.length ? `<p class="small">Características da raça <span class="tiny dim">(o que demônios desta raça costumam ter)</span>:${ri.traits.map(t => `<b class="lg">${esc(t.n)}</b> <span class="dim">(${esc(t.d)})</span>`).join(' · ')}</p>` : ''}</div>` : ''}</div>
        <div>${ATTRS.map(a => `<div class="attr-row dattr"><span class="nm">${a.n}</span>${opts.owned && ed ? stepper(`<input type="number" class="w40" min="0" max="${ATTR_MAX}" data-bind="attrs.${a.k}" value="${num(d.attrs[a.k])}" aria-label="${a.n}">`, a.n) : `<input type="number" class="w40" min="0" max="${ATTR_MAX}" data-bind="attrs.${a.k}" value="${num(d.attrs[a.k])}" aria-label="${a.n}">`}
          <span class="num ${sgnCls(attrMod(d.attrs[a.k]))}">${sign(attrMod(d.attrs[a.k]))}</span><div class="pips"><b style="width:${num(d.attrs[a.k]) / ATTR_MAX * 100}%"></b></div>
          ${opts.owned || !ed ? `<button class="btn ghost" data-act="dm-roll" data-arg="${esc(d.id)}|${a.k}" ${ro ? '' : ''}>d50</button>` : '<span></span>'}</div>`).join('')}</div></div>
      ${opts.owned ? `<div class="dstatus">${demonStatusHTML(d)}</div>` : ''}
    </div>
    <div class="win rivet"><h2>CARACTERÍSTICAS INATAS ${d.fromComp && !isMaster() ? '<span class="tiny dim">fixas do demônio</span>' : ''}</h2>
      ${demonAtkHTML(d, tEd)}
      ${d.traits.map((t, i) => tEd ?`<div class="row trait"><input type="text" class="w160" data-bind="traits.${i}.n" value="${esc(t.n)}" aria-label="Nome"><input type="text" class="grow1" data-bind="traits.${i}.d" value="${esc(t.d)}" aria-label="Descrição"><button class="btn ghost ico" data-act="dm-trait-del" data-arg="${esc(scope)}|${i}" aria-label="Remover">×</button></div>`
        : `<p class="small"><b class="lg">${esc(t.n)}</b>${t.d ? ': ' + hl(t.d) : ''}</p>`).join('') || '<p class="mut small">Nenhuma.</p>'}
      ${tEd ? `<button class="btn ghost" data-act="dm-trait-add" data-arg="${esc(scope)}">+ CARACTERÍSTICA</button>` : ''}</div>
    <div class="win rivet"><h2>AFINIDADES</h2>${affGridHTML(d, '', { readonly: !ed })}</div>
    </fieldset>
    <div class="win rivet"><div class="row sb"><h2 style="margin:0">SKILLS <span class="tiny dim">nível em que aprende · tier · custo</span></h2>${ed ? `<div class="row"><button class="btn grn" data-act="dm-skill-browse" data-arg="${esc(scope)}">+ DO BANCO</button><button class="btn ghost" data-act="dm-skill-custom" data-arg="${esc(scope)}">+ PRÓPRIA</button></div>` : ''}</div><hr class="sep">${skills}</div>
    <fieldset class="plain" ${ro}>
    <div class="win rivet"><h2>DEMON KEY ${d.key ? `· <span class="ye">${esc(d.key.name)}</span>` : ''}</h2>
      ${ed ? `<label class="f"><span>NOME DA KEY (vazio = sem Demon Key)</span><input type="text" value="${esc(d.key?.name || '')}" data-act-change="dm-key" data-arg="${esc(scope)}|name"></label>
        <div class="grid g2"><label class="f"><span>TRAÇOS (um por linha)</span><textarea rows="5" data-act-change="dm-key" data-arg="${esc(scope)}|traits">${esc((d.key?.traits || []).join('\n'))}</textarea></label>
        <label class="f"><span>SKILLS (uma por linha: Nome (250 MAGn))</span><textarea rows="5" data-act-change="dm-key" data-arg="${esc(scope)}|skills">${esc((d.key?.skills || []).map(s => `${s.name} (${s.magn} MAGn)`).join('\n'))}</textarea></label></div>`
        : d.key ? `<div class="grid g2"><div><h3>TRAÇOS</h3>${d.key.traits.map(t => `<p class="small">• ${hl(t)}</p>`).join('') || '<p class="mut">—</p>'}</div><div><h3>SKILLS</h3>${d.key.skills.map(s => `<p class="small">• <b>${esc(s.name)}</b> <span class="ye">${s.magn} MAGn</span></p>`).join('') || '<p class="mut">—</p>'}</div></div>` : '<p class="mut small">Sem Demon Key (usada pelo Demon Gazer).</p>'}</div>
    <div class="win"><label class="f"><span>PERSONALIDADE, GOSTOS E PEDIDOS</span><textarea data-bind="likes" data-norender rows="2">${esc(d.likes || '')}</textarea></label>
      <label class="f"><span>NOTAS</span><textarea data-bind="notes" data-norender rows="${clamp((d.notes || '').split('\n').length + 1, 2, 14)}">${esc(d.notes || '')}</textarea></label></div>
    </fieldset>
    </div>`;
}
// LV, HP, MP, EXP, MAGn e Macca em caixinhas lado a lado (sem o vão enorme entre o rótulo e o valor)
function demonStatsHTML(d, opts) {
  const n = (k, v, cls = 'w40', min = ' min="0"', t = '') => `<input type="number" class="${cls}"${min} data-bind="${k}" value="${v}"${t ? ` title="${t}"` : ''}>`;
  const box = (lb, cls, body) => `<div class="dst"><span class="dst-l ${cls}">${lb}</span><span class="dst-v">${body}</span></div>`;
  const note = num(d.lvMax) > d.level ? `última skill no Nv ${d.lvMax}` : 'todas as skills aprendidas';
  return `<div class="dstats">${box('LV', '', `${d.level}<span class="dim"> / ${LEVEL_CAP}</span><span class="lvnote">${note}</span>`)}
    ${box('HP', 'lbl-hp', `${n('hp.cur', d.hp.cur, 'w40', '')} / ${n('hp.max', d.hp.max)}`)}${box('MP', 'lbl-mp', `${n('mp.cur', d.mp.cur)} / ${n('mp.max', d.mp.max)}`)}
    ${opts.owned ? box('EXP', '', n('exp', num(d.exp), 'w100')) : ''}
    ${box('MAGn', 'vi', n('magnHeld', num(d.magnHeld), 'w100', ' min="0"', 'MAGn que o demônio carrega (começa em 3 × o custo de MAGn)'))}
    ${box('ћ MACCA', 'ye', n('macca', num(d.macca), 'w100', ' min="0"', 'Macca que o demônio carrega (começa em 2 × o custo de Macca)'))}</div>
    ${opts.owned ? `${hpBar(d.hp.cur, d.hp.max)}<div class="bar mp" style="margin-top:4px"><b style="width:${barPct(d.mp.cur, d.mp.max)}%"></b></div>` : ''}`;
}
// botões da ficha (desfazer contrato, exportar, validar; mestre no compêndio) logo abaixo do nome, sem precisar descer
function demonActsHTML(d, opts) {
  const id = esc(d.id);
  const own = `${isMaster() ? `<button class="btn ghost" data-act="dm-to-comp" data-arg="${id}">REGISTRAR NO COMPÊNDIO</button>` : ''}
    <button class="btn ghost" data-act="dm-validate" data-arg="${id}" title="Compara com o registro do compêndio">VALIDAR</button>
    <button class="btn ghost" data-act="dm-export" data-arg="${id}" title="Arquivo .json só deste demônio (importe em DEMÔNIOS DO USUÁRIO)">EXPORTAR (.json)</button>
    <button class="btn red" data-act="dm-del" data-arg="${id}">DESFAZER CONTRATO</button>`;
  const btns = opts.owned ? own : isMaster() ? compMasterBtns(d) : '';
  return btns ? `<div class="row dacts">${btns}</div>` : '';
}
// Arcana: escreve o nome (com sugestões) e a miniatura da carta aparece ao lado
const demonArcIn = d => `<label class="f"><span>ARCANA</span><span class="row nowrap arcin">${arcanaMini(d.arcana)}`
  + `<input type="text" data-bind="arcana" value="${esc(d.arcana)}" list="arc-list">${arcanaDatalist()}</span></label>`;
const demonRdIn = d => `<label class="f" title="Quanto o demônio reduz de cada dano recebido (era a característica Armadura)">`
  + `<span>REDUÇÃO DE DANO</span><input type="text" class="w100" data-bind="rd" value="${esc(d.rd || '')}" placeholder="0"></label>`;
// mestre, no compêndio: duplicar para modificar, esconder dos jogadores e apagar
const compMasterBtns = d => `<button class="btn ghost" data-act="comp-dup" data-arg="${esc(d.id)}" title="Cria uma cópia para modificar">DUPLICAR</button>`
  + `<button class="btn ${d.hidden ? 'ylw' : 'ghost'}" data-act="comp-hide" data-arg="${esc(d.id)}">`
  + `${d.hidden ? '👁 MOSTRAR AOS JOGADORES' : '🚫 ESCONDER DOS JOGADORES'}</button>`
  + `<button class="btn red" data-act="dm-del" data-arg="${esc(d.id)}">APAGAR DO COMPÊNDIO</button>`;
ACT['comp-dup'] = el => {
  if (!isMaster()) return; const o = compFind(el.dataset.arg); if (!o) return; const L = compListOf(o); const i = L.indexOf(o);
  const d = normalizeDemon(deep(o)); d.id = uid(); d.name = `${d.name} (cópia)`; delete d.seedName;
  L.splice(i + 1, 0, d); UI.compSel = d.id; UI.compOpen = true; saveState(); refresh(); toast(`Cópia criada: ${d.name}.`, 'ok');
};
ACT['comp-hide'] = el => {
  if (!isMaster()) return; const d = compFind(el.dataset.arg); if (!d) return;
  d.hidden = !d.hidden; saveState(); refresh();
  toast(d.hidden ? `${d.name}: escondido dos jogadores.` : `${d.name}: visível para os jogadores.`, 'ok');
};
// o que os jogadores veem do compêndio (o mestre vê tudo)
const compVisible = () => (isMaster() ? [...S.compendium, ...compXVisible()] : [...S.compendium, ...compXVisible()].filter(d => !d.hidden));
function traitLock(d) { if (d && d.fromComp && !isMaster()) { toast('As características inatas são fixas do demônio: só o mestre muda.', 'bad'); return true; } return false; }
// no compêndio o demônio é só consulta: o "nível" dele é o inicial (o nível atual nasce no contrato)
function compLevelSync(d) { if (d) { d.lvInit = Math.max(1, num(d.lvInit, num(d.level, 1))); d.level = d.lvInit; } return d; }
ACT['comp-lvinit'] = el => { const d = scopeObj(el); if (compHas(d)) compLevelSync(d); };
function scopeDemon(scope) { if (/^comp:/.test(scope) && !isMaster()) { toast('Só o mestre edita o compêndio.', 'bad'); return null; } return findDemon(scope.split(':')[1]); }
ACT['dm-trait-add'] = el => { const d = scopeDemon(el.dataset.arg); if (!d || traitLock(d)) return; d.traits.push({ n: 'Nova característica', d: '' }); saveState(); refresh(); };
ACT['dm-trait-del'] = el => { const [sc, i] = el.dataset.arg.split('|'); const d = scopeDemon(sc); if (!d || traitLock(d)) return; d.traits.splice(+i, 1); saveState(); refresh(); };
ACT['dm-key'] = el => {
  const [sc, k] = el.dataset.arg.split('|'); const d = scopeDemon(sc); if (!d) return;
  if (k === 'name') { const n = el.value.trim(); if (!n) d.key = null; else d.key = Object.assign({ traits: [], skills: [] }, d.key || {}, { name: n }); }
  else { d.key = d.key || { name: d.name, traits: [], skills: [] }; const lines = el.value.split('\n').map(s => s.trim()).filter(Boolean);
    if (k === 'traits') d.key.traits = lines;
    else d.key.skills = lines.map(l => { const m = l.match(/^(.+?)\s*\((\d+)\s*MAGn\)/i); return m ? { name: m[1].trim(), magn: +m[2] } : { name: l, magn: 0 }; }); }
  saveState(); refresh();
};
ACT['dm-roll'] = el => { const [id, k] = el.dataset.arg.split('|'); const d = findDemon(id); rollTest(d, { label: `Teste de ${k}`, mod: attrMod(d.attrs[k]) }); };
ACT['dm-skill-browse'] = el => { if (!scopeDemon(el.dataset.arg)) return; UI.addTo = el.dataset.arg; go('skills'); };
ACT['dm-skill-custom'] = el => { if (!scopeDemon(el.dataset.arg)) return; openSkillEditor(el.dataset.arg); };
// retrato: arquivo (reduzido para caber no armazenamento) ou link
// square: corta o centro num quadrado (tokens)
// GIF fica como veio (redesenhar tiraria a animação); acima do limite, melhor usar um link
const GIF_MAX = 2 * 1024 * 1024;
function resizeImage(file, maxH, cb, square = false) {
  const rd = new FileReader();
  if (file.type === 'image/gif') {
    if (file.size > GIF_MAX) { toast(`GIF grande demais (${(file.size / 1048576).toFixed(1)} MB; máximo 2 MB). Use um link do GIF.`, 'bad'); return; }
    rd.onload = () => cb(rd.result); rd.readAsDataURL(file); return;
  }
  rd.onload = () => {
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement('canvas'); const g = cv.getContext('2d');
      if (square) { const side = Math.min(im.width, im.height); const out = Math.min(maxH, side); cv.width = cv.height = out; g.drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, out, out); }
      else { const s = Math.min(1, maxH / im.height, (maxH * 1.2) / im.width); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); g.drawImage(im, 0, 0, cv.width, cv.height); }
      let url = cv.toDataURL('image/webp', 0.82); if (!url.startsWith('data:image/webp')) url = cv.toDataURL('image/png'); cb(url);
    };
    im.onerror = () => toast('Não consegui ler a imagem.', 'bad'); im.src = rd.result;
  };
  rd.readAsDataURL(file);
}
function canEditDemon(d) { return compHas(d) ? isMaster() : true; }
// ── foto e token (personagens e demônios): arquivo ou link ──
// alvo: "char:ID" ou "demon:ID"; campo: portrait / img (foto) ou token
const IMG_SIZE = { portrait: 340, img: 340, token: 160, atmaPortrait: 340, atmaToken: 160 };
const isTokField = f => /token/i.test(f); // token: recorte quadrado
function imgOwner(ref) {
  const [k, id] = String(ref).split(':');
  if (k === 'char') return S.chars.find(c => c.id === id) || null;
  const d = findDemon(id); if (!d) return null;
  if (!canEditDemon(d)) { toast('Só o mestre edita o compêndio.', 'bad'); return null; }
  return d;
}
const imgUrl = v => (v && v.startsWith('seed:') ? demonImg({ img: v }) : v || '');
function imgPicker(ref, field, label) {
  const o = imgOwner(ref); const v = o?.[field];
  return `<div class="imgpick ${isTokField(field) ? 'tok' : ''}"><div class="prev">${v ? `<img src="${esc(imgUrl(v))}" alt="${esc(label)}">` : `<span class="mut">sem ${esc(label.toLowerCase())}</span>`}</div>
    <div class="row"><label class="btn ghost">${esc(label.toUpperCase())} (ARQUIVO)<input type="file" accept="image/*" data-act-change="img-file" data-arg="${esc(ref)}|${field}" hidden></label>
      <button class="btn ghost" data-act="img-url" data-arg="${esc(ref)}|${field}">LINK</button>${v ? `<button class="btn ghost" data-act="img-del" data-arg="${esc(ref)}|${field}">REMOVER</button>` : ''}
      ${v && !/^https?:/i.test(v) ? `<button class="btn ghost" data-act="img-white" data-arg="${esc(ref)}|${field}" title="Apaga o fundo branco ligado às bordas da imagem">TIRAR FUNDO BRANCO</button>` : ''}</div></div>`;
}
// fundo branco → transparente: pinta a partir das bordas tudo o que é quase branco e ligado à borda (o branco dentro do desenho fica),
// e suaviza a borda do recorte (pixels claros vizinhos ficam semitransparentes). Devolve um data URL WebP (PNG se o navegador não tiver WebP).
function whiteBgOff(src, { min = 228, spread = 22, holes = 0.004, seal = 0, ink = 170 } = {}) {
  return new Promise((ok, fail) => {
    const im = new Image(); im.onerror = () => fail(new Error('imagem ilegível'));
    im.onload = () => {
      const W = im.naturalWidth, H = im.naturalHeight; const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const img = x.getImageData(0, 0, W, H); const p = img.data;
      // seal: engrossa o traço escuro em N pixels só para o preenchimento não vazar por falhas do contorno (desenho com roupa branca)
      let sealed = null;
      if (seal) {
        sealed = new Uint8Array(W * H); for (let k = 0; k < W * H; k++) { const i = k * 4; if (p[i + 3] > 128 && (p[i] + p[i + 1] + p[i + 2]) / 3 < ink) sealed[k] = 1; }
        for (let s = 0; s < seal; s++) { const nx = sealed.slice(); for (let k = 0; k < W * H; k++) { if (sealed[k]) continue; const c = k % W, r = (k - c) / W;
          if ((c > 0 && sealed[k - 1]) || (c < W - 1 && sealed[k + 1]) || (r > 0 && sealed[k - W]) || (r < H - 1 && sealed[k + W])) nx[k] = 1; } sealed = nx; }
      }
      const white = i => { if (sealed && sealed[i / 4]) return false; const r = p[i], g = p[i + 1], b = p[i + 2]; return p[i + 3] < 16 || (r >= min && g >= min && b >= min && Math.max(r, g, b) - Math.min(r, g, b) <= spread); };
      const bg = new Uint8Array(W * H); const q = [];
      const push = k => { if (!bg[k] && white(k * 4)) { bg[k] = 1; q.push(k); } };
      for (let i = 0; i < W; i++) { push(i); push((H - 1) * W + i); } for (let j = 0; j < H; j++) { push(j * W); push(j * W + W - 1); }
      const flood = () => { while (q.length) { const k = q.pop(); const i = k % W, j = (k - i) / W; if (i > 0) push(k - 1); if (i < W - 1) push(k + 1); if (j > 0) push(k - W); if (j < H - 1) push(k + W); } };
      flood();
      // buracos fechados de branco puro (entre as pernas, por exemplo): só os grandes, para não apagar brilhos e roupas claras
      if (holes) {
        const seen = new Uint8Array(W * H); const pure = k => { const i = k * 4; return p[i] >= 247 && p[i + 1] >= 247 && p[i + 2] >= 247; };
        for (let k0 = 0; k0 < W * H; k0++) {
          if (bg[k0] || seen[k0] || !pure(k0)) continue;
          const comp = [k0]; seen[k0] = 1; for (let n = 0; n < comp.length; n++) { const k = comp[n]; const i = k % W, j = (k - i) / W;
            [i > 0 && k - 1, i < W - 1 && k + 1, j > 0 && k - W, j < H - 1 && k + W].forEach(m => { if (m !== false && !seen[m] && !bg[m] && pure(m)) { seen[m] = 1; comp.push(m); } }); }
          if (comp.length >= holes * W * H) comp.forEach(k => { bg[k] = 1; q.push(k); });
        }
        flood();
      }
      // a borda clara do recorte (antisserrilhado no branco) também sai, em duas passadas
      for (let pass = 0; pass < 2 + seal; pass++) {
        const add = [];
        for (let k = 0; k < W * H; k++) { if (bg[k]) continue; const c = k % W, r = (k - c) / W; const i = k * 4;
          if (((c > 0 && bg[k - 1]) || (c < W - 1 && bg[k + 1]) || (r > 0 && bg[k - W]) || (r < H - 1 && bg[k + W])) && p[i] >= 200 && p[i + 1] >= 200 && p[i + 2] >= 200 && Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) <= 40) add.push(k); }
        add.forEach(k => { bg[k] = 1; });
      }
      for (let k = 0; k < W * H; k++) {
        const i = k * 4;
        if (bg[k]) { p[i + 3] = 0; continue; }
        const c = k % W, r = (k - c) / W; const near = (c > 0 && bg[k - 1]) || (c < W - 1 && bg[k + 1]) || (r > 0 && bg[k - W]) || (r < H - 1 && bg[k + W]);
        if (near) { const lum = (p[i] + p[i + 1] + p[i + 2]) / 3; if (lum > 150) p[i + 3] = Math.round(p[i + 3] * clamp((255 - lum) / 105, 0.15, 1)); }
      }
      x.putImageData(img, 0, 0); let out = cv.toDataURL('image/webp', 0.9); if (!out.startsWith('data:image/webp')) out = cv.toDataURL('image/png'); ok(out);
    };
    im.src = src;
  });
}
ACT['img-white'] = el => {
  const [ref, field] = el.dataset.arg.split('|'); const o = imgOwner(ref); if (!o || !o[field]) return;
  whiteBgOff(imgUrl(o[field])).then(url => { o[field] = url; saveState(); refresh(); renderParty(); toast('Fundo branco removido.', 'ok'); }).catch(() => toast('Não consegui ler essa imagem.', 'bad'));
};
ACT['img-file'] = el => {
  const [ref, field] = el.dataset.arg.split('|'); const o = imgOwner(ref); const f = el.files[0]; el.value = ''; if (!o || !f) return;
  resizeImage(f, IMG_SIZE[field] || 340, url => { o[field] = url; saveState(); refresh(); renderParty(); }, isTokField(field));
};
ACT['img-url'] = el => {
  const [ref, field] = el.dataset.arg.split('|'); const o = imgOwner(ref); if (!o) return;
  openModal(`<h2>${isTokField(field) ? 'TOKEN' : 'FOTO'} POR LINK</h2><form data-act-submit="img-url-ok" data-arg="${esc(ref)}|${field}"><input type="url" id="imgurl" class="full" placeholder="https://..." value="${esc(/^https?:/.test(o[field] || '') ? o[field] : '')}">
    <p class="tiny dim">A imagem do link só aparece com internet.</p><div class="row"><button class="btn grn" type="submit">USAR</button><button class="btn ghost" type="button" data-act="modal-close">CANCELAR</button></div></form>`);
};
ACT['img-url-ok'] = el => {
  const [ref, field] = el.dataset.arg.split('|'); const o = imgOwner(ref); if (!o) return; const v = document.getElementById('imgurl').value.trim();
  if (v && !/^https?:\/\//i.test(v)) { toast('Use um link http(s).', 'bad'); return; } o[field] = v; closeModal(); saveState(); refresh(); renderParty();
};
ACT['img-del'] = el => { const [ref, field] = el.dataset.arg.split('|'); const o = imgOwner(ref); if (!o) return; o[field] = ''; saveState(); refresh(); renderParty(); };
ACT['dm-img'] = el => { const d = findDemon(el.dataset.arg); const f = el.files[0]; if (!d || !f || !canEditDemon(d)) return; resizeImage(f, 340, url => { d.img = url; saveState(); refresh(); }); el.value = ''; };
ACT['dm-img-url'] = el => {
  const d = findDemon(el.dataset.arg); if (!d || !canEditDemon(d)) return;
  openModal(`<h2>RETRATO POR LINK</h2><form data-act-submit="dm-img-url-ok" data-arg="${esc(d.id)}"><input type="url" id="dimg" class="full" placeholder="https://..." value="${esc(/^https?:/.test(d.img) ? d.img : '')}">
    <p class="tiny dim">A imagem do link só aparece com internet.</p><div class="row"><button class="btn grn" type="submit">USAR</button><button class="btn ghost" type="button" data-act="modal-close">CANCELAR</button></div></form>`);
};
ACT['dm-img-url-ok'] = el => { const d = findDemon(el.dataset.arg); const v = document.getElementById('dimg').value.trim(); if (v && !/^https?:\/\//i.test(v)) { toast('Use um link http(s).', 'bad'); return; } d.img = v; closeModal(); saveState(); refresh(); };
ACT['dm-img-del'] = el => { const d = findDemon(el.dataset.arg); if (!d || !canEditDemon(d)) return; d.img = ''; saveState(); refresh(); };
ACT['dm-summon'] = el => {
  const c = activeChar(); const d = findDemon(el.dataset.arg);
  if (d.summoned) { d.summoned = false; logLine(`${L_c('Retornando')} ${L_nm(d.name)} ao COMP.`); saveState(); refresh(); return; }
  if (demonSummonPay(c, d)) { saveState(); refresh(); }
};
// paga e marca a invocação (ficha e combate: cmblin.js); false = não pôde invocar (o toast diz o porquê)
function demonSummonPay(c, d) {
  const lim = demonLimits(c); const n = c.demons.filter(x => x.summoned).length;
  if (lim && n >= lim.summoned) { toast(`Limite de ${lim.summoned} demônio(s) invocado(s) para ${c.lineage}.`, 'bad'); return false; }
  const L = lineageOf(c);
  if ([LIN_DEVIL, LIN_DEMI].includes(L.n) && d.contractAt == null && num(d.level) > c.level) toast(`Atenção: ${d.name} está acima do seu nível.`, 'info');
  if (L.n === 'Star Summoner') {
    const sp = Math.ceil(d.level / 2) + 1; if (c.res.SP < sp) { toast(`SP insuficiente (${sp}).`, 'bad'); return false; }
    c.res.SP -= sp; d.summoned = true; logLine(`${L_ok('Invocando')} ${L_nm(d.name)}: −${sp} SP (dura 4 horas).`);
  } else {
    const mg = num(d.magnCost), mc = num(d.maccaCost);
    if (num(c.magn.cur) < mg) { toast(`MAGn insuficiente (${mg}).`, 'bad'); return false; }
    if (num(c.macca) < mc) { toast(`Macca insuficiente (${mc} ћ; você tem ${num(c.macca)}).`, 'bad'); return false; }
    c.magn.cur -= mg; c.macca = Math.max(0, num(c.macca) - mc); d.summoned = true;
    logLine(`${L_ok('Invocando')} ${L_nm(d.name)}: −${mg} MAGn, −${mc} ћ.`);
  }
  return true;
}
ACT['dm-to-comp'] = el => {
  if (!isMaster()) { toast('Só o mestre registra no compêndio.', 'bad'); return; }
  const d = findDemon(el.dataset.arg); const ex = S.compendium.find(x => x.name === d.name && x.level === d.level);
  const copy = normalizeDemon(deep(d)); copy.id = ex ? ex.id : uid(); copy.summoned = false; copy.lvInit = num(copy.level, 1); compLevelSync(copy);
  if (ex) Object.assign(ex, copy); else S.compendium.push(copy);
  saveState(); toast(`${d.name} ${ex ? 'atualizado' : 'registrado'} no Compêndio.`, 'ok');
};
ACT['dm-del'] = el => {
  const id = el.dataset.arg; const d = findDemon(id); const inComp = compHas(d);
  if (inComp && !isMaster()) { toast('Só o mestre apaga do compêndio.', 'bad'); return; }
  askConfirm(`Remover ${d.name}${inComp ? ' do compêndio' : ''}? Isso não pode ser desfeito.`, 'REMOVER', () => {
    if (inComp) { const L = compListOf(d); L.splice(L.indexOf(d), 1); } else S.chars.forEach(c => { c.demons = c.demons.filter(x => x.id !== id); });
    saveState(); refresh();
  });
};

// tem EXP para o próximo nível (e não está no limite)
const demonCanLevel = d => num(d.level, 1) < LEVEL_CAP && num(d.exp) >= expToNext(num(d.level, 1));
const demonLvBtn = d => `<button class="btn ylw" data-act="dm-level" data-arg="${esc(d.id)}">▲ NÍVEL ${d.level} → ${Math.min(LEVEL_CAP, d.level + 1)}</button>`;
// subir de nível de demônio: 3 atributos aleatórios (1d8) + 1 à escolha; dois iguais = 1d4 (3–4 mutação), três = mutação dupla
// o compêndio é só o registro: sobe de nível o demônio que está com um jogador
ACT['dm-level'] = el => {
  const d = findDemon(el.dataset.arg); if (!d) return;
  if (compHas(d)) { toast('O compêndio é só o registro: contrate o demônio para subir de nível.', 'info'); return; }
  if (num(d.level) >= LEVEL_CAP) { toast(`Nível limite (${LEVEL_CAP}).`, 'info'); return; }
  UI.dlv = { id: el.dataset.arg, random: [], d4: null, pick: null, muts: [], hp: 0, mp: 0, hpR: null, mpR: null }; renderDemonLevel();
};
// botões do atributo à escolha: ★ no que a subida inteligente sugere (base, skills, ataque e uso)
function dlvPickBtns(d, z) {
  const sug = smartAttrs(d, 1)[0]; const why = smartWhy(d);
  return ATTR_KEYS.map(k => `<button class="btn ${z.pick === k ? 'ylw' : ''}" data-act="dlv-pick" data-arg="${k}"
    ${k === sug ? `title="Sugerido${why ? ': ' + esc(why) : ''}"` : ''}>${k === sug ? '★ ' : ''}${k} ${num(d.attrs[k])}</button>`).join('');
}
// três iguais = mutação dupla; dois iguais = 1d4 (3 ou 4 = mutação); rules/progress.js
const dlvMutN = z => mutCount(z.random, z.d4);
const dlvNeedD4 = z => mutNeedsD4(z.random) && !z.d4;
function renderDemonLevel() {
  const z = UI.dlv, d = findDemon(z.id); const ri = raceInfo(d.sub); const mutN = dlvMutN(z);
  // como vai ficar: atributos (3 aleatórios + o escolhido + mutação 2), HP/MP e coeficientes
  const rt = z.hpR ? dlvRetroOf(d, z) : { hp: 0, mp: 0 };
  const x = deep(d); x.attrs = dlvRollAttrs(d, z); x.level = d.level + 1; x.hp.max += num(z.hp) + rt.hp; x.mp.max += num(z.mp) + rt.mp;
  z.muts.filter(m => mutReady(m, x)).forEach(m => mutApply(x, deep(m)));
  const c0 = demonCoef(d), c1 = demonCoef(x);
  const ready = z.random.length && z.pick && z.hpR && !dlvNeedD4(z) && z.muts.length >= mutN && z.muts.every(m => mutReady(m, d));
  openModal(`<h2>${esc(d.name)} · NÍVEL ${d.level} → <span class="ye">${d.level + 1}</span></h2>
    <h3>3 ATRIBUTOS ALEATÓRIOS (3d8)</h3>
    <div class="row">${z.random.length ? z.random.map(k => `<span class="tag lg big">${k}</span>`).join('') : `<button class="btn" data-act="dlv-roll">ROLAR 3d8</button>`}
      ${dlvD4HTML(z, mutN)}</div>
    ${mutN ? `${z.muts.map((m, i) => mutHTML(d, m, 'dlv', i, { hp: z.hp + rt.hp, mp: z.mp + rt.mp })).join('')}${z.muts.length < mutN ? `<div class="row" style="margin-top:6px"><button class="btn ylw" data-act="dlv-mut">ROLAR MUTAÇÃO (1d6)${mutN === 2 ? ` · ${z.muts.length + 1} de 2` : ''}</button></div>` : ''}` : ''}
    <h3 style="margin-top:10px">1 ATRIBUTO À ESCOLHA</h3><div class="row">${dlvPickBtns(d, z)}</div>
    <h3 style="margin-top:10px">HP E MP</h3><p class="tiny dim">${ri?.hp ? `Raça ${esc(d.sub)}: ${esc(ri.hp)} de HP e ${esc(ri.mp || '?')} de MP por nível.` : 'O livro não define o crescimento desta raça: combine com o mestre.'}</p>
    ${dlvHpHTML(z, ri)}${z.hpR ? lvRetroHTML(d.attrs, mutAttrsAfter(dlvRollAttrs(d, z), z.muts), d.level + 1, rt) : ''}
    ${lvDiffHTML(d, x, [['HP máx.', num(d.hp.max), num(x.hp.max)], ['MP máx.', num(d.mp.max), num(x.mp.max)], ['DEF', c0.def, c1.def], ['ESQ', c0.esq, c1.esq], ['PP', c0.pp, c1.pp]])}
    <hr class="sep"><div class="row"><button class="btn big grn" data-act="dlv-ok" ${ready ? '' : 'disabled'}>CONFIRMAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button>
      ${ready ? '' : `<span class="tiny dim">Falta: ${[!z.random.length && '3d8', dlvNeedD4(z) && 'rolar o 1d4 da mutação', !z.pick && 'atributo à escolha', !z.hpR && 'rolar HP e MP', z.muts.length < mutN && 'rolar a mutação', z.muts.some(m => !mutReady(m, d)) && 'escolhas da mutação'].filter(Boolean).join(', ')}</span>`}</div>`);
}
ACT['dlv-roll'] = () => { const g = diceGroup('Subida de nível · 3 atributos (1d8)'); UI.dlv.random = rollDice(3, 8).map(i => ATTR_KEYS[i - 1]); UI.dlv.d4 = null; g.note = UI.dlv.random.join(', '); renderDemonLevel(); };
// dois atributos iguais: 1d4, e só 3 ou 4 dão mutação
function dlvD4HTML(z, mutN) {
  if (mutN) return `<span class="crit">${mutN === 2 ? 'MUTAÇÃO DUPLA!' : 'MUTAÇÃO!'}</span>${z.d4 ? ` <span class="tiny dim">(1d4 = ${z.d4})</span>` : ''}`;
  if (dlvNeedD4(z)) return '<span class="tiny or">Dois iguais!</span> <button class="btn ylw" data-act="dlv-d4">ROLAR 1d4 (3 ou 4 = mutação)</button>';
  if (z.d4) return `<span class="tiny dim">1d4 = ${z.d4}: sem mutação</span>`;
  return '<span class="tiny dim">dois iguais = 1d4 (3 ou 4 = mutação) · três iguais = mutação dupla</span>';
}
ACT['dlv-d4'] = () => { const g = diceGroup('Mutação? (1d4: 3 ou 4)'); UI.dlv.d4 = die(4); g.note = UI.dlv.d4 >= MUT_D4_MIN ? 'MUTAÇÃO' : 'nada'; renderDemonLevel(); };
ACT['dlv-mut'] = () => { const d = findDemon(UI.dlv.id); UI.dlv.muts.push(mutRoll(d)); renderDemonLevel(); };
ACT['dlv-pick'] = el => { UI.dlv.pick = el.dataset.arg; renderDemonLevel(); };
// HP e MP: só pela rolagem na tela (uma vez), com a re-rolagem dos 1
function dlvHpHTML(z, ri) {
  const f = `${esc(ri?.hp || '1d10 + VIT')} / ${esc(ri?.mp || '1d10 + MAG')}`;
  if (!z.hpR) return `<div class="row"><button class="btn" data-act="dlv-hpmp">ROLAR ${f}</button></div>`;
  return `<div class="row"><span>HP <b class="ye">+${z.hp}</b> <span class="tiny dim">${esc(z.hpR.text)}</span>
    · MP <b class="cy">+${z.mp}</b> <span class="tiny dim">${esc(z.mpR.text)}</span></span>${growOnesBtn('dlv-ones', z.hpR, z.mpR)}</div>`;
}
ACT['dlv-hpmp'] = () => {
  const z = UI.dlv; if (z.hpR) return; const d = findDemon(z.id); const ri = raceInfo(d.sub);
  // o VIT/MAG que sobe neste nível já entra na rolagem (os atributos rolados e o escolhido até agora)
  z.rollAttrs = dlvRollAttrs(d, z); const sub = { ...d, attrs: z.rollAttrs };
  z.hpR = growRoll(sub, ri?.hp || '1d10 + VIT', 'Crescimento de HP'); z.mpR = growRoll(sub, ri?.mp || '1d10 + MAG', 'Crescimento de MP');
  z.hp = z.hpR.total; z.mp = z.mpR.total; renderDemonLevel();
};
ACT['dlv-ones'] = () => { const z = UI.dlv; growRerollOnes(z.hpR); growRerollOnes(z.mpR); z.hp = z.hpR.total; z.mp = z.mpR.total; renderDemonLevel(); };
ACT['dlv-ok'] = () => {
  if (diceBusy()) return; const z = UI.dlv, d = findDemon(z.id); if (!z.hpR) return; const hp = num(z.hp), mp = num(z.mp);
  d.exp = Math.max(0, num(d.exp) - expToNext(num(d.level, 1))); // gasta o EXP do nível, como no personagem
  const b = lvSnap(d); const r = dlvApply(d, z, hp, mp); const { evolving } = r;
  closeModal(); lineageDemonLevel(d); saveState();
  logLine(lvLogHTML(`<span class="crit">LEVEL UP!</span> ${L_nm(d.name)} chegou ao nível ${L_n(d.level)}.`, dlvLogRows(b, d, z, r)));
  if (evolving) toast(`${d.name} evolui agora (mutação 6): o mestre define em qual demônio.`, 'ok');
  refresh();
};
// aplica uma subida já escolhida (z: 3 aleatórios + 1 escolhido + mutações) com o HP/MP dado
function dlvApply(d, z, hp, mp) {
  const rt = dlvRetroOf(d, z); // antes de mexer nos atributos
  [...z.random, z.pick].forEach(k => { d.attrs[k] = Math.min(ATTR_MAX, num(d.attrs[k]) + 1); });
  d.level = Math.min(LEVEL_CAP, num(d.level, 1) + 1); const hpUp = hp + rt.hp, mpUp = mp + rt.mp;
  d.hp.max += hpUp; d.hp.cur += hpUp; d.mp.max += mpUp; d.mp.cur += mpUp;
  const evolving = num(d.evolveAt) === d.level; // mutação 6 de 2 níveis atrás
  const mutTxt = z.muts.map(m => `${m.r} (${mutApply(d, m)})`);
  d.history.push({ t: Date.now(), level: d.level, attrs: [...z.random, z.pick], hp, mp, hpRetro: rt.hp || undefined, mpRetro: rt.mp || undefined, mut: z.muts.map(m => m.r), mutData: z.muts.map(m => ({ r: m.r, hp: m.hp, mp: m.mp, attrs: m.r === 2 ? m.attrs : undefined, aff: m.aff, skill: m.skillBase, from: m.fromName, to: m.toName })) });
  const learned = d.skills.filter(s => num(s.learn) === d.level).map(s => s.name);
  return { mutTxt, learned, evolving, gain: { roll: { hp, mp }, rt } };
}
// atributos da rolagem de HP/MP: os 3 aleatórios e o escolhido (os que já houver)
function dlvRollAttrs(d, z) {
  const a = { ...d.attrs }; [...(z.random || []), z.pick].filter(Boolean).forEach(k => { a[k] = Math.min(ATTR_MAX, num(a[k]) + 1); });
  return a;
}
// HP/MP retroativo do demônio (mesma regra do personagem; rules/progress.js)
const dlvRetroOf = (d, z) => {
  const now = dlvRollAttrs(d, z); return lvRetro(d.attrs, z.rollAttrs || now, mutAttrsAfter(now, z.muts), num(d.level, 1) + 1);
};
// registro completo da subida do demônio (levelup.js: lvLogHTML)
function dlvLogRows(b, d, z, r) {
  const c0 = demonCoef(b), c1 = demonCoef(d), g = r.gain;
  const last = d.level === num(d.lvMax) ? `aprendeu a última habilidade (continua subindo até o Nv ${LEVEL_CAP})` : '';
  const evo = r.evolving ? 'EVOLUÇÃO! O mestre define em qual demônio ele evolui' : '';
  return [
    ['Atributos', `${lvAttrsTxt(b.attrs, d.attrs)} (aleatórios ${z.random.join(', ')}; escolhido ${z.pick})`],
    ['HP', lvPoolTxt('HP', b.hp.max, d.hp.max, [['dado', g.roll.hp], ['retroativo', g.rt.hp]])],
    ['MP', lvPoolTxt('MP', b.mp.max, d.mp.max, [['dado', g.roll.mp], ['retroativo', g.rt.mp]])],
    ['Coeficientes', lvPairsTxt([['DEF', c0.def, c1.def], ['ESQ', c0.esq, c1.esq], ['PP', c0.pp, c1.pp]])],
    ['Afinidade', lvAffTxt(b.aff, d.aff)], ['Mutação', r.mutTxt.join(' / ')],
    ['Aprende', r.learned.join(', ')], ['Habilidades novas ou melhoradas', lvSkillsTxt(b.skills, d.skills)], ['Também', [last, evo].filter(Boolean).join('; ')]
  ];
}
// sobe o demônio até o nível pedido sem janelas: 3d8 aleatórios, o maior atributo como escolha, HP/MP pela raça,
// mutações com as escolhas do AUTOMÁTICO (sem a 6, que é evolução e fica para o mestre). Devolve quantos níveis subiu.
function demonAutoLevel(d, target) {
  const to = clamp(num(target), 1, LEVEL_CAP); let n = 0; const ri = raceInfo(d.sub);
  diceQuiet(() => { while (num(d.level, 1) < to) {
    const z = { random: rollDice(3, 8).map(i => ATTR_KEYS[i - 1]), muts: [] }; if (mutNeedsD4(z.random)) z.d4 = die(4);
    z.pick = smartAttrs(d, 1)[0] || 'VIT'; // base, skills, ataque e uso (levelai.js)
    for (let i = 0; i < dlvMutN(z); i++) { const m = mutRoll(d, { noSix: true }); mutAutoChoose(d, m); z.muts.push(m); }
    z.rollAttrs = dlvRollAttrs(d, z); const sub = { ...d, attrs: z.rollAttrs }; // o VIT/MAG deste nível entra na rolagem
    dlvApply(d, z, growAuto(sub, ri?.hp || '1d10 + VIT', 'Crescimento'), growAuto(sub, ri?.mp || '1d10 + MAG', 'Crescimento'));
    d.history[d.history.length - 1].auto = true; n++;
  } });
  return n;
}

// ═══ Validar demônio: parte do registro do compêndio, refaz as subidas guardadas no histórico e compara ═══
const skBase = s => fold(String(s.baseName || s.name || s).replace(/\s*\+\d+$/, ''));
function demonExpected(d) {
  const reg = compFind(d.fromComp); if (!reg) return null;
  const e = normalizeDemon(deep(reg)); let blind = false;
  const hist = (d.history || []).slice((reg.history || []).length);
  e.skillSet = new Set(e.skills.map(skBase));
  // herança de afinidade da fusão; contrato num nível acima do inicial (achado mais forte por aí)
  (d.fusion?.affInh || []).forEach(x => { if (e.aff[x.el]) e.aff[x.el].v = Math.min(AFF_MAX, num(e.aff[x.el].v) + 1); });
  if (num(d.lvAtContract) > num(e.level) && !hist.some(h => h.auto)) e.level = num(d.lvAtContract);
  hist.forEach(h => {
    // h.fusion: mutação do acidente de fusão (não é subida de nível)
    if (!h.fusion) { (h.attrs || []).forEach(k => { e.attrs[k] = Math.min(ATTR_MAX, num(e.attrs[k]) + 1); }); e.level = Math.min(LEVEL_CAP, num(e.level) + 1); }
    e.hp.max += num(h.hp) + num(h.hpRetro); e.mp.max += num(h.mp) + num(h.mpRetro);
    if ((h.mut || []).length && !h.mutData) blind = true; // subida antiga: sem os detalhes da mutação
    (h.mutData || []).forEach(m => {
      if (m.r === 1) { e.hp.max += num(m.hp); e.mp.max += num(m.mp); ['defBase', 'esqBase', 'ppBase'].forEach(k => { e[k] = num(e[k], { defBase: 22, esqBase: 25, ppBase: 24 }[k]) + 1; }); }
      if (m.r === 2) (m.attrs || []).forEach(k => { e.attrs[k] = Math.min(ATTR_MAX, num(e.attrs[k]) + 1); });
      if (m.r === 3 && m.aff && e.aff[m.aff]) e.aff[m.aff].v = Math.min(AFF_MAX, num(e.aff[m.aff].v) + 1);
      if (m.r === 4 && m.aff && e.aff[m.aff]) { const p = mutPreview4(e, m.aff); e.aff[m.aff].rel = p.rel; e.aff[m.aff].v = p.v; }
      if (m.r === 5 && m.from && m.to) { e.skillSet.delete(fold(m.from)); e.skillSet.add(skBase(m.to)); }
    });
  });
  e.hist = hist.filter(h => !h.fusion).length; e.blind = blind; return { reg, e };
}
function validateDemon(d) {
  const out = []; const add = (s, t) => out.push({ s, t });
  if (!d.fromComp) { add('info', 'Ficha sem registro no compêndio (criada em branco): não há com o que comparar.'); return out; }
  const x = demonExpected(d); if (!x) { add('warn', 'O registro deste demônio não está mais no compêndio: não dá para comparar.'); return out; }
  const { reg, e } = x;
  if (e.blind) add('warn', 'Há subidas antigas com mutação sem detalhes guardados: atributos, HP/MP e afinidades podem divergir sem ser erro.');
  const sev = e.blind ? 'warn' : 'bad';
  if (d.name !== reg.name) add('info', `Nome trocado: registro "${reg.name}".`);
  if (d.race !== reg.race || d.sub !== reg.sub) add('warn', `Raça diferente do registro (${reg.race} · ${reg.sub}). Só o mestre muda (evolução, fusão).`);
  if (num(d.level) !== e.level) add('warn', `Nível ${d.level}, mas o registro (Nv ${reg.level}) + ${e.hist} subida(s) dá Nv ${e.level}: o nível foi mudado à mão.`);
  const dA = ATTR_KEYS.filter(k => num(d.attrs[k]) !== num(e.attrs[k]));
  if (dA.length) add(sev, `Atributos diferentes do esperado: ${dA.map(k => `${k} ${num(d.attrs[k])} (esperado ${num(e.attrs[k])})`).join(', ')}.`); else add('ok', 'Atributos batem com o registro + subidas.');
  [['hp', 'HP'], ['mp', 'MP']].forEach(([k, n]) => { if (num(d[k].max) !== num(e[k].max)) add(sev, `${n} máximo ${num(d[k].max)}, esperado ${num(e[k].max)}.`); });
  [['defBase', 'DEF'], ['esqBase', 'ESQ'], ['ppBase', 'PP']].forEach(([k, n]) => { const a = d[k] ?? null, b = e[k] ?? null; if (a === null || b === null ? a !== b : num(a) !== num(b)) add(sev, `${n} base ${d[k] ?? '?'}, esperado ${e[k] ?? '?'}.`); });
  const dF = AFFS.filter(a => num(d.aff[a]?.v) !== num(e.aff[a]?.v) || (d.aff[a]?.rel || '') !== (e.aff[a]?.rel || ''));
  if (dF.length) add(sev, `Afinidades diferentes: ${dF.map(a => `${affName(a)} ${relBadgeTxt(d.aff[a])} (esperado ${relBadgeTxt(e.aff[a])})`).join(', ')}.`); else add('ok', 'Afinidades batem.');
  const tn = l => (l || []).map(t => fold(t.n)).sort().join('|');
  if (tn(d.traits) !== tn(reg.traits)) add('bad', `Características inatas diferentes do registro (${(reg.traits || []).map(t => t.n).join(', ') || 'nenhuma'}). Elas são fixas do demônio.`); else add('ok', 'Características inatas iguais ao registro.');
  const have = new Set(d.skills.map(skBase));
  const miss = [...e.skillSet].filter(n => !have.has(n)); const inh = d.skills.filter(s => s.inherited && !e.skillSet.has(skBase(s)));
  const extra = d.skills.filter(s => !s.inherited && !e.skillSet.has(skBase(s)));
  if (inh.length) { const slots = num(d.fusion?.slots, 4); add(inh.length > slots ? 'bad' : 'ok', `Herdou na fusão: ${inh.map(s => s.name).join(', ')} (${inh.length}/${slots} vagas).`); }
  if (miss.length) add('bad', `Faltam habilidades do registro: ${miss.join(', ')}.`);
  if (extra.length) add('warn', `Habilidades fora do registro: ${extra.map(s => s.name).join(', ')} (o mestre precisa ter liberado).`);
  if (!miss.length && !extra.length) add('ok', 'Habilidades batem (melhorias +N contam como a mesma).');
  if (num(d.magnCost) !== num(reg.magnCost) || num(d.maccaCost) !== num(reg.maccaCost)) add('warn', `Custo de invocação diferente do registro (${num(reg.magnCost)} MAGn / ${num(reg.maccaCost)} Macca).`);
  return out;
}
const relBadgeTxt = a => `${a?.rel || 'normal'} ${sign(num(a?.v))}`;
ACT['dm-validate'] = el => {
  const d = findDemon(el.dataset.arg); if (!d) return; const r = validateDemon(d);
  const ico = { ok: '<b class="gr">✔</b>', warn: '<b class="or">!</b>', bad: '<b class="rd">✖</b>', info: '<b class="cy">i</b>' };
  openModal(`<h2>VALIDAR · ${esc(d.name)}</h2><p class="small dim">Compara com o registro do compêndio somando as subidas de nível guardadas no histórico.</p>
    ${r.map(x => `<p class="small">${ico[x.s]} ${esc(x.t)}</p>`).join('')}<hr class="sep"><button class="btn" data-act="modal-close">OK</button>`);
};

// ── Compêndio: busca, filtro por raça, ordenação e lista com rolagem própria (não cresce sem fim) ──
const COMP_SORTS = [['sub', 'Raça e nível'], ['lv', 'Nível ↑'], ['lvd', 'Nível ↓'], ['name', 'Nome A–Z'], ['price', 'Preço na Catedral']];
function compFiltered() {
  const q = fold(UI.compQ || ''); const race = UI.compRace || ''; const so = UI.compSort || 'sub'; const arc = UI.compArc || '';
  const list = compXFilter(compVisible()).filter(d => (!q || fold(`${d.name} ${d.race} ${d.sub} ${d.arcana}`).includes(q)) && (!race || d.race === race || d.sub === race)
    && (!arc || arcanaCanon(d.arcana) === arc));
  const by = {
    sub: (a, b) => a.sub.localeCompare(b.sub) || a.level - b.level || a.name.localeCompare(b.name),
    lv: (a, b) => a.level - b.level || a.name.localeCompare(b.name),
    lvd: (a, b) => b.level - a.level || a.name.localeCompare(b.name),
    name: (a, b) => a.name.localeCompare(b.name),
    price: (a, b) => (a.fusePrice ?? Infinity) - (b.fusePrice ?? Infinity) || a.name.localeCompare(b.name)
  }[so] || ((a, b) => 0);
  return list.sort(by);
}
function compItemsHTML(list, sel) {
  if (!list.length) return '<p class="mut small" style="padding:6px">Nenhum demônio com esse filtro.</p>';
  const item = d => `<li class="sel-item ${sel && sel.id === d.id ? 'on' : ''}" data-act="comp-sel" data-arg="${esc(d.id)}" role="button" tabindex="0">${demonImg(d) ? `<img class="thumb" src="${demonImg(d)}" alt="" loading="lazy">` : '<span class="thumb none">?</span>'}<span class="cname">${d.hidden ? '<span title="Escondido dos jogadores">🚫</span> ' : ''}${esc(d.name)}${(UI.compSort || 'sub') === 'sub' ? '' : ` <span class="tiny dim">${esc(d.sub)}</span>`}${compXTag(d)}</span><span class="grow"></span>${(UI.compSort === 'price' && d.fusePrice != null) ? `<span class="tiny lg">ћ${fmt(d.fusePrice)}</span> ` : ''}<span class="tiny ye">Nv ${d.level}</span></li>`;
  if ((UI.compSort || 'sub') !== 'sub') return `<ul class="menu-list">${list.map(item).join('')}</ul>`;
  const bySub = {}; list.forEach(d => { (bySub[d.sub] ||= []).push(d); });
  return Object.entries(bySub).map(([sub, ds]) => `<div class="csub">${esc(sub)} <span class="tiny dim">${ds.length}</span></div><ul class="menu-list">${ds.map(item).join('')}</ul>`).join('');
}
function compendiumView() {
  const M = isMaster(); const list = compFiltered();
  const sel = compVisible().find(d => d.id === UI.compSel) || list[0];
  // filtro pela raça que aparece na lista (sub-raça: Beast, Bit, Fairy…)
  const races = [...new Set(compVisible().map(d => d.sub).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return `<div class="grid side md ${UI.compOpen && sel ? 'md-open' : ''}"><div class="win rivet comp-list md-list"><h2>COMPÊNDIO DE DEMÔNIOS <span class="tiny dim">${list.length}/${compVisible().length}</span></h2>
      <p class="tiny dim">${M ? '<span class="ye">Modo mestre: você pode editar, criar e apagar registros.</span>' : 'Consulta para todos. Só o mestre edita (🔒 no topo).'}</p>
      ${compXBarHTML()}
      <input type="search" placeholder="Buscar nome, raça, arcana" value="${esc(UI.compQ || '')}" data-act-input="comp-q" aria-label="Buscar no compêndio" class="full" autocomplete="off">
      <div class="row comp-filters"><label class="f"><span>RAÇA</span><select data-act-change="comp-race" aria-label="Filtrar por raça"><option value="">Todas</option>${races.map(r => opt(r, UI.compRace || '')).join('')}</select></label>
        <label class="f"><span>ARCANA</span><select data-act-change="comp-arc" aria-label="Filtrar por Arcana">
          <option value="">Todas</option>${ARCANAS.map(a => opt(a[0], UI.compArc || '', `${a[1]} · ${a[0]}`)).join('')}</select></label>
        <label class="f"><span>ORDEM</span><select data-act-change="comp-sort" aria-label="Ordenar">${COMP_SORTS.map(([k, n]) => opt(k, UI.compSort || 'sub', n)).join('')}</select></label></div>
      ${M ? `<div class="row" style="margin-top:6px"><button class="btn grn" data-act="comp-new" title="Ficha em branco">+ NOVO</button><button class="btn" data-act="comp-template" title="Ficha de exemplo com o roteiro do que preencher">+ DO MODELO</button></div>` : ''}
      <div class="comp-scroll" id="comp-items">${compItemsHTML(list, sel)}</div>
      ${M ? `<hr class="sep"><button class="btn ghost" data-act="comp-reseed">RESTAURAR DEMÔNIOS DO DOCUMENTO</button>` : ''}</div>
    <div class="md-sheet"><button class="btn ghost md-back" data-act="md-back" data-arg="comp">← LISTA DO COMPÊNDIO</button>${sel ? demonSheet(sel, 'comp:' + sel.id, { owned: false, edit: M }) : '<div class="win"><p class="mut">Selecione um registro.</p></div>'}</div></div>`;
}
// busca enquanto digita: troca só a lista (o campo não perde o foco)
ACT['comp-q'] = el => {
  UI.compQ = el.value; const box = document.getElementById('comp-items'); if (!box) return;
  const list = compFiltered(); box.innerHTML = compItemsHTML(list, compVisible().find(d => d.id === UI.compSel) || list[0]);
  const h = box.closest('.comp-list')?.querySelector('h2 .tiny'); if (h) h.textContent = `${list.length}/${compVisible().length}`;
};
ACT['comp-race'] = el => { UI.compRace = el.value; refresh(); };
ACT['comp-arc'] = el => { UI.compArc = el.value; refresh(); };
ACT['comp-sort'] = el => { UI.compSort = el.value; refresh(); };
ACT['comp-sel'] = el => { UI.compSel = el.dataset.arg; UI.compOpen = true; refresh(); mdTop(); };
// celular: lista e ficha não cabem juntas; a ficha abre por cima da lista e "← LISTA" volta
ACT['md-back'] = el => { if (el.dataset.arg === 'comp') UI.compOpen = false; else UI.dmOpen = false; refresh(); mdTop(); };
function mdTop() { if (matchMedia('(max-width: 900px)').matches) document.getElementById('screen')?.scrollIntoView({ block: 'start' }); }
ACT['comp-new'] = () => { if (!isMaster()) return; const d = newDemon(); (compXCur()?.demons || S.compendium).push(d); UI.compSel = d.id; UI.compOpen = true; saveState(); refresh(); };
// modelo de demônio: ficha preenchida de exemplo + roteiro do que preencher, na ordem
const DEMON_GUIDE = `MODELO DE DEMÔNIO — preencha nesta ordem e apague este texto no fim:
1. Nome, raça e sub-raça, arcana e alinhamento (Law/Chaos e Light/Dark).
2. NV INICIAL = nível em que ele aparece. ÚLTIMA SKILL = nível em que aprende a última habilidade (ele continua subindo até o nível ${LEVEL_CAP}).
3. Atributos: os 8 (FOR, VIT, TEC, AGI, INT, MAG, CAR, SOR). Referência: os jogadores começam com 5d6 (os 3 do meio) + 25 pontos e ganham 4 por nível.
4. HP e MP: use o crescimento da raça (MESTRE → RAÇAS) a partir do nível inicial.
5. Coeficientes: Defesa base 22, Esquiva base 25 e Percepção base 24 são o padrão; o app soma os modificadores.
6. Afinidades: valor de −10 a +10 em cada elemento e a relação (Fraq, Res, Nul, Ref, Abs). O valor também muda o custo das skills.
7. Skills: adicione do banco (+ DO BANCO) e marque em cada uma "aprende no Nv". Confira o tier com o nível (tabela Física/Mágica).
8. Custos de contrato: MAGn e Macca. Ao entrar no estoque de um jogador ele começa com 3× a MAGn e 2× a Macca do custo.
9. Gostos e desgostos para a negociação, características da raça, retrato e token.`;
function demonTemplate() {
  const pick = n => { const s = findSkill(n); return s ? { ...deep(s), slot: slotOfSkill(s) } : null; };
  const skills = [['Agi', 1], ['Dia', 3], ['Rakunda', 5]].map(([n, lv]) => { const s = pick(n); if (s) s.learn = lv; return s; }).filter(Boolean);
  const d = newDemon({ name: 'Novo Demônio (modelo)', race: 'Fiend', sub: 'Fairy', arcana: 'Estrela', level: 1, lvInit: 1, lvMax: 5, attrs: { FOR: 8, VIT: 10, TEC: 9, AGI: 12, INT: 11, MAG: 13, CAR: 10, SOR: 9 },
    hp: { cur: 30, max: 30 }, mp: { cur: 25, max: 25 }, magnCost: 40, maccaCost: 40, likes: 'Gosta de: elogios, doces. Detesta: ameaças.', notes: DEMON_GUIDE, skills });
  d.aff.Fogo = { v: 2, rel: 'Res' }; d.aff.Gelo = { v: -1, rel: 'Fraq' }; d.aff.Cura = { v: 1, rel: '' };
  return d;
}
ACT['comp-template'] = () => { if (!isMaster()) return; const d = demonTemplate(); (compXCur()?.demons || S.compendium).push(d); UI.compSel = d.id; saveState(); toast('Modelo criado: siga o roteiro em NOTAS, no fim da ficha.', 'ok'); refresh(); };
ACT['comp-reseed'] = () => {
  if (!isMaster()) return;
  askConfirm('Recolocar no compêndio os demônios do documento que estiverem faltando? Os que já existem não mudam.', 'RESTAURAR', () => {
    let n = 0; MT_SEED.demons.forEach(raw => { if (!S.compendium.some(d => d.seedName === raw.name)) { S.compendium.push(seedDemon(raw)); n++; } });
    saveState(); toast(n ? `${n} demônio(s) restaurado(s).` : 'Nada faltando.', 'ok'); refresh();
  }, false);
};
