// ═══ MESTRE: calculadora de EXP, gerador de demônios e utilidades ═══

// tier máximo que um demônio do nível L aprende (mesma tabela "Física/Mágica" do livro)
const TIER_BY_LEVEL = [[1, 1], [3, 2], [8, 3], [14, 4], [21, 5]];
function maxTierFor(L) { let t = 1; TIER_BY_LEVEL.forEach(([lv, tr]) => { if (L >= lv) t = tr; }); return t; }

const GM_TABS = [['tools', 'Ferramentas'], ['npc', 'NPCs'], ['items', 'Itens'], ['effects', 'Efeitos de status'], ['tdc', 'TdC'], ['limits', 'Limites por nível'], ['icons', 'Ícones dos elementos'], ['races', 'Raças'], ['fuse', 'Fusão'], ['radio', 'Rádio'], ['bg', 'Fundos de luta'], ['pass', 'Senha e dados']];
SCREENS.gm = {
  render() {
    if (!isMaster()) return masterGate('A área do mestre (gerador, EXP, edição do banco de dados)');
    const tab = UI.sub.gm || 'tools';
    const tabs = `<div class="tabs">${GM_TABS.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-act="gm-tab" data-arg="${k}">${n}</button>`).join('')}<span class="grow"></span><button class="tab" data-act="master-logout">SAIR DO MODO MESTRE</button></div>`;
    return tabs + ({ tools: gmTools, npc: gmNpcs, items: gmItems, effects: gmEffects, tdc: gmTdc, limits: gmLimits, icons: gmIcons, races: gmRaces, fuse: gmFuse, radio: gmRadio, bg: gmBattleBg, pass: gmPass }[tab] || gmTools)();
  }
};
ACT['gm-tab'] = el => { UI.sub.gm = el.dataset.arg; refresh(); };
function gmTools() {
  {
    const g = UI.gm || (UI.gm = { foes: [{ name: 'Demônio', init: 1, max: 2, n: 1 }], diff: 0, players: 3 });
    const sum = expTotal(g);
    return `<div class="win rivet"><h2>DESCANSO DO GRUPO</h2><p class="tiny dim">Todos os personagens, NPCs e os demônios deles recuperam HP e MP (livro: Combate → Descanso).</p>
      ${restBtnsHTML('party')}</div>
      <div class="grid g2"><div class="win rivet"><h2>CALCULADORA DE EXP</h2>
        <p class="tiny dim">EXP base pelo nível inicial do demônio × bônus do nível máximo (diferença 2: +25%, 3+: +50%) × dificuldade do combate.</p>
        <table class="t"><thead><tr><th>DEMÔNIO</th><th>NV INI.</th><th>NV MÁX.</th><th>QTD</th><th>EXP</th><th></th></tr></thead><tbody>
          ${g.foes.map((f, i) => `<tr><td><input type="text" value="${esc(f.name)}" data-act-change="gm-foe" data-arg="${i}|name"></td><td><input type="number" class="w40" min="1" max="20" value="${f.init}" data-act-change="gm-foe" data-arg="${i}|init"></td>
            <td><input type="number" class="w40" min="1" value="${f.max}" data-act-change="gm-foe" data-arg="${i}|max"></td><td><input type="number" class="w40" min="1" value="${f.n}" data-act-change="gm-foe" data-arg="${i}|n"></td>
            <td class="num ye">${fmt(foeExp(f) * f.n)}</td><td><button class="btn ghost ico" data-act="gm-foe-del" data-arg="${i}" aria-label="Remover">×</button></td></tr>`).join('')}</tbody></table>
        <div class="row" style="margin-top:6px"><button class="btn ghost" data-act="gm-foe-add">+ LINHA</button>
          <label class="f"><span>DIFICULDADE</span><select data-act-change="gm-diff">${EXP_DIFFICULTY.map((d, i) => opt(i, g.diff, `${d.n} (+${Math.round((d.m - 1) * 100)}%)`)).join('')}</select></label>
          <label class="f"><span>JOGADORES</span><input type="number" min="1" value="${g.players}" data-act-change="gm-players"></label></div>
        <p>Total: <b class="ye">${fmt(sum)}</b> EXP · por jogador: <b class="ye">${fmt(Math.floor(sum / Math.max(1, g.players)))}</b></p>
        <p class="tiny dim">Summoner com demônios invocados: metade para o summoner e metade para os demônios (cada um recebe o mesmo valor). Demônio de nível menor que o summoner: 150%; maior: 50%. Demi-Fiend: 175% / 125% / 75%. Star Summoner: 50% fora, 100% invocado, 150% antes do nível máximo.</p>
        ${activeChar() ? `<button class="btn grn" data-act="gm-give">DAR ${fmt(Math.floor(sum / Math.max(1, g.players)))} EXP A ${esc(activeChar().name)}</button>` : ''}</div>
      <div class="win rivet"><h2>GERADOR DE DEMÔNIO</h2>
        <div class="grid g2" style="gap:8px">
          <label class="f"><span>NOME</span><input type="text" id="gen-name" value="${esc(UI.genName || '')}" placeholder="Nome (ou deixe vazio)"></label>
          <label class="f"><span>NÍVEL</span><input type="number" id="gen-lv" min="1" max="30" value="${UI.genLv || 3}"></label>
          <label class="f"><span>RAÇA</span><select id="gen-race">${DEMON_RACES.map(r => `<optgroup label="${r.g}">${r.subs.map(s => opt(r.g + '|' + s, UI.genRace || 'Fiend|Fairy', s)).join('')}</optgroup>`).join('')}</select></label>
          <label class="f"><span>SKILLS</span><input type="number" id="gen-sk" min="0" max="8" value="${UI.genSk ?? 3}"></label></div>
        <p class="tiny dim">Atributos como os jogadores (8 × 5d6 do meio + 25 pontos) e 4 pontos por nível. Afinidades pelo procedimento da criação. Skills aleatórias até o tier ${maxTierFor(UI.genLv || 3)} para o nível. HP/MP e custos de MAGn/Macca não têm fórmula no livro: ajuste depois.</p>
        <div class="row"><button class="btn big ylw" data-act="gen-go">GERAR</button></div>
        ${UI.genOut ? `<hr class="sep">${demonPreview(UI.genOut)}<div class="row"><button class="btn grn" data-act="gen-save" data-arg="comp">→ COMPÊNDIO</button>${activeChar() ? `<button class="btn" data-act="gen-save" data-arg="char">→ DEMÔNIOS DE ${esc(activeChar().name)}</button>` : ''}<button class="btn red" data-act="gen-save" data-arg="combat">→ COMBATE (INIMIGO)</button></div>` : ''}</div></div>
    <div class="grid g2"><div class="win rivet"><h2>TESTE DE ENCONTRO (SOR)</h2>
        <p class="small dim">A Sorte decide os encontros aleatórios. Encontro Predestinado dá vantagem (rolagem extra).</p>
        <div class="row"><label class="f"><span>MOD. SOR</span><input type="number" id="enc-mod" value="${activeChar() ? derived(activeChar()).mod.SOR : 0}"></label>
          <label class="f"><span>DIFICULDADE</span><input type="number" id="enc-diff" value="25"></label><label class="f"><span>EXTRA</span><input type="number" id="enc-x" value="0" min="0" max="3"></label>
          <button class="btn" data-act="enc-roll">ROLAR</button></div>
        <h2 style="margin-top:10px">SORTEIOS RÁPIDOS</h2><div class="row"><button class="btn ghost" data-act="gm-r" data-arg="attr">ATRIBUTO (1d8)</button><button class="btn ghost" data-act="gm-r" data-arg="aff">AFINIDADE (1d18)</button><button class="btn ghost" data-act="gm-r" data-arg="mut">MUTAÇÃO (1d6)</button><button class="btn ghost" data-act="gm-r" data-arg="ali">ALINHAMENTO</button></div></div>
      <div class="win rivet"><h2>NOTAS DO MESTRE</h2><div data-scope="state"><textarea data-bind="settings.gmNotes" data-norender rows="9" placeholder="Ganchos, segredos, ninhos, preços...">${esc(S.settings.gmNotes || '')}</textarea></div></div></div>`;
  }
}

// ── itens (banco editável) ──
function gmItems() {
  const items = dbItems(); const q = fold(UI.itemQ || '');
  const rows = items.map((it, i) => ({ it, i })).filter(({ it }) => !q || fold(`${it.n} ${it.t} ${it.d || ''}`).includes(q));
  return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">ITENS E EQUIPAMENTOS</h2><div class="row"><input type="search" placeholder="Buscar" value="${esc(UI.itemQ || '')}" data-act-change="item-q"><button class="btn grn" data-act="item-new">+ NOVO ITEM</button>${S.db.items ? `<button class="btn ghost" data-act="item-reset">VOLTAR AOS ITENS DO LIVRO</button>` : ''}</div></div>
    <p class="tiny dim">Aparecem na aba EQUIP./COMP das fichas. Espaço = memória do COMP (1 a 7). O TIPO decide o que pode ficar equipado: "Armas …" e "Escudos" (até 2), "Armaduras" (1), "Acessórios" (até 2). RD = Redução de Dano da armadura. ACERTO "auto" = TEC (FOR para armas de punho).</p>
    <datalist id="item-types">${[...new Set(dbItems().map(i => i.t).filter(Boolean))].map(t => `<option value="${esc(t)}">`).join('')}</datalist>
    <div class="tscroll"><table class="t itemt"><thead><tr><th>NOME</th><th>TIPO</th><th>DANO</th><th>ACERTO</th><th>DEF</th><th>ESQ</th><th>DESLOC.</th><th>RD</th><th>DURAB.</th><th>ESPAÇO</th><th>DESCRIÇÃO</th><th></th></tr></thead><tbody>
    ${rows.map(({ it, i }) => `<tr data-scope="itemdb:${i}"><td><input type="text" data-bind="n" value="${esc(it.n)}" data-norender></td><td><input type="text" class="w100" data-bind="t" value="${esc(it.t || '')}" data-norender list="item-types"></td>
      <td><input type="text" class="w160" data-bind="dmg" value="${esc(it.dmg || '')}" data-norender></td>
      <td><select data-bind="hit" data-norender>${['', ...ATTR_KEYS].map(k => opt(k, it.hit || '', k || 'auto')).join('')}</select></td>
      <td><input type="number" class="w40" data-bind="def" data-nullable value="${it.def ?? ''}" data-norender></td>
      <td><input type="number" class="w40" data-bind="esq" data-nullable value="${it.esq ?? ''}" data-norender></td><td><input type="number" class="w40" data-bind="move" data-nullable value="${it.move ?? ''}" data-norender></td>
      <td><input type="text" class="w40" data-bind="armor" value="${esc(it.armor || '')}" placeholder="1d4" data-norender></td>
      <td><input type="number" class="w40" data-bind="dur" data-nullable value="${it.dur ?? ''}" data-norender></td><td><input type="number" class="w40" min="1" max="7" data-bind="size" value="${it.size ?? 1}" data-norender></td>
      <td><input type="text" class="grow1" data-bind="d" value="${esc(it.d || '')}" data-norender></td><td><button class="btn ghost ico" data-act="item-del" data-arg="${i}" aria-label="Apagar">×</button></td></tr>`).join('')}</tbody></table></div></div>`;
}
ACT['item-q'] = el => { UI.itemQ = el.value; refresh(); };
ACT['item-new'] = () => { dbItemsEditable().unshift({ n: 'Novo item', t: 'Outros', d: '', size: 1 }); UI.itemQ = ''; saveState(); refresh(); };
ACT['item-del'] = el => { const i = +el.dataset.arg; const it = dbItemsEditable()[i]; askConfirm(`Apagar "${it.n}" da lista de itens?`, 'APAGAR', () => { dbItemsEditable().splice(i, 1); saveState(); refresh(); }); };
ACT['item-reset'] = () => askConfirm('Descartar as edições e voltar aos itens do livro?', 'VOLTAR', () => { delete S.db.items; saveState(); refresh(); });

// ── efeitos de status (tabela editável) ──
function gmEffects() {
  const list = dbEffects();
  return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">EFEITOS DE STATUS</h2><div class="row"><button class="btn grn" data-act="fxdb-new">+ NOVO EFEITO</button>${S.db.effects ? '<button class="btn ghost" data-act="fxdb-reset">VOLTAR À TABELA DO LIVRO</button>' : ''}</div></div>
    <p class="tiny dim">Acerto, resistência e "sair" usam siglas de atributo: "SOR + MAG", "VIT ou MAG". Limite de rodadas vazio = ${EFFECT_MAX_ROUNDS}; 0 = sem limite. "Sem teste" = só sai com skill ou item. Vale para a ficha, o combate e a tela DADOS.</p>
    <div class="tscroll"><table class="t itemt"><thead><tr><th>NOME</th><th>GRUPO</th><th>ACERTO</th><th>RESIST.</th><th>SAIR</th><th>RODADAS</th><th>SEM TESTE</th><th>DESCRIÇÃO</th><th>OBSERVAÇÃO</th><th></th></tr></thead><tbody>
    ${list.map((e, i) => `<tr data-scope="effectdb:${i}"><td><input type="text" class="w100" data-bind="n" value="${esc(e.n)}"></td>
      <td><select data-bind="g">${['Nervos', 'Mente', 'Maldição'].map(g => opt(g, e.g)).join('')}</select></td>
      <td><input type="text" class="w100" data-bind="hit" value="${esc(e.hit || '')}" data-norender></td><td><input type="text" class="w100" data-bind="res" value="${esc(e.res || '')}" data-norender></td>
      <td><input type="text" class="w100" data-bind="exit" value="${esc(e.exit || '')}" data-norender></td>
      <td><input type="number" class="w40" min="0" max="20" data-bind="lim" data-nullable value="${e.lim ?? ''}" placeholder="${EFFECT_MAX_ROUNDS}"></td>
      <td><input type="checkbox" data-bind="noRoll" ${e.noRoll ? 'checked' : ''}></td>
      <td><textarea rows="2" data-bind="d" data-norender>${esc(e.d || '')}</textarea></td><td><textarea rows="2" data-bind="note" data-norender>${esc(e.note || '')}</textarea></td>
      <td><button class="btn ghost ico" data-act="fxdb-del" data-arg="${i}" aria-label="Apagar">×</button></td></tr>`).join('')}</tbody></table></div></div>`;
}
ACT['fxdb-new'] = () => { if (!isMaster()) return; dbEffectsEditable().push({ n: 'Novo efeito', g: 'Nervos', hit: 'SOR', res: 'VIT', exit: 'SOR + MAG', d: '' }); saveState(); refresh(); };
ACT['fxdb-del'] = el => { if (!isMaster()) return; const i = +el.dataset.arg; const e = dbEffectsEditable()[i]; askConfirm(`Apagar o efeito "${e.n}" da tabela? Personagens que já estão com ele continuam com a etiqueta.`, 'APAGAR', () => { dbEffectsEditable().splice(i, 1); saveState(); refresh(); }); };
ACT['fxdb-reset'] = () => { if (!isMaster()) return; askConfirm('Descartar as edições e voltar à tabela de efeitos do livro?', 'VOLTAR', () => { delete S.db.effects; saveState(); refresh(); }); };

// ── Tempo de Canalização (tabela editável) ──
function gmTdc() {
  return `<div class="grid g2"><div class="win rivet"><div class="row sb"><h2 style="margin:0">TEMPO DE CANALIZAÇÃO</h2><div class="row"><button class="btn grn" data-act="tdcdb-new">+ LINHA</button>${S.db.tdc ? '<button class="btn ghost" data-act="tdcdb-reset">VOLTAR AO LIVRO</button>' : ''}</div></div>
    <table class="t"><thead><tr><th>AÇÃO</th><th>TdC</th><th></th></tr></thead><tbody>${dbTdc().map((r, i) => `<tr data-scope="tdcdb:${i}"><td><input type="text" class="full" data-bind="0" value="${esc(r[0])}" data-norender></td><td><input type="text" class="w40" data-bind="1" value="${esc(r[1])}" data-norender></td><td><button class="btn ghost ico" data-act="tdcdb-del" data-arg="${i}" aria-label="Apagar">×</button></td></tr>`).join('')}</tbody></table></div>
    <div class="win rivet"><h2>TdC DE CADA SKILL</h2><p class="small">O TdC de cada habilidade se edita no banco: <b>SKILLS → BANCO DE HABILIDADES → EDITAR</b>. Cada personagem ainda pode somar +TdC dado por Marcos do arquétipo ou vantagens (até +2 por habilidade) na aba SKILLS da ficha.</p>
      <button class="btn" data-act="go" data-arg="skills">ABRIR O BANCO DE HABILIDADES</button></div></div>`;
}
ACT['tdcdb-new'] = () => { if (!isMaster()) return; dbTdcEditable().push(['Nova ação', '0']); saveState(); refresh(); };
ACT['tdcdb-del'] = el => { if (!isMaster()) return; dbTdcEditable().splice(+el.dataset.arg, 1); saveState(); refresh(); };
ACT['tdcdb-reset'] = () => { if (!isMaster()) return; askConfirm('Voltar à tabela de TdC do livro?', 'VOLTAR', () => { delete S.db.tdc; saveState(); refresh(); }); };

// ── Limitação de skills por nível (livro ou edição do mestre) ──
function gmLimits() {
  return `<div class="win rivet"><h2>LIMITAÇÃO DE SKILLS POR NÍVEL</h2>
    <p class="small">Nível em que cada tier pode ser aprendido. Vazio = proibido. Cada arquétipo tem uma categoria principal (chega ao tier 6 no nível 18), secundárias e média (até o tier 5) e uma fraca (começa no nível 3). Ao editar, a tabela vira <span class="tag ye">MESTRE</span>.</p>
    ${MT_BOOK.archetypes.map(a => { const { lim, src } = archLimits(a); return `<h3 style="margin-top:12px">${esc(a.name.toUpperCase())} <span class="tag ${src === 'livro' ? 'gr' : src === 'mestre' ? 'ye' : 'or'}">${src === 'livro' ? 'LIVRO' : src === 'mestre' ? 'MESTRE' : 'PROPOSTA'}</span>${src === 'mestre' ? ` <button class="btn ghost" data-act="limdb-reset" data-arg="${esc(a.name)}">DESFAZER</button>` : ''}</h3>
      <div class="tscroll"><table class="t" data-scope="limitdb:${esc(a.name)}"><thead><tr><th></th>${[1, 2, 3, 4, 5, 6].map(t => `<th>TIER ${t}</th>`).join('')}</tr></thead><tbody>
      ${['Física', 'Mágica', 'Efeito', 'Suporte'].map(k => `<tr><td>${k}</td>${[0, 1, 2, 3, 4, 5].map(j => `<td><input type="number" class="w40" min="1" max="${LEVEL_CAP}" data-bind="${k}.${j}" data-nullable value="${lim?.[k]?.[j] ?? ''}" placeholder="—" aria-label="${esc(a.name)} ${k} tier ${j + 1}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }).join('')}</div>`;
}
ACT['limdb-reset'] = el => { if (!isMaster() || !S.db.limits) return; delete S.db.limits[el.dataset.arg]; saveState(); refresh(); };

// ── ícones dos elementos ──
function gmIcons() {
  return `<div class="win rivet"><h2>ÍCONES DOS ELEMENTOS E CATEGORIAS</h2>
    <p class="small dim">Os ícones padrão vêm do documento do compêndio. Troque por arquivo (é reduzido para 72 px) ou por link.</p>
    <div class="icongrid">${[...AFFS, ...SKILL_CAT_ICONS].map(a => `<div class="iconcell g${AFF_GROUP_OF[a] ?? 3}">${affIcon(a, 'big')}<b>${esc(affName(a))}</b>
      <div class="row"><label class="btn ghost">ARQUIVO<input type="file" accept="image/*" data-act-change="icon-file" data-arg="${esc(a)}" hidden></label><button class="btn ghost" data-act="icon-url" data-arg="${esc(a)}">LINK</button>${S.db.icons?.[a] ? `<button class="btn ghost" data-act="icon-reset" data-arg="${esc(a)}">PADRÃO</button>` : ''}</div></div>`).join('')}</div></div>`;
}
ACT['icon-file'] = el => { const a = el.dataset.arg; const f = el.files[0]; if (!f) return; resizeImage(f, 72, url => { (S.db.icons ||= {})[a] = url; saveState(); refresh(); }); el.value = ''; };
ACT['icon-url'] = el => {
  const a = el.dataset.arg;
  openModal(`<h2>ÍCONE DE ${esc(affName(a).toUpperCase())}</h2><form data-act-submit="icon-url-ok" data-arg="${esc(a)}"><input type="url" id="iurl" class="full" placeholder="https://..."><p class="tiny dim">Imagens de link só aparecem com internet.</p>
    <div class="row"><button class="btn grn" type="submit">USAR</button><button class="btn ghost" type="button" data-act="modal-close">CANCELAR</button></div></form>`);
};
ACT['icon-url-ok'] = el => { const v = document.getElementById('iurl').value.trim(); if (!/^https?:\/\//i.test(v)) { toast('Use um link http(s).', 'bad'); return; } (S.db.icons ||= {})[el.dataset.arg] = v; closeModal(); saveState(); refresh(); };
ACT['icon-reset'] = el => { if (S.db.icons) delete S.db.icons[el.dataset.arg]; saveState(); refresh(); };

// ── raças: crescimento de HP/MP e características possíveis ──
function gmRaces() {
  const subs = DEMON_RACES.flatMap(r => r.subs.map(s => ({ g: r.g, s })));
  return `<div class="win rivet"><h2>RAÇAS DE DEMÔNIOS</h2><p class="small dim">Crescimento por nível (usado no ▲ NÍVEL dos demônios) e características possíveis da raça. Fórmulas como "1d12 + VIT".</p>
    <div class="tscroll"><table class="t"><thead><tr><th>GRUPO</th><th>RAÇA</th><th>HP POR NÍVEL</th><th>MP POR NÍVEL</th><th>CARACTERÍSTICAS (Nome: efeito, uma por linha)</th></tr></thead><tbody>
    ${subs.map(({ g, s }) => { const ri = raceInfo(s) || {}; return `<tr><td class="dim">${esc(g)}</td><td><b class="lg">${esc(s)}</b></td>
      <td><input type="text" class="w100" value="${esc(ri.hp || '')}" placeholder="—" data-act-change="race-set" data-arg="${esc(s)}|hp"></td><td><input type="text" class="w100" value="${esc(ri.mp || '')}" placeholder="—" data-act-change="race-set" data-arg="${esc(s)}|mp"></td>
      <td><textarea rows="2" data-act-change="race-set" data-arg="${esc(s)}|traits">${esc((ri.traits || []).map(t => `${t.n}: ${t.d}`).join('\n'))}</textarea></td></tr>`; }).join('')}</tbody></table></div></div>`;
}
ACT['race-set'] = el => {
  const [s, k] = el.dataset.arg.split('|'); S.db.races ||= {}; const cur = S.db.races[s] || deep(raceInfo(s) || {});
  if (k === 'traits') cur.traits = el.value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(':'); return i > 0 ? { n: l.slice(0, i).trim(), d: l.slice(i + 1).trim() } : { n: l, d: '' }; });
  else cur[k] = el.value.trim();
  S.db.races[s] = cur; saveState(); toast(`Raça ${s} atualizada.`, 'ok');
};

// ── senha ──
function gmPass() {
  return `<div class="win rivet"><h2>TROCAR A SENHA DO MESTRE</h2>
    ${isDefaultPass() ? '<p class="small or">Você ainda usa a senha padrão. Troque antes de mandar o HTML dos jogadores.</p>' : ''}
    <p class="small">Para trocar a senha de acesso do mestre é preciso a <b class="ye">senha de administrador</b>.
      Use uma frase longa (${PASS_MIN}+ caracteres) que você não usa em nenhum outro lugar, como <i>caveira azul come pão às três</i>.</p>
    <form data-act-submit="pass-change" class="grid g3" style="gap:8px;align-items:end">
      <label class="f"><span>SENHA DE ADMINISTRADOR</span><input type="password" id="pw-admin" autocomplete="off"></label>
      <label class="f"><span>NOVA SENHA DO MESTRE <b id="pw-str" class="tiny"></b></span>
        <input type="password" id="pw-new" autocomplete="new-password" data-act-input="pass-str"></label>
      <label class="f"><span>REPETIR A NOVA SENHA</span><input type="password" id="pw-new2" autocomplete="new-password"></label>
      <button class="btn grn" type="submit">TROCAR</button></form>
    <p class="tiny dim">Aviso: é um arquivo HTML sem servidor. A senha impede edições por engano dos jogadores neste navegador, mas não é uma proteção forte contra quem abrir o código do arquivo ou o armazenamento do navegador.</p></div>${packHTML()}${dangerHTML()}`;
}
const PASS_LABEL = [['curta demais', 'rd'], ['aceitável', 'or'], ['boa', 'ye'], ['forte', 'gr']];
ACT['pass-str'] = el => {
  const o = document.getElementById('pw-str'); if (!o) return;
  const [t, c] = el.value ? PASS_LABEL[el.value.length < PASS_MIN ? 0 : passStrength(el.value)] : ['', ''];
  o.textContent = t; o.className = 'tiny ' + c;
};
ACT['pass-change'] = () => {
  const a = document.getElementById('pw-admin').value, n = document.getElementById('pw-new').value, n2 = document.getElementById('pw-new2').value;
  if (passHash(a) !== ADMIN_HASH) { toast('Senha de administrador incorreta.', 'bad'); return; }
  if (n.length < PASS_MIN) { toast(`A nova senha precisa de ao menos ${PASS_MIN} caracteres (uma frase curta serve).`, 'bad'); return; }
  if (n !== n2) { toast('As duas senhas novas não batem.', 'bad'); return; }
  masterSet(n); setMaster(true); saveState(true); logLine(`${L_ok('Senha do mestre')} trocada.`); toast('Senha do mestre trocada.', 'ok'); refresh();
};
function foeExp(f) { const base = EXP_BASE[clamp(num(f.init, 1), 1, EXP_BASE.length - 1)]; return Math.round(base * EXP_MAXDIFF(num(f.max) - num(f.init))); }
function expTotal(g) { return Math.round(g.foes.reduce((s, f) => s + foeExp(f) * num(f.n, 1), 0) * EXP_DIFFICULTY[g.diff].m); }
ACT['gm-foe'] = el => { const [i, k] = el.dataset.arg.split('|'); UI.gm.foes[+i][k] = k === 'name' ? el.value : num(el.value, 1); refresh(); };
ACT['gm-foe-add'] = () => { UI.gm.foes.push({ name: 'Demônio', init: 1, max: 2, n: 1 }); refresh(); };
ACT['gm-foe-del'] = el => { UI.gm.foes.splice(+el.dataset.arg, 1); refresh(); };
ACT['gm-diff'] = el => { UI.gm.diff = +el.value; refresh(); };
ACT['gm-players'] = el => { UI.gm.players = Math.max(1, num(el.value, 1)); refresh(); };
ACT['gm-give'] = () => { const c = activeChar(); const v = Math.floor(expTotal(UI.gm) / Math.max(1, UI.gm.players)); c.exp += v; saveState(); logLine(`${L_nm(c.name)} recebeu ${L_n(v)} EXP.${c.exp >= expToNext(c.level) ? ' ' + L_ok('Pode subir de nível!') : ''}`); refresh(); };
ACT['enc-roll'] = () => { const g = id => num(document.getElementById(id).value); rollTest(activeChar(), { label: 'Teste de Encontro', mod: g('enc-mod'), diff: g('enc-diff'), extra: g('enc-x') }); };
ACT['gm-r'] = el => {
  const k = el.dataset.arg;
  if (k === 'attr') { diceGroup('Atributo aleatório', { note: '' }); const r = die(8); logLine(`Atributo aleatório: ${L_n(r)} → ${ATTRS[r - 1].n}.`); }
  if (k === 'aff') { diceGroup('Afinidade aleatória'); const r = die(18); logLine(`Afinidade aleatória: ${L_n(r)} → ${AFFS[r - 1]}.`); }
  if (k === 'mut') { diceGroup('Mutação'); const r = die(6); logLine(`Mutação ${L_n(r)}: ${esc(MUTATIONS[r - 1])}`); }
  if (k === 'ali') { diceGroup('Alinhamento (Lei/Caos · Luz/Trevas)'); const a = die(3), b = die(3); logLine(`Alinhamento: ${L_c(ALIGN_LC[a - 1])} / ${L_c(ALIGN_LD[b - 1])}.`); }
};

// gerador
function genDemon(name, L, race, sub, nSkills) {
  const d = newDemon({ name: name || sub, race, sub, level: L, lvInit: L, lvMax: L + rnd(3) });
  const vals = Array.from({ length: 8 }, () => { const s = rollDice(5, 6).sort((a, b) => a - b); return s[2] + s[3]; });
  ATTR_KEYS.forEach((k, i) => { d.attrs[k] = vals[i]; });
  let pts = 25; while (pts > 0) { const k = ATTR_KEYS[rnd(8) - 1]; if (d.attrs[k] - vals[ATTR_KEYS.indexOf(k)] < 5) { d.attrs[k]++; pts--; } }
  for (let lv = 2; lv <= L; lv++) for (let j = 0; j < 4; j++) { const k = ATTR_KEYS[rnd(8) - 1]; d.attrs[k] = Math.min(ATTR_MAX, d.attrs[k] + 1); }
  const hp = rollDice(4, 8).reduce((a, b) => a + b, 0) + Math.max(0, attrMod(d.attrs.VIT)) + Array.from({ length: L - 1 }, () => Math.max(1, rnd(10) + attrMod(d.attrs.VIT))).reduce((a, b) => a + b, 0);
  const mp = rollDice(4, 8).reduce((a, b) => a + b, 0) + Math.max(0, attrMod(d.attrs.MAG)) + Array.from({ length: L - 1 }, () => Math.max(1, rnd(10) + attrMod(d.attrs.MAG))).reduce((a, b) => a + b, 0);
  d.hp = { cur: hp, max: hp }; d.mp = { cur: mp, max: mp };
  d.esqBase = 25; d.defBase = 22; d.ppBase = 24;
  // relação elemental como na criação
  const phys = d50() <= 10; const pool = phys ? AFF_RESISTIBLE : AFF_RESISTIBLE.slice(3);
  let cnt = 1; if (d50() < 25) { cnt = 2; if (d50() < 6) cnt = 3; }
  const res = []; for (let i = 0; i < cnt; i++) { const el = pool[rnd(pool.length) - 1]; res.push(el); const x = d.aff[el]; x.rel = REL_UP[x.rel]; x.v += 1; }
  for (let i = 0; i < cnt; i++) { let el, n = 0; do { el = pool[rnd(pool.length) - 1]; } while (res.includes(el) && ++n < 50); if (!res.includes(el)) { d.aff[el].rel = 'Fraq'; d.aff[el].v -= 1; } }
  rollDice(4, 18).forEach(r => { d.aff[AFFS[r - 1]].v += 1; }); rollDice(4, 18).forEach(r => { d.aff[AFFS[r - 1]].v -= 1; });
  const mt = maxTierFor(L); const pool2 = dbSkills().filter(s => (s.tier || 1) <= mt);
  const picked = new Set(); let guard = 0;
  while (picked.size < Math.min(nSkills, pool2.length) && guard++ < 200) picked.add(pool2[rnd(pool2.length) - 1]);
  d.skills = [...picked].map(s => ({ ...deep(s), slot: slotOfSkill(s) }));
  d.alignLC = ALIGN_LC[rnd(3) - 1]; d.alignLD = ALIGN_LD[rnd(3) - 1];
  return d;
}
function demonPreview(d) {
  const rels = AFFS.filter(a => d.aff[a].rel).map(a => `${a} ${relBadge(d.aff[a].rel)}`).join(' · ') || 'sem relações';
  return `<p class="px" style="font-size:11px">${esc(d.name)} <span class="dim">${esc(d.sub)} · Nv ${d.level} (máx. ${d.lvMax}) · ${d.alignLC}/${d.alignLD}</span></p>
    <p class="small">HP ${d.hp.max} · MP ${d.mp.max} · ESQ ${demonCoef(d).esq} · DEF ${demonCoef(d).def} · EXP ${demonExpValue(d)}</p>
    <p class="small">${ATTR_KEYS.map(k => `${k} <b class="ye">${d.attrs[k]}</b>`).join(' · ')}</p>
    <p class="small">${rels}</p><p class="small cy">${d.skills.map(s => esc(s.name)).join(', ') || 'sem skills'}</p>`;
}
ACT['gen-go'] = () => {
  const g = id => document.getElementById(id).value; UI.genName = g('gen-name'); UI.genLv = clamp(num(g('gen-lv'), 1), 1, 30); UI.genRace = g('gen-race'); UI.genSk = clamp(num(g('gen-sk'), 3), 0, 8);
  const [race, sub] = UI.genRace.split('|'); UI.genOut = diceQuiet(() => genDemon(UI.genName, UI.genLv, race, sub, UI.genSk)); refresh();
};
ACT['gen-save'] = el => {
  const d = UI.genOut; if (!d) return; const k = el.dataset.arg;
  if (k === 'comp') { S.compendium.push(compLevelSync(normalizeDemon(deep(d)))); toast('Registrado no Compêndio.', 'ok'); }
  if (k === 'char') { const c = activeChar(); const x = normalizeDemon(deep(d)); x.id = uid(); c.demons.push(x); toast(`${d.name} entrou no COMP de ${c.name}.`, 'ok'); }
  if (k === 'combat') { cmbAdd({ kind: 'npc', ...normalizeDemon(deep(d)), id: uid(), side: 'foe' }); toast('Adicionado ao combate.', 'ok'); }
  saveState(); refresh();
};
