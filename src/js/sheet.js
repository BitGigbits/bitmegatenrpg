// ═══ COMP (lista de personagens) e STATUS (ficha) ═══

// MENU = painel da campanha: o grupo com HP/MP de cada um (a barra de programas lá em cima já leva às outras telas)
function homeRowHTML(c) {
  const pic = charPic(c), dl = c.demons.length ? demonLimits(c) : null;
  const dm = dl ? `<span class="mut">${c.demons.filter(x => x.summoned).length}/${dl.summoned} invocados · ${c.demons.length} no estoque</span>` : '';
  return `<li class="sel-item home-row ${c.id === S.activeId ? 'on' : ''}" data-act="open-char" data-arg="${esc(c.id)}" role="button" tabindex="0">
    ${pic ? `<img class="hr-pic" src="${esc(pic)}" alt="">` : '<span class="hr-pic none">?</span>'}
    <div class="hr-id"><span class="px">${esc(c.name)}</span>${c.npc ? ' <span class="tag pk">NPC</span>' : ''}
      <div class="dim">Nv ${c.level} · ${esc(c.lineage)} · ${esc(c.archetype)}</div>${dm}</div>
    <div class="hr-bars">${gaugeBar('hp', num(c.hp.cur), num(c.hp.max), c.id)}${gaugeBar('mp', num(c.mp.cur), num(c.mp.max), c.id)}</div></li>`;
}
SCREENS.home = {
  render() {
    const chars = playerChars(), list = chars.map(homeRowHTML).join('');
    const b = (cls, act, arg, txt) => `<button class="btn ${cls}" data-act="${act}"${arg ? ` data-arg="${arg}"` : ''}>${txt}</button>`;
    const add = b('grn', 'go', 'create', '+ Criar') + b('', 'go', 'gerador', '🎲 Gerar') + b('ghost', 'char-in', '', 'Importar ficha') + b('ghost', 'char-blank', '', '+ Ficha em branco');
    const sel = activeChar() ? `<div class="row home-sel"><span class="dim">Selecionado: <b class="ye">${esc(activeChar().name)}</b></span><span class="grow"></span>
      ${b('', 'go', 'status', 'Abrir ficha')}${b('ghost', 'char-dup', '', 'Duplicar')}${b('ghost', 'char-out', '', 'Exportar ficha')}${b('red', 'char-del', '', 'Apagar')}</div>` : '';
    const empty = `<p class="dim">Nenhum usuário registrado neste COMP. Crie um personagem para começar.</p>
      <button class="btn ylw" data-act="go" data-arg="inicio">PRIMEIRA VEZ? VEJA O ROTEIRO</button>`;
    return `<div class="win rivet home-party"><h2>GRUPO <span class="mut">${chars.length ? chars.length + ' registrado(s)' : ''}</span></h2>
        <div class="row home-add">${add}<span class="grow"></span>${chars.length ? b('ghost', 'go', 'inicio', '? Guia da primeira sessão') : ''}</div>
        ${list ? `<p class="tiny dim">Clique para selecionar · clique duplo para abrir a ficha.</p><ul class="menu-list">${list}</ul>${sel}` : empty}
      </div>
      <div class="grid g2">${backupHTML()}<div>${autoBackupHTML()}${storageHTML()}${prefsHTML()}${aboutHTML()}</div></div>`;
  }
};
// um clique só seleciona (para APAGAR/DUPLICAR); clique duplo (ou toque duplo) na mesma ficha abre
const CHAR_DBL_MS = 500;
ACT['open-char'] = el => {
  const id = el.dataset.arg, now = Date.now(), last = UI.charTap;
  UI.charTap = { id, t: now }; S.activeId = id; saveState();
  if (last && last.id === id && now - last.t < CHAR_DBL_MS) { UI.charTap = null; go('status'); } else renderAll();
};
ACT['char-blank'] = () => {
  const c = newChar(); S.chars.push(c); S.activeId = c.id; saveState();
  logLine(`${L_ok('Registrando')} novo usuário ${L_nm(c.name)}.`); go('status', 'resumo');
};
ACT['char-dup'] = () => {
  const c = activeChar(); if (!c) return; const d = normalizeChar(deep(c)); d.id = uid(); d.name += ' (cópia)';
  d.demons.forEach(x => { x.id = uid(); }); S.chars.push(d); S.activeId = d.id; saveState(); toast('Ficha duplicada.', 'ok'); renderAll();
};
ACT['char-del'] = () => {
  const c = activeChar(); if (!c) return;
  askConfirm(`Apagar a ficha de "${c.name}" e os demônios dela? Isso não pode ser desfeito (faça um Backup antes se quiser guardar).`, 'APAGAR', () => {
    S.chars = S.chars.filter(x => x.id !== c.id); S.activeId = S.chars[0]?.id || null; saveState(true);
    logLine(`${L_no('Removido')} usuário ${L_nm(c.name)}.`); renderAll();
  });
};

// ── STATUS ──
// ordem: Resumo, Equip./COMP, Demônios, Afinidades, Skills, Perícias, Perfil, Linhagem; as ações ficam no menu ⋯ AÇÕES
const SHEET_TABS = [['resumo', 'Resumo'], ['equip', 'Equip./COMP'], ['dm', 'Demônios'], ['aff', 'Afinidades'], ['skills', 'Skills'], ['per', 'Perícias'], ['notes', 'Perfil'], ['lin', 'Linhagem']];
// ações da ficha (não são lugares, então não viram aba): ficam num menu que abre por cima
const SHEET_ACTIONS = [['validate', 'Validar', 'Confere a ficha com as regras da linhagem e do arquétipo'],
  ['report', 'Relatório', 'Compara a ficha com os pré-montados do nível: combate, táticas e roteiro'],
  ['print', 'Imprimir', 'Ficha em folha A4'], ['char-out', 'Exportar', 'Arquivo ou código para mandar a ficha']];
const sheetActionsMenu = () => `<details class="actmenu"><summary class="tab" title="Validar, relatório, imprimir e exportar">⋯ Ações</summary>
  <div class="actpop">${SHEET_ACTIONS.map(([a, n, t]) => `<button class="btn ghost" data-act="${a}" title="${t}">${n}</button>`).join('')}</div></details>`;
// o menu fecha ao escolher uma ação ou ao clicar fora dele
document.addEventListener('click', ev => {
  document.querySelectorAll('details.actmenu[open]').forEach(d => { if (!d.contains(ev.target) || ev.target.closest('.actpop [data-act]')) d.open = false; });
});
// a aba DEMÔNIOS só aparece nas linhagens que invocam
const sheetTabsOf = c => lineageOf(c).demons ? SHEET_TABS : SHEET_TABS.filter(t => t[0] !== 'dm');
SCREENS.status = {
  render() {
    const c = activeChar(); if (!c) return noChar();
    const tabsList = sheetTabsOf(c); const tab = tabsList.some(x => x[0] === UI.sub.status) ? UI.sub.status : 'resumo';
    const body = { resumo: sheetResumo, aff: sheetAff, per: sheetPer, skills: sheetSkills, equip: sheetEquip, lin: sheetLineage, dm: sheetDemons, notes: sheetNotes }[tab] || sheetResumo;
    return `<div class="tabs">${tabsList.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-act="sheet-tab" data-arg="${k}">${n}</button>`).join('')}
      <span class="grow"></span>${sheetActionsMenu()}</div>${body(c)}`;
  }
};
ACT['sheet-tab'] = el => { UI.sub.status = el.dataset.arg; refresh(); };
// ── Ficha para imprimir: layout da ficha oficial do sistema (A4), preenchida com a ficha atual ──
const PRINT_ATTRS = [['FOR', '✊', '#e0393e'], ['VIT', '♥', '#f08c1a'], ['MAG', '✷', '#1f7fd6'], ['INT', '◎', '#8e4fc1'], ['TEC', '⚙', '#c9a227'], ['AGI', '➶', '#3e9b3f'], ['CAR', '♥', '#e4306f'], ['SOR', '♣', '#1fb8c9']];
// Modos de impressão: full = tudo preenchido; session = sem os valores que mudam durante a sessão
// (HP/MP/recurso atuais, EXP, Macca, durabilidade atual, efeitos); blank = molde vazio para jogar presencialmente.
const PRINT_MODES = [['full', 'Preenchida', 'Tudo como está na ficha.'], ['session', 'Sem valores atuais', 'HP, MP, MAGn/Él/SP/Sanidade atuais, EXP, Macca e durabilidade atual ficam em branco para preencher a lápis.'], ['blank', 'Em branco', 'Molde vazio, para criar um personagem na mesa.']];
const PS_HEAD = `<header class="ps-head"><div class="ps-logo"><span>MEGAMI TENSEI</span><small>R P G</small></div><div class="ps-tag">— 次は、どのような世界を創るのか —</div><div class="ps-star">✦</div></header>`;
function printSheetHTML(c, mode = 'full') {
  const blank = mode === 'blank', live = mode === 'full';
  const d = derived(c), L = lineageOf(c), A = archetypeOf(c); const gr = A.growth[num(c.growth)] || A.growth[0] || {};
  const v = x => (blank ? '' : esc(x == null || x === '' ? '' : String(x)));   // valor fixo da ficha
  const cur = x => (live ? v(x) : '');                                          // valor que muda na sessão
  const line = (label, val, cls = '') => `<div class="ps-f ${cls}"><b>${label}</b><span>${val}</span></div>`;
  const pers = blank ? [] : periciaList(c).filter(p => p.lv > 0); while (pers.length < 13) pers.push(null);
  const profs = blank ? [] : c.proficiencias.slice(); while (profs.length < 7) profs.push('');
  const marcos = blank ? [] : marcosOf(c).filter(m => m.met); while (marcos.length < 5) marcos.push(null);
  const sp = blank ? ['', null, null] : L.res?.some(r => r.k === 'SP') ? ['Star Power', c.res.SP, d.spMax] : L.res?.some(r => r.k === 'EL') ? ['Él', c.res.EL, d.elMax] : L.atma ? ['Sanidade', c.res.SAN, 100] : ['MAGn', c.magn.cur, d.magnMax ?? c.magn.max];
  const pic = blank ? '' : charPic(c);
  const el = a => { const x = blank ? {} : c.aff[a] || {}; const src = iconSrc(a); return `<div class="ps-el"><div class="ps-eli">${src ? `<img src="${esc(src)}" alt="">` : ''}</div><b>${esc(affName(a).replace(' (Elétrico)', ''))}</b>
    <div class="ps-f2"><i>Res.:</i><span>${x.rel ? esc(RELATIONS.find(r => r.k === x.rel)?.n || x.rel) : ''}</span></div><div class="ps-f2"><i>Afin.:</i><span>${num(x.v) ? sign(num(x.v)) : ''}</span></div></div>`; };
  return `<div class="ps">
  ${PS_HEAD}
  <section class="ps-top">
    <div class="ps-pic">${pic ? `<img src="${esc(pic)}" alt="">` : ''}</div>
    <div class="ps-id">${line('Nome:', v(c.name))}<div class="ps-2">${line('Sexo:', v(c.sexo))}${line('Peso:', v(c.peso) + ' <em>kg</em>')}</div>
      <div class="ps-2">${line('Arcana:', v(c.arcana))}${line('Altura:', v(c.altura) + ' <em>cm</em>')}</div>${line('Arquétipo:', v(c.archetype))}${line('Linhagem:', v(c.lineage))}${line('Alinhamento:', blank ? '' : v(c.alignLC + ' / ' + c.alignLD))}</div>
    <div class="ps-res"><div class="ps-box ps-macca"><b>ћ Macca</b><span>${cur(fmt(c.macca))}</span></div>
      <div class="ps-2"><div class="ps-box"><b>Nv.</b><span>${v(c.level)}</span></div><div class="ps-box"><b>EXP</b><span>${live ? `${fmt(c.exp)} / ${fmt(expToNext(c.level))}` : blank ? '' : `&nbsp;&nbsp;&nbsp;&nbsp; / ${fmt(expToNext(c.level))}`}</span></div></div>
      <div class="ps-box ps-tall"><b>Cresc. de HP/MP</b><span>${blank ? '' : v(gr.hp ? `${gr.hp} + VIT de HP · ${gr.mp} + MAG de MP` : '')}</span></div></div>
  </section>
  <section class="ps-panel"><h3>✎ Traços de Personalidade / Antecedente / Vínculos / Ideais</h3>
    <div class="ps-4">${[['Traços de Personalidade', c.tracos], ['Antecedente', c.antecedente], ['Vínculos', c.vinculos], ['Ideais', c.ideais]].map(([t, x]) => `<div><h4>${t}</h4><p>${v(x)}</p></div>`).join('')}</div></section>
  <section class="ps-mid">
    <div class="ps-panel"><h3>✧ Perícias</h3><table class="ps-t"><thead><tr><th>Nome da Perícia</th><th>Nv.</th></tr></thead><tbody>${pers.map(p => `<tr><td>${p ? esc(p.n) : ''}</td><td class="ps-n">${p ? p.lv : ''}</td></tr>`).join('')}</tbody></table></div>
    <div class="ps-col"><div class="ps-panel"><h3>◈ Proficiências</h3><table class="ps-t"><thead><tr><th>Nome da Proficiência</th></tr></thead><tbody>${profs.map(p => `<tr><td>${esc(p)}</td></tr>`).join('')}</tbody></table></div>
      <div class="ps-panel"><h3>⚿ Marcos do Arquétipo</h3><table class="ps-t"><tbody>${marcos.map(m => `<tr><td>${m ? `<b>${esc(m.req)}</b> ${esc(m.text)}` : ''}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="ps-panel"><h3>✦ Atributos</h3><div class="ps-attrs">${PRINT_ATTRS.map(([k, g, col]) => `<div class="ps-at"><span class="ps-ag" style="background:${col}">${g}</span><span class="ps-ak" style="background:${col}">${k}</span>
      <div class="ps-av"><i>Total</i><span>${blank ? '' : d.attrs[k]}</span></div><div class="ps-av"><i>Mod.</i><span>${blank ? '' : sign(d.mod[k])}</span></div></div>`).join('')}</div></div>
    <div class="ps-col"><div class="ps-panel"><h3>⛨ Atributos Secundários</h3>${[['⛨', 'DEF', fmt(d.def)], ['➹', 'ESQ', fmt(d.esq)], ['◉', 'PP', fmt(d.pp)], ['➟', 'DL', fmt(d.move) + ' m'], ['⛉', 'RD', esc(d.rd)]].map(([g, k, x]) => `<div class="ps-sec"><span>${g}</span><b>${k}</b><em>${blank ? '&nbsp;' : x}</em></div>`).join('')}</div>
      <div class="ps-panel"><h3>♥ HP / MP e Atributo Especial</h3><div class="ps-2"><div class="ps-hm"><b>♥ HP</b><div class="ps-f2"><i>Atual:</i><span>${cur(fmt(c.hp.cur))}</span></div><div class="ps-f2"><i>Máx:</i><span>${v(fmt(c.hp.max))}</span></div></div>
        <div class="ps-hm"><b>✦ MP</b><div class="ps-f2"><i>Atual:</i><span>${cur(fmt(c.mp.cur))}</span></div><div class="ps-f2"><i>Máx:</i><span>${v(fmt(c.mp.max))}</span></div></div></div>
        <div class="ps-hm"><b>✧ Atributo Especial <small>(${sp[0] ? esc(sp[0]) + ' · ' : ''}variável por linhagem)</small></b><div class="ps-f2"><i>Atual:</i><span>${cur(sp[1])}</span></div><div class="ps-f2"><i>Máx:</i><span>${sp[2] == null ? '' : v(fmt(sp[2]))}</span></div></div></div></div>
  </section>
  <section class="ps-panel ps-els"><h3>❂ Elementos</h3>${AFF_ROWS.map(r => `<div class="ps-elrow">${r.map(el).join('')}</div>`).join('')}</section>
  <footer class="ps-foot">◆</footer></div>`;
}
// Folha 2: skills, poder único, equipamento em efeito, COMP, demônios, vantagens e anotações
function printSheet2HTML(c, mode = 'full') {
  const blank = mode === 'blank', live = mode === 'full';
  const v = x => (blank ? '' : esc(x == null || x === '' ? '' : String(x)));
  const cur = x => (live ? v(x) : '');
  const pad = (arr, n) => { const a = blank ? [] : arr.slice(0, n); while (a.length < n) a.push(null); return a; };
  const skills = pad(c.skills.filter(s => !s.reserve), 10);
  const eq = c.equip.filter(e => e.equipped);
  const weapons = pad(eq.filter(e => equipSlot(e) === 'arma'), EQUIP_LIMITS.arma), armor = pad(eq.filter(e => equipSlot(e) === 'armadura'), 1), accs = pad(eq.filter(e => equipSlot(e) === 'acessorio'), EQUIP_LIMITS.acessorio);
  const inv = pad([...c.inventory.map(i => ({ n: i.n, q: Math.max(1, num(i.qty, 1)), s: num(i.size, 1) })), ...c.equip.filter(e => !e.equipped).map(e => ({ n: e.n, q: 1, s: num(e.size, 1) }))], 8);
  const demons = pad(c.demons, 8);
  const d = derived(c);
  const A = archetypeOf(c); const vants = pad(c.vantagens.map(n => MT_BOOK.archetypes.flatMap(a => a.vantagens).find(x => x.name === n) || { name: n, text: '' }), 4);
  const dur = e => (e && e.dur ? `${cur(num(e.curDur, e.dur))}${live ? '' : '&nbsp;&nbsp;&nbsp;'} / ${v(e.dur)}` : e ? '—' : '');
  const skRow = s => { if (!s) return '<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
    const cost = skillCostLabel(c, s); const k = skillAffKey(s); const src = k ? iconSrc(k) : '';
    return `<tr><td class="ps-ic">${src ? `<img src="${esc(src)}" alt="">` : ''}</td><td><b>${esc(s.name)}</b><br><small>${esc(s.category || '')}${s.tier ? ' · T' + esc(s.tier) : ''}</small></td><td class="ps-c">${esc(cost.text)}</td>
      <td class="ps-c">${s.tdc === null || s.tdc === undefined ? '—' : sign(tdcFinal(s.tdc, s.tdcBonus))}</td><td>${esc(s.formula || '')}</td><td><small>${esc(String(s.desc || s.d || '').slice(0, 90))}</small></td></tr>`; };
  return `<div class="ps ps2">
  ${PS_HEAD}
  <section class="ps-strip"><div class="ps-f"><b>Personagem:</b><span>${v(c.name)}</span></div><div class="ps-f"><b>Jogador:</b><span>${v(c.player)}</span></div><div class="ps-f"><b>Nv.:</b><span>${v(c.level)}</span></div></section>
  <section class="ps-panel"><h3>⚡ Habilidades</h3><table class="ps-t ps-sk"><thead><tr><th></th><th>Nome</th><th>Custo</th><th>TdC</th><th>Dano / Efeito</th><th>Notas</th></tr></thead><tbody>${skills.map(skRow).join('')}</tbody></table></section>
  <section class="ps-2 ps-pad">
    <div class="ps-panel"><h3>★ Poder Único</h3><div class="ps-in"><div class="ps-2"><div class="ps-f"><b>Nome:</b><span>${v(c.poder?.name)}</span></div><div class="ps-f"><b>Categoria:</b><span>${v(c.poder?.cat)}</span></div></div><p class="ps-lines">${v(c.poder?.text)}</p></div></div>
    <div class="ps-panel"><h3>◆ Vantagens do Arquétipo</h3><table class="ps-t"><tbody>${vants.map(x => `<tr><td>${x ? `<b>${esc(x.name)}</b> <small>${esc(String(x.text || '').slice(0, 120))}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
  </section>
  <section class="ps-panel"><h3>⚔ Equipamento em Efeito <small>(máx. ${EQUIP_LIMITS.arma} armas · ${EQUIP_LIMITS.armadura} armadura · ${EQUIP_LIMITS.acessorio} acessórios)</small></h3>
    <table class="ps-t"><thead><tr><th>Arma</th><th>Acerto</th><th>Dano</th><th>Durab.</th><th>Efeitos</th></tr></thead><tbody>${weapons.map(e => e ? `<tr><td><b>${esc(e.n)}</b></td><td class="ps-c">1d50${blank ? '' : sign(d.mod[weaponHitAttr(e)] + d.hit)} <small>${weaponHitAttr(e)}</small></td><td>${esc(e.dmg || '')}</td><td class="ps-c">${dur(e)}</td><td><small>${esc(e.d || '')}</small></td></tr>` : '<tr><td></td><td></td><td></td><td></td><td></td></tr>').join('')}</tbody></table>
    <table class="ps-t"><thead><tr><th>Armadura</th><th>DEF</th><th>ESQ</th><th>RD</th><th>Durab.</th></tr></thead><tbody>${armor.map(e => e ? `<tr><td><b>${esc(e.n)}</b></td><td class="ps-c">${sign(num(e.def))}</td><td class="ps-c">${e.esq ? sign(e.esq) : '—'}</td><td class="ps-c">${esc(e.armor || '0')}</td><td class="ps-c">${dur(e)}</td></tr>` : '<tr><td></td><td></td><td></td><td></td><td></td></tr>').join('')}</tbody></table>
    <table class="ps-t"><thead><tr><th>Acessório</th><th>Efeito</th></tr></thead><tbody>${accs.map(e => e ? `<tr><td><b>${esc(e.n)}</b></td><td><small>${esc([e.def ? 'DEF ' + sign(e.def) : '', e.esq ? 'ESQ ' + sign(e.esq) : '', e.move ? 'desloc. ' + sign(e.move) : '', e.d || ''].filter(Boolean).join(' · '))}</small></td></tr>` : '<tr><td></td><td></td></tr>').join('')}</tbody></table></section>
  <section class="ps-2 ps-pad">
    <div class="ps-panel"><h3>▣ COMP · Inventário <small>(memória ${blank ? '&nbsp;&nbsp; / &nbsp;&nbsp;' : `${live ? d.memUsed : '&nbsp;&nbsp;'} / ${compMem(c)}`})</small></h3><table class="ps-t"><thead><tr><th>Item</th><th>Qtd.</th><th>Esp.</th></tr></thead><tbody>${inv.map(i => i ? `<tr><td>${esc(i.n)}</td><td class="ps-n">${cur(i.q)}</td><td class="ps-n">${i.s}</td></tr>` : '<tr><td></td><td class="ps-n"></td><td class="ps-n"></td></tr>').join('')}</tbody></table></div>
    <div class="ps-panel"><h3>☗ Demônios <small>(fichas completas na folha de demônios)</small></h3><table class="ps-t"><tbody>
      ${demons.map(x => `<tr><td>${x ? `<b>${esc(x.name)}</b> <small>${esc(x.race || '')} · Nv ${esc(x.level)}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
  </section>
  <section class="ps-panel"><h3>✎ Anotações</h3><p class="ps-lines ps-notes">${v(c.notes)}</p></section>
  <footer class="ps-foot">◆</footer></div>`;
}
ACT.print = () => {
  const c = activeChar();
  openModal(`<h2>IMPRIMIR FICHA</h2>
    <div class="grid" style="gap:6px">${PRINT_MODES.map(([k, n, d], i) => `<label class="row" style="gap:8px;align-items:flex-start"><input type="radio" name="pmode" value="${k}" ${(c ? i === 0 : k === 'blank') ? 'checked' : ''} ${!c && k !== 'blank' ? 'disabled' : ''}><span><b>${n}</b><br><span class="tiny dim">${d}</span></span></label>`).join('')}</div>
    <label class="row" style="margin-top:10px;gap:8px"><input type="checkbox" id="p-page2" checked> <span>Incluir a <b>folha 2</b>: habilidades, poder único, equipamentos, COMP, vantagens e anotações</span></label>
    <label class="row" style="gap:8px"><input type="checkbox" id="p-lin" checked> <span>Incluir a <b>folha da linhagem</b> (recursos, slots e ferramentas da linhagem)</span></label>
    <label class="row" style="gap:8px"><input type="checkbox" id="p-dm" checked> <span>Incluir as <b>folhas de demônios</b> (3 por página)</span></label>
    <label class="f"><span>LINHAGEM DA FICHA EM BRANCO</span><select id="p-lineage">${LINEAGES.map(l => opt(l.n, c?.lineage || 'Devil Summoner')).join('')}</select></label>
    <p class="tiny dim">Na janela de impressão escolha "Salvar como PDF" ou a impressora. Papel A4.</p>
    <div class="row"><button class="btn grn" data-act="print-go">IMPRIMIR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['print-go'] = () => {
  const mode = document.querySelector('input[name=pmode]:checked')?.value || 'full'; const on = id => !!document.getElementById(id)?.checked;
  const opts = { page2: on('p-page2'), lin: on('p-lin'), demons: on('p-dm'), lineage: document.getElementById('p-lineage')?.value };
  closeModal(); printSheet(mode, opts);
};
// opts: page2, lin (folha da linhagem), demons (folhas de demônios), lineage (linhagem da ficha em branco)
function printSheet(mode = 'full', opts = {}) {
  const o = { page2: true, lin: true, demons: true, ...(typeof opts === 'boolean' ? { page2: opts } : opts) };
  const c = mode === 'blank' ? Object.assign(newChar(), { name: '', lineage: o.lineage || 'Devil Summoner' }) : activeChar(); if (!c) return;
  const withDm = o.demons && (c.demons.length || (mode === 'blank' && lineageOf(c).demons));
  let box = document.getElementById('printsheet'); if (!box) { box = document.createElement('div'); box.id = 'printsheet'; document.body.appendChild(box); }
  box.innerHTML = printSheetHTML(c, mode) + (o.page2 ? printSheet2HTML(c, mode) : '') + (o.lin ? printLineageHTML(c, mode) : '') + (withDm ? printDemonsHTML(c, mode) : ''); document.body.classList.add('print-sheet');
  const done = () => { document.body.classList.remove('print-sheet'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  // espera as imagens (ícones e retrato) antes de abrir a impressão
  Promise.all([...box.querySelectorAll('img')].map(i => (i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })))).then(() => window.print());
}

// ── HP e MP grandes: o valor atual é só leitura; o campo rápido tira ("12" ou "-12" + Enter, ou o botão −) ou soma ("+20", ou o botão +).
// O ✎ volta aos campos de antes (atual e máximo), para correções do mestre ou da ficha.
function vitBigHTML(c, k) {
  const o = c[k], K = k.toUpperCase(), edit = UI.vitEdit === k;
  const bar = k === 'hp' ? hpBar(o.cur, o.max) : `<div class="bar mp"><b style="width:${barPct(o.cur, o.max)}%"></b></div>`;
  const curIn = `<input type="number" ${k === 'mp' ? 'min="0" ' : ''}data-bind="${k}.cur"${k === 'hp' ? ' data-after="hp-changed"' : ''} value="${o.cur}"`;
  const val = edit
    ? `<span class="vv">${curIn} aria-label="${K} atual"> / <input type="number" min="0" data-bind="${k}.max" value="${o.max}" aria-label="${K} máximo"></span>`
    : `<div class="vnum ${o.cur <= 0 ? 'zero' : ''}"><span class="cur">${fmt(o.cur)}</span><span class="max">/ ${fmt(o.max)}</span></div>`;
  const [minus, plus] = k === 'hp' ? ['Dano', 'Cura'] : ['Gasto', 'Recupera'];
  const pen = edit ? ['✔', 'Pronto', 'Pronto'] : ['✎', `Editar ${K} atual e máximo`, `Editar ${K}`];
  const penBtn = `<button type="button" class="btn ghost ico vedit ${edit ? 'on' : ''}" data-act="vit-edit" data-arg="${k}" title="${pen[1]}"
    aria-label="${pen[2]}">${pen[0]}</button>`;
  const qBtn = (dir, txt, tip) => `<button type="button" class="btn ghost" data-act="vit-q" data-arg="${k}|${dir}" title="${tip}">${txt}</button>`;
  return `<div class="vt ${k} vbig" data-fx="${esc(c.id)}|${k}" data-v="${o.cur}" data-max="${o.max}"><b>${K}</b>${penBtn}${val}${bar}
    <form class="vq" data-act-submit="vit-q" data-arg="${k}|0" autocomplete="off">
      <input type="text" inputmode="numeric" maxlength="7" placeholder="valor" aria-label="${minus} ou ${plus.toLowerCase()} de ${K}">
      ${qBtn(-1, `− ${minus}`, `${minus}: tira o valor`)}${qBtn(1, `+ ${plus}`, `${plus}: soma o valor (até o máximo)`)}</form></div>`;
}
ACT['vit-edit'] = el => { UI.vitEdit = UI.vitEdit === el.dataset.arg ? null : el.dataset.arg; refresh(); };
ACT['vit-q'] = el => {
  const [k, dir] = el.dataset.arg.split('|'); const inp = el.closest('.vt').querySelector('.vq input');
  const raw = String(inp.value).trim().replace('−', '-'); const n = Math.abs(num(raw));
  if (!n) { inp.focus(); return; }
  const c = activeChar(); if (!c) return; const o = c[k]; const before = num(o.cur), max = num(o.max);
  const s = dir === '0' ? (raw.startsWith('+') ? 1 : -1) : num(dir);
  o.cur = s > 0 ? Math.max(before, Math.min(max, before + n)) : before - n;
  if (k === 'mp') o.cur = Math.max(0, o.cur);
  if (k === 'hp') applyHpState(c);
  const diff = o.cur - before;
  logLine(`${L_nm(c.name)}: ${k.toUpperCase()} ${fmt(before)} → ${fmt(o.cur)} (${diff >= 0 ? '+' : '−'}${fmt(Math.abs(diff))}).`);
  saveState(); refresh();
};

function sheetResumo(c) {
  const d = derived(c), L = lineageOf(c), A = archetypeOf(c);
  const next = expToNext(c.level);
  const attrRows = ATTRS.map(a => {
    const base = num(c.attrs[a.k]), eff = d.attrs[a.k], md = d.mod[a.k];
    return `<div class="attr-row"><span class="nm ${c.atmaForm && c.atmaDelta[a.k] ? 'hl' : ''}" title="${a.n}">${a.n}</span>
      ${stepper(`<input type="number" class="w40" min="0" max="${ATTR_MAX}" data-bind="attrs.${a.k}" value="${base}" aria-label="${a.n}">`, a.n)}
      <span class="cy num">${sign(md)}</span>
      <div class="pips" title="${eff} de ${ATTR_MAX}"><b style="width:${eff / ATTR_MAX * 100}%"></b></div>
      <button class="btn ghost" data-act="roll-attr" data-arg="${a.k}" title="Teste de ${a.n}: 1d50 ${sign(md)}">d50</button></div>`;
  }).join('');
  const lvTag = c.exp >= next ? `<button class="btn ylw" data-act="levelup">▲ SUBIR DE NÍVEL</button>` : `<button class="btn ghost" data-act="levelup" title="Subir de nível mesmo sem EXP (decisão do mestre)">▲ NÍVEL</button>`;
  const pic = charPic(c);
  const vt = (cls, label, inner, bar = '') => `<div class="vt ${cls}"><b>${label}</b><span class="vv">${inner}</span>${bar}</div>`;
  const magnOn = (L.magn !== undefined && L.magn !== null) || c.magn.max;
  return `<div class="grid g2">
    <div class="win rivet">
      <div class="hero">
        <div class="hero-img">${pic ? `<img src="${esc(pic)}" alt="Retrato de ${esc(c.name)}">` : `<a href="#" data-act="sheet-tab" data-arg="notes" class="mut tiny">+ FOTO<br>(aba PERFIL)</a>`}</div>
        <div class="hero-info"><div class="row sb"><input type="text" class="px" style="font-size:12px;flex:1;min-width:0" data-bind="name" value="${esc(c.name)}" aria-label="Nome">${lvTag}</div>
          <p class="dim" style="margin:6px 0 0"><b class="lvl">Nv ${c.level}</b> · ${esc(c.lineage)}${L.wip ? ' <span class="tag or">EM ATUALIZAÇÃO</span>' : ''} · ${esc(c.archetype)} · ${esc(c.alignLC)}/${esc(c.alignLD)}${c.arcana ? ' · Arcana ' + esc(c.arcana) : ''}</p></div></div>
      <div class="vitals">
        ${vitBigHTML(c, 'hp')}
        ${vitBigHTML(c, 'mp')}
        ${vt('ex', 'EXP', `<input type="number" class="wide" min="0" data-bind="exp" value="${c.exp}" aria-label="Experiência"> <span class="tiny dim" title="EXP para o próximo nível">/ ${fmt(next)}</span>`, `<div class="bar" title="Faltam ${fmt(Math.max(0, next - c.exp))}"><b style="width:${barPct(c.exp, next)}%;background:linear-gradient(90deg,#b9ff9f,#2fbf5c)"></b></div>`)}
        ${vt('mc', '<span class="macca" style="font-size:15px">ћ</span> MACCA', `<input type="number" class="wide" min="0" data-bind="macca" value="${c.macca}" aria-label="Macca">`)}
        ${magnOn ? vt('mg', 'MAGn', `<input type="number" class="wide" data-bind="magn.cur" value="${c.magn.cur}" aria-label="Magnetita"> <span class="tiny dim">/ ${fmt(d.magnMax ?? c.magn.max)}</span>`, `<div class="bar mg"><b style="width:${barPct(c.magn.cur, d.magnMax ?? c.magn.max)}%"></b></div>`) : ''}
        ${lineageResHTML(c, d, vt)}
      </div>
      ${restBtnsHTML('char', c.id)}
      <div class="stline"><span class="px">STATUS</span>${c.effects.length ? '' : '<span class="mut tiny">nenhum efeito</span>'}<span class="grow"></span><button class="btn ghost" data-act="fx-add">+ EFEITO</button>${c.effects.length || lineageTicks(c) ? '<button class="btn ghost" data-act="fx-round" title="Fim da rodada: conta as rodadas dos efeitos e as recargas da linhagem">RODADA ▶</button>' : ''}</div>
      ${effectChipsHTML(c, d.attrs)}
      ${buffSelectsHTML(c)}
      ${quickPanelsHTML(c, d)}
      ${deathBox(c)}
    </div>
    <div class="win rivet">
      <h2>AFINIDADES</h2>${affRowHTML(c, true)}
      <h2>COEFICIENTES <button class="btn ghost fmlbtn ${UI.showFml ? 'on' : ''}" data-act="fml-toggle" title="Mostra como cada valor é calculado">${UI.showFml ? 'Esconder contas' : 'Ver contas'}</button></h2>
      <table class="t coef ${UI.showFml ? 'showf' : ''}"><tbody>
        ${coefRow('Defesa (DEF)', fmt(d.def), `${A.def} base ${sign(d.mod.VIT)} VIT + equip.`, 'def', c)}
        ${coefRow('Esquiva (ESQ)', fmt(d.esq), `${A.esq} base ${sign(d.mod.AGI)} AGI + equip.`, 'esq', c)}
        ${coefRow('Percepção Passiva', fmt(d.pp), `${L.pp} base ${sign(d.mod.MAG)} MAG`, 'pp', c)}
        ${coefRow('Deslocamento', fmt(d.move) + ' m', '4 + AGI/12 + FOR/8', 'move', c)}
        ${coefRow('Iniciativa', '1d20' + (d.init ? sign(d.init) : ''), '', 'init', c, '<button class="btn ghost" data-act="roll-init">ROLAR</button> ')}
        ${coefRow('Crítico', d.critFrom >= 50 ? '50' : d.critFrom + '–50', 'no d50 natural', 'crit', c)}
        ${coefRow('Redução de Dano (RD)', esc(d.rd), d.armor ? 'armadura ' + esc(d.armor.n) : 'sem armadura', 'rd', c)}
        ${d.armor ? `<tr><td>Durabilidade</td><td class="num ${num(d.armor.curDur, d.armor.dur) <= 0 ? 'rd' : ''}">${fmt(num(d.armor.curDur, d.armor.dur))}/${fmt(num(d.armor.dur))}</td><td class="tiny dim"><input type="number" class="w40" min="0" value="${num(d.armor.curDur, d.armor.dur)}" data-act-change="eq-dur" data-arg="${c.equip.indexOf(d.armor)}" aria-label="Durabilidade da armadura"> o dano reduzido sai daqui</td></tr>` : ''}
      </tbody></table>
      <hr class="sep">
      <h2>ATRIBUTOS</h2>
      ${attrRows}
      ${c.atmaForm ? '<p class="tiny pk">Forma Atma ativa: os valores das barras já somam a forma.</p>' : ''}
    </div></div>
    <div class="grid g2">${quickSkillsHTML(c)}${quickGearHTML(c, d)}</div>
    <div class="grid g2">${quickPerHTML(c, d)}<div class="win"><h3>MARCOS DO ${esc(A.name.toUpperCase())}</h3>${marcosHTML(c)}</div></div>`;
}
// efeitos de status: sair (d50 + resistência vs CD da rodada) e o que o efeito rola a cada turno
// o: personagem ou demônio; attrs: atributos que valem para sair; owner: 'char' ou 'demon:ID' (vai nos botões)
function effectChipsHTML(o, attrs, owner = 'char') {
  if (!o.effects?.length) return '';
  const ow = `data-owner="${esc(owner)}"`;
  return `<div class="fxlist">${o.effects.map((e, i) => {
    const f = effectDef(e.n); const cd = effectDiffNow(e.diff, e.age); const rv = f && !f.noRoll ? effectEscapeBonus(f, attrs, o.level, effectAffOf(f, o)) : 0; const turn = EFFECT_TURN[e.n];
    return `<div class="fxc" title="${esc((f?.d || '') + (f?.note ? ' · ' + f.note : ''))}">${fxIcon(e.n)}<b>${esc(e.n)}</b><span class="tiny dim">${e.rounds == null ? 'sem limite' : e.rounds + ' rod.'}</span>
      <span class="grow"></span>${turn ? `<button class="btn ghost" data-act="fx-turn" data-arg="${i}" ${ow} title="${esc(turn.tip)}">${esc(turn.btn)}</button>` : ''}
      ${f?.noRoll ? '<span class="tiny or">só skill/item</span>' : `<button class="btn" data-act="fx-try" data-arg="${i}" ${ow} title="Tentar se livrar: d50 + nível + afinidade ${esc(f?.g || '')} + ${esc(f?.res || 'VIT')} (total ${rv}) contra a CD desta rodada">SAIR d50+${rv} vs ${cd}</button>`}
      <button class="btn ghost ico" data-act="fx-del" data-arg="${i}" ${ow} aria-label="remover ${esc(e.n)}">×</button></div>`;
  }).join('')}</div>`;
}
// buffs (Taru, Maka, Raku, Suku) de −2 a +2; no personagem ligam direto no campo, no demônio passam pela ação fx-buff
function buffSelectsHTML(o, owner = 'char') {
  return `<div class="buffs">${BUFFS.map(b => { const v = num(o.buffs?.[b.k]); const bind = owner === 'char' ? `data-bind="buffs.${b.k}" data-num` : `data-act-change="fx-buff" data-arg="${b.k}" data-owner="${esc(owner)}"`;
    return `<label class="bf ${v > 0 ? 'up' : v < 0 ? 'dn' : ''}" title="${esc(b.up)} / ${esc(b.down)}: ${esc(b.d)} por grau"><span>${b.n}</span><select ${bind} aria-label="${b.n}">${[-2, -1, 0, 1, 2].map(x => opt(x, v, x ? sign(x) : '0')).join('')}</select></label>`; }).join('')}</div>`;
}
// bloco de status de um demônio: efeitos, rodada e buffs
function demonStatusHTML(x) {
  const ow = 'demon:' + x.id;
  return `<div class="stline"><span class="px">STATUS</span>${x.effects.length ? '' : '<span class="mut tiny">nenhum efeito</span>'}<span class="grow"></span><button class="btn ghost" data-act="fx-add" data-owner="${esc(ow)}">+ EFEITO</button>${x.effects.length ? `<button class="btn ghost" data-act="fx-round" data-owner="${esc(ow)}" title="Fim da rodada: conta as rodadas dos efeitos">RODADA ▶</button>` : ''}</div>
    ${effectChipsHTML(x, x.attrs, ow)}${buffSelectsHTML(x, ow)}`;
}
// resumo curto (grupo lá embaixo e painel rápido): efeitos e buffs ativos
function statusTagsHTML(o) {
  const fx = (o.effects || []).map(e => `<span class="stg fx" title="${esc(e.n)}${e.rounds == null ? '' : ` · ${e.rounds} rodada(s)`}">${fxIcon(e.n)}${esc(e.n)}${e.rounds == null ? '' : `<i>${e.rounds}</i>`}</span>`);
  const bf = BUFFS.filter(b => num(o.buffs?.[b.k])).map(b => { const v = num(o.buffs[b.k]); return `<span class="stg ${v > 0 ? 'up' : 'dn'}" title="${esc(v > 0 ? b.up : b.down)}: ${esc(b.d)} por grau">${b.n}${sign(v)}</span>`; });
  return fx.length || bf.length ? `<div class="stgs">${fx.join('')}${bf.join('')}</div>` : '';
}
// dono dos efeitos de um botão: o personagem ativo ou um demônio ("demon:ID")
function fxWho(el) {
  const ow = el?.dataset?.owner || 'char';
  if (/^demon:/.test(ow)) { const x = findDemon(ow.slice(6)); return x ? { o: x, attrs: x.attrs, name: x.name, owner: ow, isChar: false } : null; }
  const c = activeChar(); return c ? { o: c, attrs: derived(c).attrs, name: c.name, owner: 'char', isChar: true } : null;
}
// perícias treinadas, com rolagem direta
function quickPerHTML(c, d) {
  const list = periciaList(c).filter(p => p.lv > 0).sort((a, b) => b.lv - a.lv || a.n.localeCompare(b.n));
  return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">PERÍCIAS</h2><button class="btn ghost" data-act="sheet-tab" data-arg="per">GERENCIAR</button></div>
    ${list.length ? `<div class="qper">${list.map(p => { const t = d.mod[p.a] + 2 * p.lv; return `<button class="btn ghost" data-act="roll-per" data-arg="${esc(p.n)}" title="Teste de ${esc(p.n)}: 1d50 ${sign(d.mod[p.a])} ${p.a} + ${2 * p.lv} (Nv ${p.lv})"><span>${esc(p.n)}</span><i>Nv ${p.lv}</i><b>${sign(t)}</b></button>`; }).join('')}</div>` : '<p class="mut small">Nenhuma perícia treinada.</p>'}
    ${c.proficiencias.length ? `<p class="small" style="margin-top:8px"><b>Proficiências:</b> <span class="dim">${c.proficiencias.map(esc).join(' · ')}</span></p>` : ''}</div>`;
}
// skills na ficha principal: ícone, nome, custo já com a afinidade, TdC e rolagem rápida (acerto + dano + efeitos)
function quickSkillsHTML(c) {
  const list = c.skills.map((s, i) => ({ s, i })).filter(x => !x.s.reserve);
  const rows = list.map(({ s, i }) => {
    const passive = s.category === 'Passiva' || s.category === 'Automática';
    const cost = skillCostLabel(c, s); const tdc = s.tdc === null || s.tdc === undefined ? '—' : sign(tdcFinal(s.tdc, s.tdcBonus));
    return `<tr><td class="qic">${skillIcon(s, 'sm')}</td><td><b class="lg">${esc(s.name)}</b> <span class="tiny dim">${esc(s.category || '')}</span></td>
      <td class="num ${cost.changed ? 'cy' : 'ye'} nowrap" title="${esc(cost.why)}">${esc(cost.text)}</td><td class="num nowrap">${tdc}</td>
      <td class="nowrap">${passive ? '<span class="tiny mut">passiva</span>' : `<button class="btn" data-act="skill-use" data-arg="${i}" data-owner="char" title="Paga o custo e rola acerto, dano e efeitos">⚡ ROLAR</button>`}</td></tr>`;
  }).join('');
  return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">SKILLS</h2><button class="btn ghost" data-act="sheet-tab" data-arg="skills">GERENCIAR</button></div>
    ${rows ? `<div class="tscroll"><table class="t qsk"><thead><tr><th></th><th>NOME</th><th>CUSTO</th><th>TdC</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="tiny dim">Custo em <span class="cy">ciano</span> = já mudado pela afinidade (−15% a cada +2; +15% a cada −1). Passe o mouse para ver a conta.</p>` : '<p class="mut">Nenhuma skill. Adicione pela aba SKILLS.</p>'}
    <h3 style="margin-top:10px">PODER ÚNICO${c.poder.cat ? ' · ' + esc(c.poder.cat) : ''}</h3><p class="small"><b class="ye">${esc(c.poder.name || '—')}</b>${c.poder.text ? ` <span class="dim">${esc(c.poder.text.slice(0, 160))}${c.poder.text.length > 160 ? '…' : ''}</span>` : ''}</p></div>`;
}
// armas, armadura e acessórios em efeito, com ataque rápido para cada arma
function quickGearHTML(c, d) {
  const eq = c.equip.map((e, i) => ({ e, i })).filter(x => x.e.equipped);
  const weapons = eq.filter(x => equipSlot(x.e) === 'arma'), acc = eq.filter(x => equipSlot(x.e) === 'acessorio');
  const n = equipCount(c);
  const wrows = weapons.map(({ e, i }) => { const at = weaponHitAttr(e); return `<tr><td title="${esc(e.d || '')}"><b class="lg">${esc(e.n)}</b><div class="tiny dim">${esc(e.t || '')}${e.d ? ' · ⓘ' : ''}</div></td>
    <td class="nowrap tiny">acerto 1d50${sign(d.mod[at] + d.hit)} <span class="dim">(${at})</span><br>dano ${esc(e.dmg || '—')}</td>
    <td class="nowrap">${e.dur ? `<span class="tiny dim">${num(e.curDur, e.dur)}/${e.dur}</span>` : ''}</td>
    <td class="nowrap"><button class="btn nowrap" data-act="weapon-use" data-arg="${i}" title="Rola o acerto e, se acertar, o dano e os efeitos da arma">⚔ ATACAR</button></td></tr>`; }).join('');
  const slot = k => `<span class="${n[k] > EQUIP_LIMITS[k] ? 'rd' : 'dim'}">${n[k]}/${EQUIP_LIMITS[k]}</span>`;
  return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">EQUIPADO</h2><button class="btn ghost" data-act="sheet-tab" data-arg="equip">GERENCIAR</button></div>
    <p class="tiny" style="margin:4px 0 6px">Armas ${slot('arma')} · Armadura ${slot('armadura')} · Acessórios ${slot('acessorio')}</p>
    ${wrows ? `<table class="t"><tbody>${wrows}</tbody></table>` : '<p class="mut small">Nenhuma arma equipada.</p>'}
    <p class="small" style="margin-top:8px"><b>Armadura:</b> ${d.armor ? `${esc(d.armor.n)} <span class="dim">· DEF ${sign(num(d.armor.def))}${d.armor.esq ? ' · ESQ ' + sign(d.armor.esq) : ''} · RD ${esc(d.armor.armor || '0')}${d.armor.dur ? ` · durab. ${num(d.armor.curDur, d.armor.dur)}/${d.armor.dur}` : ''}</span>` : '<span class="mut">nenhuma</span>'}</p>
    <p class="small"><b>Acessórios:</b> ${acc.length ? acc.map(({ e }) => `${esc(e.n)}${[e.def ? 'DEF ' + sign(e.def) : '', e.esq ? 'ESQ ' + sign(e.esq) : '', e.move ? 'desloc. ' + sign(e.move) : '', e.d || ''].filter(Boolean).length ? ` <span class="dim">(${esc([e.def ? 'DEF ' + sign(e.def) : '', e.esq ? 'ESQ ' + sign(e.esq) : '', e.move ? 'desloc. ' + sign(e.move) : '', e.d || ''].filter(Boolean).join(' · '))})</span>` : ''}`).join(' · ') : '<span class="mut">nenhum</span>'}</p>
    <p class="tiny dim">DEF, ESQ, deslocamento e RD dos itens equipados já estão nos coeficientes.</p></div>`;
}
// linha de coeficiente: só o valor à vista; a conta (span.fml) aparece ao passar o mouse na linha ou com VER CONTAS (item 8)
const coefRow = (n, v, fml, k, c, pre = '') => `<tr><td>${n}</td><td class="num">${v}</td><td class="tiny dim">${pre}<span class="fml">${fml}</span> ${bonusIn(k, c)}</td></tr>`;
ACT['fml-toggle'] = () => { UI.showFml = !UI.showFml; refresh(); };
const bonusIn = (k, c) => `<span title="Bônus manual (equipamento, habilidade, mestre)">±<input type="number" class="w40" data-bind="bonus.${k}" value="${c.bonus[k]}" aria-label="bônus ${k}"></span>`;
function marcosHTML(c) {
  const ms = marcosOf(c);
  return `<table class="t"><tbody>${ms.map(m => `<tr><td style="width:24px">${m.met ? '<span class="gr">■</span>' : '<span class="mut">□</span>'}</td><td class="${m.met ? 'gr' : 'dim'}" style="white-space:nowrap">${esc(m.req)}</td><td class="${m.met ? '' : 'mut'}">${esc(m.text)}</td></tr>`).join('')}</tbody></table>`;
}
ACT['fx-del'] = el => { const w = fxWho(el); if (!w) return; w.o.effects.splice(+el.dataset.arg, 1); saveState(); refresh(); };
ACT['fx-add'] = el => {
  const w = fxWho(el); if (!w) return;
  openModal(`<h2>ADICIONAR EFEITO · ${esc(w.name)}</h2><div class="row"><select id="fxsel">${dbEffects().map(e => opt(e.n, '', `${e.n} (${e.g})`)).join('')}</select>
    <label class="row">rodadas <input type="number" id="fxr" value="${EFFECT_MAX_ROUNDS}" min="1" max="9"></label>
    <label class="row">dificuldade p/ sair <input type="number" id="fxd" value="${EFFECT_MIN_DIFF}" min="${EFFECT_MIN_DIFF}" class="w40"></label></div>
    <p class="dim tiny">Dificuldade = 25 + nível do lançador + afinidade dele no elemento do efeito + o maior atributo de "sair" dele − resistência do alvo (valores totais), mínimo ${EFFECT_MIN_DIFF}; cai ${EFFECT_EASE_PER_ROUND} por rodada. Ninguém fica preso no mesmo efeito por mais de ${EFFECT_MAX_ROUNDS} rodadas, menos Veneno, Adormecer e Possessão (sem limite) e Petrificação (só sai com skill ou item).</p>
    <div class="row"><button class="btn grn" data-act="fx-add-ok" data-owner="${esc(w.owner)}">ADICIONAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['fx-add-ok'] = el => {
  const w = fxWho(el); if (!w) return; const n = document.getElementById('fxsel').value; const r = num(document.getElementById('fxr').value, EFFECT_MAX_ROUNDS);
  w.o.effects.push(newEffect(n, num(document.getElementById('fxd').value, EFFECT_MIN_DIFF), r)); closeModal(); saveState(); logLine(`${L_nm(w.name)} recebeu ${L_no(n)}.`); refresh();
};
ACT['fx-try'] = el => {
  const w = fxWho(el); if (!w) return; const i = +el.dataset.arg; const e = w.o.effects[i]; if (!e) return;
  const out = rollEscape(e, w.attrs, w.name, w.o.level, effectAffOf(effectDef(e.n), w.o)); if (out?.ok) w.o.effects.splice(i, 1); saveState(); refresh();
};
// buff do demônio (no personagem o campo liga direto)
ACT['fx-buff'] = el => {
  const w = fxWho(el); if (!w) return; const b = BUFFS.find(x => x.k === el.dataset.arg); if (!b) return;
  w.o.buffs[b.k] = clamp(num(el.value), -2, 2); saveState(); refresh();
};
// dano de efeito no HP: o personagem passa pela porta da morte; o demônio só cai a 0
function fxHurt(w, dmg) { const o = w.o; o.hp.cur = roundMT(o.hp.cur - dmg); if (w.isChar) applyHpState(o); else if (o.hp.cur < 0) o.hp.cur = 0; }
// rolagem de turno do efeito (veneno, queimadura, confusão, charme, felicidade)
ACT['fx-turn'] = el => {
  const w = fxWho(el); if (!w) return; const c = w.o; const i = +el.dataset.arg; const e = c.effects[i]; const T = e && EFFECT_TURN[e.n]; if (!T) return;
  if (T.kind === 'pct') {
    const dmg = Math.max(1, roundMT(c.hp.max * T.pct / 100)); fxHurt(w, dmg);
    logLine(`${L_nm(c.name)} sofre ${L_c(e.n)}: ${L_no('−' + fmt(dmg))} HP (${fmt(c.hp.cur)}/${fmt(c.hp.max)}).`);
  } else if (T.kind === 'burn') {
    openModal(burnModalHTML(c, e, i, w));
    return;
  } else if (T.kind === 'die') {
    const g = diceGroup(`${c.name} · ${e.n}`); const r = rollDice(1, T.die)[0]; g.total = r; g.note = T.out[r - 1];
    logLine(`${L_nm(c.name)} (${L_c(e.n)}) rolou ${L_n(r)}: ${esc(T.out[r - 1])}.`);
  } else if (T.kind === 'cancel') {
    const g = diceGroup(`${c.name} · ${e.n}`); const r = rollDice(1, 100)[0]; const lost = r > 50; g.total = r; g.note = lost ? 'ação cancelada' : 'age';
    logLine(`${L_nm(c.name)} (${L_c(e.n)}) rolou ${L_n(r)}: ${lost ? L_no('a ação é cancelada') : L_ok('consegue agir')}.`);
  }
  saveState(); refresh();
};
// queimadura: as habilidades (de fichas, demônios e inimigos do combate) que causam Queimadura
function burnSources() {
  const own = []; const add = o => { if (o && !own.includes(o)) own.push(o); };
  S.chars.forEach(c => { add(c); (c.demons || []).forEach(add); }); (S.combat?.list || []).filter(x => x.kind === 'npc').forEach(add);
  return own.flatMap(o => (o.skills || []).filter(s => s.formula && /queimadura/i.test(s.desc || '') && !/remove/i.test(s.desc || ''))
    .map(s => ({ o, s, last: UI.lastDmg?.[(o.id || '') + '|' + s.name] })));
}
const burnMag = o => attrMod(S.chars.includes(o) ? effAttrs(o).MAG : o.attrs?.MAG ?? 10);
function burnModalHTML(c, e, i, w) {
  UI.burnSrc = burnSources();
  const opts = UI.burnSrc.map((x, k) => `<option value="${k}" ${e.srcSkill === x.o.name + '|' + x.s.name ? 'selected' : ''}>${esc(x.s.name)} · ${esc(x.o.name)}`
    + `${x.last !== undefined ? ` (último dano ${fmt(x.last)})` : ` (${esc(x.s.formula)})`}</option>`).join('');
  return `<h2>QUEIMADURA · ${esc(c.name)}</h2><p class="small">Dano por turno: 20% do dano da skill que causou + MAG.</p>
    <label class="f"><span>SKILL QUE CAUSOU</span><select id="burn-sk" data-act-change="fx-burn-sk" aria-label="Skill que causou a queimadura">
      <option value="">— manual —</option>${opts}</select></label>
    <p class="tiny dim" id="burn-note">Escolha a skill: o dano vem do último uso dela (ou é rolado agora) e o MAG de quem usou. Ou digite à mão.</p>
    <div class="row"><label class="f"><span>DANO DA SKILL</span><input type="number" id="burn-d" value="${num(e.src)}" min="0"></label>
      <label class="f"><span>MOD. MAG</span><input type="number" id="burn-m" value="${num(e.srcMag)}"></label></div>
    <div class="row"><button class="btn red" data-act="fx-burn-ok" data-arg="${i}" data-owner="${esc(w.owner)}">APLICAR</button>
      <button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`;
}
ACT['fx-burn-sk'] = el => {
  const x = UI.burnSrc?.[+el.value]; const note = document.getElementById('burn-note'); if (!x || el.value === '') return;
  let dmg = x.last, how = 'último dano';
  if (dmg === undefined) { const r = evalFormula(x.s.formula, x.o); dmg = r.total; how = `rolado agora: ${r.text}`; }
  document.getElementById('burn-d').value = Math.max(0, num(dmg)); document.getElementById('burn-m').value = burnMag(x.o);
  if (note) note.textContent = `${x.s.name} de ${x.o.name}: ${fmt(dmg)} (${how}).`;
};
ACT['fx-burn-ok'] = el => {
  const w = fxWho(el); if (!w) return; const c = w.o; const e = c.effects[+el.dataset.arg]; if (!e) return;
  e.src = num(document.getElementById('burn-d').value); e.srcMag = num(document.getElementById('burn-m').value);
  const sel = UI.burnSrc?.[+document.getElementById('burn-sk')?.value]; if (document.getElementById('burn-sk')?.value) e.srcSkill = sel ? sel.o.name + '|' + sel.s.name : e.srcSkill;
  const dmg = Math.max(1, roundMT(e.src * 0.2 + e.srcMag)); fxHurt(w, dmg); closeModal();
  logLine(`${L_nm(c.name)} queima: ${L_no('−' + fmt(dmg))} HP (20% de ${fmt(e.src)} ${sign(e.srcMag)} MAG).`); saveState(); refresh();
};
// fim de rodada fora do combate: conta as rodadas e a dificuldade cai 6
ACT['fx-round'] = el => {
  const w = fxWho(el); if (!w) return; const c = w.o; const { kept, gone } = effectTick(c.effects); c.effects = kept;
  if (gone.length) logLine(`${L_nm(c.name)} se livrou de ${gone.join(', ')} (limite de rodadas).`); if (w.isChar) lineageRound(c); saveState(); refresh();
};

// ── Porta da morte deste sistema: HP negativo, sangramento e testes de 1d50 ≥ 26 ──
function deathBox(c) {
  const D = c.death;
  if (!D.down && c.hp.cur > 0) return '';
  if (D.dead) return `<div class="win slate" style="margin-top:10px"><h3 class="rd">☠ MORTO</h3><p class="small">Chegou a −${c.hp.max} de HP. Só magias de ressurreição usadas de imediato podem trazê-lo de volta.</p><button class="btn ghost" data-act="death-reset">LIMPAR ESTADO</button></div>`;
  const fort = perLvl(c, 'Fortitude');
  return `<div class="win slate" style="margin-top:10px"><h3 class="rd">✚ CAÍDO ${D.stable ? '<span class="gr">· ESTABILIZADO</span>' : ''}</h3>
    <p class="small">Morre em <b class="rd">−${c.hp.max}</b> de HP. Turnos caído: ${D.rounds}. Quedas nas últimas 24 h: ${D.falls}.</p>
    <div class="row"><span class="gr">Sucessos ${'■'.repeat(D.succ)}${'□'.repeat(Math.max(0, 3 - D.succ))}</span>
      <span class="rd">Falhas ${'■'.repeat(D.fail)}${'□'.repeat(Math.max(0, 3 - D.fail))}</span></div>
    ${D.noSelf ? '<p class="small or">Não pode mais se auto-estabilizar: precisa de cura ou da perícia Cura.</p>' : ''}
    <div class="row" style="margin-top:6px">
      ${!D.stable ? `<button class="btn" data-act="death-round" title="Início do turno dele: teste (1d50${fort ? ' +' + 2 * fort : ''} ≥ 26) e depois o sangramento">INÍCIO DO TURNO</button>
      <button class="btn ghost" data-act="death-aid" title="Perícia Cura de um aliado substitui o teste">PRIMEIROS SOCORROS</button>` : ''}
      <button class="btn ghost" data-act="death-reset">LEVANTAR / LIMPAR</button></div></div>`;
}
// chamado quando o HP da ficha muda à mão
ACT['hp-changed'] = () => { const c = activeChar(); applyHpState(c); };
function applyHpState(c, prev) {
  const D = c.death;
  if (c.hp.cur <= -c.hp.max && c.hp.max > 0) { D.dead = true; D.down = true; logLine(`${L_nm(c.name)} ${L_no('morreu')}.`); return; }
  if (c.hp.cur <= 0 && !D.down) {
    D.down = true; D.succ = 0; D.fail = 0; D.rounds = 0; D.stable = false; D.falls += 1; lineageOnFall(c);
    D.noSelf = D.falls >= 2;
    const fort = perLvl(c, 'Fortitude'); const free = fort >= 4 ? 2 : fort >= 3 ? 1 : 0;
    D.succ = free;
    // efeitos mentais saem ao cair
    const mental = dbEffects().filter(e => e.g === 'Mente').map(e => e.n);
    const before = c.effects.length; c.effects = c.effects.filter(e => !mental.includes(e.n));
    logLine(`${L_nm(c.name)} ${L_no('caiu')} (HP ${fmt(c.hp.cur)}).${free ? ` Fortitude ${fort}: ${free} sucesso(s) grátis.` : ''}${D.noSelf ? ' Já caiu hoje: não pode se auto-estabilizar.' : ''}${before !== c.effects.length ? ' Efeitos mentais removidos.' : ''}`);
  } else if (c.hp.cur > 0 && D.down && !D.dead) {
    D.down = false; D.stable = false; D.succ = 0; D.fail = 0; D.rounds = 0;
    logLine(`${L_nm(c.name)} ${L_ok('voltou')} ao combate com ${fmt(c.hp.cur)} HP.`);
  }
}
ACT['death-round'] = () => {
  const c = activeChar(), D = c.death; if (D.dead || D.stable) return;
  D.rounds += 1; let msg = '';
  if (!D.noSelf && D.succ < 3 && D.fail < 3) {
    // Fortitude soma 2 por nível, como toda perícia (livro: Perícias)
    const fort = 2 * perLvl(c, 'Fortitude'); const r = d50(); const tot = r + fort; const ok = tot >= 26;
    if (ok) D.succ++; else D.fail++;
    msg += `Teste de morte ${ok ? L_ok('Sucesso') : L_no('Falha')} ${L_n(r)}${fort ? '+' + fort : ''}=${tot} (precisa 26). `;
    if (D.succ >= 3) { D.stable = true; msg += L_ok('Estabilizado.'); logLine(`${L_nm(c.name)}: ${msg}`); saveState(); refresh(); return; }
    if (D.fail >= 3) { D.noSelf = true; msg += 'Não pode mais se auto-estabilizar. '; }
  }
  const extra = D.rounds - 1; const r1 = rollDice(2, 4), r2 = rollDice(extra, 4);
  const dmg = [...r1, ...r2].reduce((a, b) => a + b, 0);
  c.hp.cur -= dmg; msg += `Sangramento ${2 + extra}d4 = ${L_no(dmg)} (HP ${fmt(c.hp.cur)}).`;
  logLine(`${L_nm(c.name)}: ${msg}`);
  if (c.hp.cur <= -c.hp.max) { D.dead = true; logLine(`${L_nm(c.name)} ${L_no('morreu')} de sangramento.`); }
  saveState(); refresh();
};
ACT['death-aid'] = () => {
  const c = activeChar(), D = c.death;
  openModal(`<h2>PRIMEIROS SOCORROS</h2><p class="small">Um personagem treinado em Cura faz o teste no lugar do caído. Se passar, conta um sucesso e ${esc(c.name)} não sangra neste turno. Falhar não conta como falha.</p>
    <div class="row"><label class="f"><span>MOD. INT DO CURADOR</span><input type="number" id="aid-int" value="0"></label>
    <label class="f"><span>NÍVEL EM CURA</span><input type="number" id="aid-lv" value="1" min="1" max="4"></label>
    <label class="f"><span>DIFICULDADE</span><input type="number" id="aid-diff" value="${26 + 6 * Math.max(0, D.falls - 1)}"></label></div>
    <p class="tiny dim">Dificuldade 26, +6 por queda extra nas últimas 24 h.</p>
    <div class="row"><button class="btn grn" data-act="death-aid-ok">ROLAR 1d50</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['death-aid-ok'] = () => {
  const c = activeChar(), D = c.death;
  const mi = num(document.getElementById('aid-int').value), lv = num(document.getElementById('aid-lv').value), diff = num(document.getElementById('aid-diff').value);
  const r = d50(), tot = r + mi + 2 * lv, ok = tot >= diff; closeModal();
  if (ok) { D.succ = Math.min(3, D.succ + 1); D.rounds += 1; if (D.succ >= 3) D.stable = true; }
  logLine(`Primeiros socorros em ${L_nm(c.name)}: ${ok ? L_ok('Sucesso') : L_no('Falha')} ${L_n(r)}${sign(mi + 2 * lv)}=${fmt(tot)} vs ${diff}.${ok ? ' Sem sangramento nesta rodada.' : ''}${D.stable ? ' Estabilizado.' : ''}`);
  saveState(); refresh();
};
ACT['death-reset'] = () => { const c = activeChar(); const f = c.death.falls; c.death = { down: false, succ: 0, fail: 0, rounds: 0, falls: f, noSelf: false, stable: false, dead: false }; if (c.hp.cur <= 0) c.hp.cur = 1; saveState(); refresh(); };

// ── Afinidades ──
function sheetAff(c) {
  const rels = AFFS.filter(a => c.aff[a].rel);
  return `<div class="win rivet"><h2>AFINIDADES ELEMENTAIS</h2>
    <p class="dim small">Valor de −10 a +10 (somado nas fórmulas, ex.: 1d10 + MAG + Fogo) e a relação ao receber dano. Elementos não-resistíveis não têm relação.${c.protectedEl ? ` Elemento protegido: <b class="lg">${esc(affName(c.protectedEl))}</b>.` : ''}</p>
    ${affGridHTML(c)}
    <div class="aff-sum">${['Fraq', 'Res', 'Nul', 'Ref', 'Abs'].map(r => { const l = rels.filter(a => c.aff[a].rel === r); return l.length ? `<span>${relBadge(r)} ${l.map(a => affIcon(a, 'sm') + ' ' + esc(affName(a))).join(', ')}</span>` : ''; }).join('')}</div></div>`;
}
// tabela de afinidades no formato da ficha do autor: duas fileiras de 9 (ícone, relação e valor)
// opts.prefix: caminho do objeto (ex.: "c.aff." na criação); opts.readonly: só mostrar
function affGridHTML(o, scope = '', opts = {}) {
  const pre = opts.prefix || 'aff.'; const ro = !!opts.readonly;
  const cell = a => {
    const x = o.aff[a] || { v: 0, rel: '' }; const resist = AFF_RESISTIBLE.includes(a); const v = num(x.v);
    return `<div class="ac g${AFF_GROUP_OF[a]} rel-${x.rel || 'none'}">
      <div class="aic">${affIcon(a)}</div><div class="an">${esc(affName(a))}</div>
      ${ro ? `<div class="ar">${x.rel ? relBadge(x.rel) : `<span class="mut">${resist ? '—' : 'neutro'}</span>`}</div><div class="av ${sgnCls(v)}">${sign(v)}</div>`
        : `<div class="ar">${resist ? `<select data-bind="${pre}${a}.rel" aria-label="relação ${a}">${RELATIONS.map(r => opt(r.k, x.rel, r.k ? r.k.toUpperCase() : '—')).join('')}</select>` : '<span class="mut">neutro</span>'}</div>
          <div class="av"><input type="number" min="-10" max="10" data-bind="${pre}${a}.v" value="${v}" aria-label="afinidade ${a}" class="${sgnCls(v)}"></div>`}
    </div>`;
  };
  return `<div class="afft" ${scope ? `data-scope="${scope}"` : ''}>
    <div class="aff-legend">${AFF_GROUPS.map((g, i) => `<span class="lg${i}">${esc(g.g.toUpperCase())}</span>`).join('')}</div>
    ${AFF_ROWS.map(r => `<div class="affrow">${r.map(cell).join('')}</div>`).join('')}</div>`;
}

// ── Perícias e proficiências ──
function sheetPer(c) {
  const d = derived(c);
  const rows = PERICIAS.map(p => {
    const lv = perLvl(c, p.n); const md = d.mod[p.a]; const tot = md + 2 * lv;
    return `<tr><td>${esc(p.n)}${p.trained ? ' <span class="tag mut" title="Algumas ou todas as ações exigem treino">T</span>' : ''}</td><td class="dim">${p.a}${p.alt ? '/' + p.alt : ''}</td>
      <td><select data-bind="pericias.${p.n}" data-num aria-label="nível de ${p.n}">${[0, 1, 2, 3, 4].map(i => opt(i, lv, i ? 'Nv ' + i : '—')).join('')}</select></td>
      <td class="num cy">${sign(tot)}</td><td><button class="btn ghost" data-act="roll-per" data-arg="${esc(p.n)}" ${p.trained && !lv ? 'title="Exige treino para a maioria das ações"' : ''}>1d50${sign(tot)}</button></td></tr>`;
  }).join('');
  const total = Object.values(c.pericias).filter(v => num(v) > 0).length + c.pesquisa.filter(p => num(p.lv) > 0).length;
  const profs = PROFICIENCIAS.map(p => `<label class="row" style="gap:6px"><input type="checkbox" ${c.proficiencias.includes(p.n) ? 'checked' : ''} data-act-change="prof-toggle" data-arg="${esc(p.n)}"> ${esc(p.n)}${p.w ? ' <span class="tiny or">arma</span>' : ''}</label>`).join('');
  return `<div class="grid g2"><div class="win rivet"><h2>PERÍCIAS <span class="dim tiny">(${total} treinadas · cada nível +2 · máx. ${PERICIA_MAX})</span></h2>
      <div class="tscroll"><table class="t"><thead><tr><th>PERÍCIA</th><th>ATR.</th><th>NÍVEL</th><th>BÔNUS</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      ${pesquisaHTML(c, '', d)}</div>
    <div class="win rivet"><h2>PROFICIÊNCIAS <span class="dim tiny">(${c.proficiencias.length}; na criação 5, ao menos 1 arma)</span></h2>
      <div class="grid g2" style="gap:4px">${profs}</div>
      <label class="f" style="margin-top:8px"><span>IDIOMAS, VEÍCULOS E DETALHES</span><input type="text" class="full" data-bind="profNotes" value="${esc(c.profNotes)}"></label></div></div>`;
}
// Pesquisa: cada área é uma perícia de pesquisa própria (só treinada), INT ou MAG conforme a área; nível = título
// prefix "" na ficha, "c." na criação (data-scope="wiz")
function pesquisaHTML(c, prefix, d, maxLv = PERICIA_MAX) {
  const rows = c.pesquisa.map((p, i) => {
    const md = d ? d.mod[p.attr || 'INT'] : attrMod(c.attrs[p.attr || 'INT']); const lv = num(p.lv);
    return `<tr><td><b class="lg">${esc(p.area)}</b>${p.area === 'Outro' ? ` <input type="text" class="w100" data-bind="${prefix}pesquisa.${i}.name" value="${esc(p.name || '')}" placeholder="área" aria-label="Nome da área">` : ''}
        <div class="tiny dim">${esc(PESQUISA_AREAS.find(a => a.n === p.area)?.d || '')}</div></td>
      <td><select data-bind="${prefix}pesquisa.${i}.attr" aria-label="Atributo">${['INT', 'MAG'].map(k => opt(k, p.attr || 'INT')).join('')}</select></td>
      <td><select data-bind="${prefix}pesquisa.${i}.lv" data-num aria-label="Nível">${Array.from({ length: maxLv }, (_, j) => opt(j + 1, lv, `Nv ${j + 1} · ${PESQUISA_TITLES[j + 1]}`)).join('')}</select></td>
      <td class="num lg">${sign(md + 2 * lv)}</td>
      <td class="nowrap">${d ? `<button class="btn ghost" data-act="roll-per" data-arg="${esc(pesquisaName(p))}">1d50${sign(md + 2 * lv)}</button>` : ''}<button class="btn ghost ico" data-act="pesq-del" data-arg="${prefix}|${i}" aria-label="Remover área">×</button></td></tr>`;
  }).join('');
  const free = PESQUISA_AREAS.filter(a => a.n === 'Outro' || !c.pesquisa.some(p => p.area === a.n));
  return `<h3 style="margin-top:12px">PESQUISA · ÁREAS ACADÊMICAS</h3>
    <p class="tiny dim">Cada área é uma perícia de pesquisa (só treinada). Nível 1 Entusiasta · 2 Bacharel · 3 Mestre · 4 Doutor.</p>
    ${rows ? `<div class="tscroll"><table class="t"><tbody>${rows}</tbody></table></div>` : ''}
    <div class="row" style="margin-top:6px"><select id="pesq-new" aria-label="Nova área">${free.map(a => opt(a.n, '')).join('')}</select><button class="btn" data-act="pesq-add" data-arg="${prefix}">+ ÁREA DE PESQUISA</button></div>`;
}
function pesqOwner(prefix) { return prefix === 'c.' ? WIZ.c : activeChar(); }
ACT['pesq-add'] = el => { const c = pesqOwner(el.dataset.arg); const area = document.getElementById('pesq-new').value; c.pesquisa.push({ area, name: '', lv: 1, attr: 'INT' }); saveState(); refresh(); };
ACT['pesq-del'] = el => { const [prefix, i] = el.dataset.arg.split('|'); const c = pesqOwner(prefix); c.pesquisa.splice(+i, 1); saveState(); refresh(); };
ACT['prof-toggle'] = el => {
  const c = activeChar(); const n = el.dataset.arg;
  if (el.checked) { if (!c.proficiencias.includes(n)) c.proficiencias.push(n); } else c.proficiencias = c.proficiencias.filter(x => x !== n);
  saveState(); refresh();
};

// ── Skills ──
const SLOT_NAMES = { A: 'ATIVAS', P: 'PASSIVAS', Au: 'AUTOMÁTICAS' };
// ocupa slot: não está no depósito nem veio de vantagem (Magia Hereditária, Barreiras Elementais)
const inSlot = s => !s.reserve && !s.vant;
function slotOfSkill(s) { return s.category === 'Passiva' ? 'P' : s.category === 'Automática' ? 'Au' : 'A'; }
function sheetSkills(c) {
  const d = derived(c);
  const groups = ['A', 'P', 'Au'].map(k => {
    const list = c.skills.map((s, i) => ({ s, i })).filter(x => (x.s.slot || slotOfSkill(x.s)) === k);
    const max = d.slots[k]; const used = list.filter(x => inSlot(x.s)).length, over = used > max;
    return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">${SLOT_NAMES[k]} <span class="${over ? 'rd' : 'dim'} tiny">${used}/${max}</span></h2></div><hr class="sep">
      ${list.map(x => skillCard(x.s, x.i, c)).join('') || '<p class="mut">Vazio.</p>'}</div>`;
  }).join('');
  return `<div class="row" style="margin-bottom:10px"><button class="btn grn" data-act="skill-browse">+ DO BANCO DE HABILIDADES</button><button class="btn" data-act="skill-custom">+ HABILIDADE PRÓPRIA</button>
    <span class="dim small">Slots pela linhagem ${esc(c.lineage)} no nível ${c.level}. Habilidades acima do limite ficam marcadas em vermelho.</span></div>
    <div class="grid g3">${groups}</div>
    <div class="win"><h3>PODER ÚNICO · ${esc(c.poder.cat || '')}</h3><p class="px" style="font-size:11px">${esc(c.poder.name || '—')}</p><p class="pre small">${esc(c.poder.text || 'Descreva na aba PERFIL.')}</p>
    ${puSheetHTML(c)}</div>`;
}
// ═══ Painéis rápidos do resumo (debaixo dos buffs): testes de atributo e os demônios para rolar sem trocar de tela ═══
const QK_BASIC = '1d4 + FOR + Impacto';
function quickPanelsHTML(c, d) {
  // testes dos demônios: escolhe o atributo e depois o demônio (os do personagem ficam nos ATRIBUTOS, ao lado)
  const tests = `<div class="qk"><h3 title="1d50 + modificador do demônio escolhido">TESTE RÁPIDO DOS DEMÔNIOS</h3>
    ${c.demons.length ? `<div class="qk-attrs">${ATTRS.map(a => `<button class="btn ghost" data-act="qk-test" data-arg="${a.k}" title="Teste de ${a.n}: escolha o demônio">${a.k}</button>`).join('')}</div>`
      : '<p class="mut small">Nenhum demônio contratado.</p>'}</div>`;
  if (!c.demons.length) return tests;
  const list = c.demons.slice().sort((a, b) => Number(!!b.summoned) - Number(!!a.summoned));
  const row = x => { const img = x.token || demonImg(x); const own = 'demon:' + x.id;
    const sk = x.skills.map((s, i) => [s, i]).filter(([s]) => s.category !== 'Passiva' && s.category !== 'Automática' && !s.reserve && !skillLocked(x, s));
    return `<div class="qk-dm ${x.summoned ? 'on' : ''}">
      <div class="qk-hd">${img ? `<img class="tokimg" src="${esc(img)}" alt="">` : '<span class="tokimg none">?</span>'}<div class="grow1"><div class="row sb"><b class="px dnm">${esc(x.name)}</b><span class="tiny dim">Nv ${x.level}${x.summoned ? ' · <span class="gr">INVOCADO</span>' : ''}</span></div>
        <div class="qk-bars"><span class="tiny">HP <b>${num(x.hp.cur)}</b>/${num(x.hp.max)}</span>${hpBar(x.hp.cur, x.hp.max)}<span class="tiny">MP <b>${num(x.mp.cur)}</b>/${num(x.mp.max)}</span><div class="bar mp"><b style="width:${barPct(x.mp.cur, x.mp.max)}%"></b></div></div>
        ${statusTagsHTML(x)}</div></div>
      <div class="row qk-btns"><button class="btn" data-act="qk-atk" data-arg="${esc(x.id)}" title="Acerto 1d50 + FOR · dano ${QK_BASIC}">ATAQUE</button>
        ${sk.map(([s, i]) => `<button class="btn ghost" data-act="skill-use" data-arg="${i}" data-owner="${esc(own)}" title="${esc(s.category || '')}${s.formula ? ' · ' + esc(s.formula) : ''}${s.mp ? ' · MP ' + esc(s.mp) : ''}">${esc(s.name)}</button>`).join('')}
        <span class="grow"></span><button class="btn ghost ico" data-act="open-demon" data-arg="${esc(x.id)}" title="Abrir a ficha de ${esc(x.name)}" aria-label="Abrir a ficha de ${esc(x.name)}">↗</button></div></div>`; };
  return tests + `<div class="qk"><h3>DEMÔNIOS</h3>${list.map(row).join('')}</div>`;
}
// teste rápido: "Qual demônio?" (invocados primeiro) e rola 1d50 + modificador do atributo dele
ACT['qk-test'] = el => {
  const c = activeChar(); const k = el.dataset.arg; const a = ATTRS.find(x => x.k === k); if (!c || !a) return;
  const list = c.demons.slice().sort((x, y) => Number(!!y.summoned) - Number(!!x.summoned) || x.name.localeCompare(y.name));
  if (!list.length) { toast('Nenhum demônio contratado.', 'info'); return; }
  openModal(`<h2>QUAL DEMÔNIO? · TESTE DE ${esc(a.n.toUpperCase())}</h2>
    <ul class="menu-list pick-dm">${list.map(x => { const img = x.token || demonImg(x); const m = attrMod(x.attrs[k]);
      return `<li class="sel-item" data-act="qk-test-go" data-arg="${esc(x.id)}|${k}" role="button" tabindex="0">${img ? `<img class="thumb" src="${esc(img)}" alt="">` : '<span class="thumb none">?</span>'}
        <span class="px dnm">${esc(x.name)}</span><span class="tiny dim">Nv ${x.level}${x.summoned ? ' · <span class="gr">invocado</span>' : ''}</span><span class="grow"></span><b class="cy px">${k} ${sign(m)}</b></li>`; }).join('')}</ul>
    <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['qk-test-go'] = el => {
  const [id, k] = el.dataset.arg.split('|'); const x = findDemon(id); if (!x) return; closeModal();
  rollTest(x, { label: `Teste de ${k}`, mod: attrMod(x.attrs[k]) });
};
// ataque básico do demônio: acerto 1d50 + FOR (+4 por Suku) e dano 1d4 + FOR + Impacto (+25% por Taru)
ACT['qk-atk'] = el => {
  const x = findDemon(el.dataset.arg); if (!x) return;
  const r = rollTest(x, { label: 'Ataque básico (FOR)', mod: attrMod(x.attrs.FOR) + 4 * num(x.buffs?.suku) });
  if (r?.fumble) return;
  rollDamage(x, QK_BASIC, `Ataque básico · ${x.name}`, { crit: !!r?.crit, mult: 1 + 0.25 * num(x.buffs?.taru) });
};
function skillCard(s, i, c, opts = {}) {
  // custo já com a afinidade do dono (personagem ou demônio); o do livro fica no título
  const cl = c && c.mp && (s.mp || s.hp) ? skillCostLabel(c, s) : null;
  const costs = cl ? `<span class="${cl.changed ? 'cy' : ''}" title="${esc(cl.why)}${s.mp ? ' · livro: MP ' + esc(s.mp) : ''}${s.hp ? ' · livro: HP ' + esc(s.hp) : ''}">${esc(cl.text)}</span>` : [s.mp ? `MP ${esc(s.mp)}` : '', s.hp ? `HP ${esc(s.hp)}` : ''].filter(Boolean).join(' · ');
  const tdc = s.tdc === null || s.tdc === undefined ? '' : `TdC ${sign(tdcFinal(s.tdc, s.tdcBonus))}`;
  const lock = skillLocked(c, s); const canHit = s.category !== 'Passiva' && s.category !== 'Automática' && !lock;
  const owner = opts.owner || 'char';
  return `<div class="skill"><div class="hd">${skillIcon(s)}<span class="nm">${s.icon ? esc(s.icon) + ' ' : ''}${esc(s.name)}</span>${s.reserve ? '<span class="tag mut" title="Guardada: não ocupa slot">DEPÓSITO</span>' : ''}${s.vant ? '<span class="tag cy" title="Veio de vantagem: não ocupa slot">SEM SLOT</span>' : ''}${s.dormant ? '<span class="tag or" title="Tier acima do permitido: desperta quando o nível deixar">ADORMECIDA</span>' : ''}${s.pot ? `<span class="tag cy" title="Bênção: potencial">POT +${s.pot}</span>` : ''}${s.unique ? '<span class="tag pk" title="Habilidade única: não passa por herança na fusão">ÚNICA</span>' : ''}${s.inherited ? '<span class="tag lg" title="Herdada na fusão">HERDADA</span>' : ''}${s.from ? `<span class="tiny dim" title="De onde veio">${esc(s.from)}</span>` : ''}
      <span class="tag cat-${esc(s.category || '')}">${esc(s.category || '?')}</span>${tierTag(s)}${s.learn ? `<span class="tag ${lock ? 'or' : 'lg'}" title="Nível em que o demônio aprende">${lock ? '🔒 APRENDE NO ' : ''}NV ${esc(s.learn)}</span>` : ''}
      <span class="tiny dim">${esc(s.element || '')}</span>
      <span class="grow"></span><span class="tiny ye">${costs}${costs && tdc ? ' · ' : ''}${tdc}</span></div>
    <div class="ds">${hl(s.desc || (s.missing ? 'Habilidade fora do banco: o mestre pode cadastrá-la no banco de habilidades.' : ''))}</div>
    ${num(s.up) ? `<div class="ds cy">Melhoria +${s.up}: ${s.upNote ? hl(s.upNote) : '<span class="mut">o mestre ainda não anotou o que mudou</span>'}</div>` : ''}
    ${!opts.readonly ? `<div class="row" style="margin-top:4px">
      ${canHit ? `<button class="btn" data-act="skill-use" data-arg="${i}" data-owner="${esc(owner)}">USAR</button>` : ''}
      ${s.formula && !lock ? `<button class="btn ghost" data-act="skill-dmg" data-arg="${i}" data-owner="${esc(owner)}" title="${esc(s.formula)}">${s.heal ? 'CURA' : 'DANO'} ${esc(s.formula)}</button>` : ''}
      <span class="grow"></span>
      ${owner === 'char' && c ? lineageSkillBtns(c, s, i) : ''}
      ${owner === 'char' ? `<label class="tiny dim" title="Bônus de TdC dado por Marcos do arquétipo ou vantagens (máx. +${TDC_BONUS_MAX}). Não muda o tipo de ação.">TdC+<input type="number" class="w40" min="0" max="${TDC_BONUS_MAX}" value="${tdcBonusClamp(s.tdcBonus)}" data-act-change="skill-tdc" data-arg="${i}"></label>` : ''}
      ${opts.demonEdit ? `<label class="tiny dim">aprende no Nv <input type="number" class="w40" min="1" data-bind="skills.${i}.learn" data-nullable value="${s.learn ?? ''}"></label>
        <label class="tiny dim">tier <select data-bind="skills.${i}.tier" data-num data-nullable>${['', 1, 2, 3, 4, 5, 6].map(t => opt(t, s.tier ?? '', t ? 'T' + t : '—')).join('')}</select></label>
        <label class="tiny dim">custo <input type="text" class="w100" data-bind="skills.${i}.mp" value="${esc(s.mp || '')}" placeholder="MP"></label>
        ${isMaster() ? `<label class="tiny dim" title="Única/assinatura: não passa por herança na Catedral das Sombras"><input type="checkbox" data-bind="skills.${i}.unique" ${s.unique ? 'checked' : ''}> única</label>` : ''}` : ''}
      <button class="btn ghost ico" data-act="skill-del" data-arg="${i}" data-owner="${esc(owner)}" title="Remover" aria-label="Remover ${esc(s.name)}">×</button></div>` : ''}</div>`;
}
const tierTag = s => (s.tier ? `<span class="tag ye tier" title="${s.tierInferred ? 'Tier deduzido pelo padrão da família' : 'Tier da habilidade'}">T${esc(s.tier)}${s.tierInferred ? '?' : ''}</span>` : '<span class="tag mut tier" title="Sem tier definido">T—</span>');
function ownerObj(o) {
  if (!o || o === 'char') return activeChar();
  if (/^comp:/.test(o) && !isMaster()) { toast('Só o mestre edita o compêndio.', 'bad'); return null; }
  return findDemon(String(o).replace(/^(demon|comp):/, ''));
}
function skillOwner(el) { return ownerObj(el.dataset.owner); }
ACT['skill-del'] = el => { const o = skillOwner(el); if (!o) return; const s = o.skills[+el.dataset.arg]; o.skills.splice(+el.dataset.arg, 1); saveState(); toast(`${s.name} removida.`); refresh(); };
ACT['skill-tdc'] = el => { const c = activeChar(); c.skills[+el.dataset.arg].tdcBonus = tdcBonusClamp(el.value); saveState(); refresh(); }; // máx. +2 (rules/combat.js)
ACT['skill-browse'] = () => { UI.addTo = 'char'; go('skills'); };
ACT['skill-custom'] = () => openSkillEditor('char');
function openSkillEditor(owner) {
  UI.skillEditOwner = owner;
  openModal(`<h2>HABILIDADE PRÓPRIA</h2>
    <div class="grid g2" style="gap:8px">
      <label class="f"><span>NOME</span><input type="text" id="sk-name"></label>
      <label class="f"><span>CATEGORIA</span><select id="sk-cat">${['Física', 'Mágica', 'Efeito', 'Suporte', 'Passiva', 'Automática'].map(x => opt(x, 'Mágica')).join('')}</select></label>
      <label class="f"><span>ELEMENTO</span><select id="sk-el">${AFFS.map(a => opt(a, 'Fogo')).join('')}</select></label>
      <label class="f"><span>TIER</span><select id="sk-tier">${[1, 2, 3, 4, 5, 6].map(t => opt(t, 1)).join('')}</select></label>
      <label class="f"><span>MP</span><input type="text" id="sk-mp"></label><label class="f"><span>HP</span><input type="text" id="sk-hp"></label>
      <label class="f"><span>TdC</span><input type="number" id="sk-tdc" value="0" min="-5" max="5"></label>
      <label class="f"><span>FÓRMULA (ex.: 2d8 + MAG + Fogo)</span><input type="text" id="sk-f"></label></div>
    <label class="f"><span>DESCRIÇÃO</span><textarea id="sk-desc"></textarea></label>
    <div class="row"><button class="btn grn" data-act="skill-custom-ok">ADICIONAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
}
ACT['skill-custom-ok'] = () => {
  const g = id => document.getElementById(id).value.trim();
  if (!g('sk-name')) { toast('Dê um nome à habilidade.', 'bad'); return; }
  const s = { name: g('sk-name'), category: g('sk-cat'), element: g('sk-el'), tier: num(g('sk-tier')), mp: g('sk-mp'), hp: g('sk-hp'), tdc: num(g('sk-tdc')), formula: g('sk-f'), desc: g('sk-desc'), custom: true };
  if (/^Cura$/.test(s.element)) s.heal = true;
  s.slot = slotOfSkill(s);
  const o = ownerObj(UI.skillEditOwner); if (!o) return;
  o.skills.push(s); closeModal(); saveState(); toast(`${s.name} adicionada.`, 'ok'); refresh();
};

// ── Equipamento e COMP ──
function sheetEquip(c) {
  const d = derived(c);
  const n = equipCount(c);
  const eq = c.equip.map((e, i) => `<tr class="${e.equipped ? '' : 'stored'}"><td><label class="row" style="gap:4px"><input type="checkbox" ${e.equipped ? 'checked' : ''} ${equipSlot(e) ? '' : 'disabled'} data-act-change="eq-toggle" data-arg="${i}" title="${equipSlot(e) ? 'Em efeito (equipado)' : 'Este tipo de item não fica equipado'}"> ${esc(e.n)}</label><div class="tiny dim">${esc(e.t || '')}${equipSlot(e) ? '' : ' · guardado'}${e.d ? ' · ' + esc(e.d) : ''}</div></td>
      <td class="tiny">${e.dmg ? `<button class="btn ghost" data-act="weapon-use" data-arg="${i}" title="Acerto + dano">⚔ ${esc(e.dmg)}</button>` : ''}${e.def ? ` DEF+${e.def}` : ''}${e.esq ? ` ESQ${sign(e.esq)}` : ''}${e.armor ? ` RD ${esc(e.armor)}` : ''}</td>
      <td>${e.dur ? `<input type="number" class="w40" min="0" value="${num(e.curDur, e.dur)}" data-act-change="eq-dur" data-arg="${i}">/${e.dur}` : '—'}</td>
      <td><button class="btn ghost ico" data-act="eq-del" data-arg="${i}" aria-label="Remover">×</button></td></tr>`).join('');
  const inv = c.inventory.map((it, i) => `<tr><td>${esc(it.n)}${num(it.qty, 1) > 1 ? ` <span class="tag ye" title="Quantidade">×${num(it.qty, 1)}</span>` : ''}<div class="tiny dim">${esc(it.d || '')}</div></td><td><input type="number" class="w40" min="0" value="${num(it.qty, 1)}" data-act-change="inv-qty" data-arg="${i}"></td>
      <td><input type="number" class="w40" min="1" max="7" value="${num(it.size, 1)}" data-act-change="inv-size" data-arg="${i}"></td><td><button class="btn ghost ico" data-act="inv-del" data-arg="${i}" aria-label="Remover">×</button></td></tr>`).join('');
  const cats = [...new Set(dbItems().map(i => i.t))];
  return `<div class="grid g2">
    <div class="win rivet"><h2>EQUIPAMENTO</h2>
      <p class="small" style="margin:0 0 6px">Em efeito: ${Object.keys(EQUIP_LIMITS).map(k => `${EQUIP_SLOT_NAMES[k]} <b class="${n[k] > EQUIP_LIMITS[k] ? 'rd' : 'ye'}">${n[k]}/${EQUIP_LIMITS[k]}</b>`).join(' · ')}</p>
      <table class="t"><thead><tr><th>ITEM</th><th>EFEITO</th><th>DURAB.</th><th></th></tr></thead><tbody>${eq || '<tr><td colspan="4" class="mut">Nada equipado.</td></tr>'}</tbody></table>
      <div class="row" style="margin-top:8px"><select id="eq-pick">${cats.map(t => `<optgroup label="${esc(t)}">${dbItems().filter(i => i.t === t).map(i => opt(i.n)).join('')}</optgroup>`).join('')}</select>
        <button class="btn" data-act="eq-add">+ EQUIPAMENTO</button><button class="btn ghost" data-act="inv-add-pick">+ AO COMP</button></div>
      <p class="tiny dim">Ficam em efeito ao mesmo tempo no máximo 2 armas (escudo conta como arma), 1 armadura e 2 acessórios. Desmarcar guarda o item no COMP (ocupa memória). Ao defender com DEF, o dano absorvido sai da durabilidade.</p></div>
    <div class="win rivet"><h2>INVENTÁRIO DE DADOS <span class="${d.memUsed > compMem(c) ? 'rd' : 'dim'} tiny">${d.memUsed}/${compMem(c)}</span></h2>
      <div class="bar" style="margin-bottom:8px"><b style="width:${barPct(d.memUsed, compMem(c))}%;background:linear-gradient(90deg,#9ff6ff,#3c6bff)"></b></div>
      <table class="t"><thead><tr><th>ITEM</th><th>QTD</th><th>ESPAÇO</th><th></th></tr></thead><tbody>${inv || '<tr><td colspan="4" class="mut">Memória vazia.</td></tr>'}</tbody></table>
      <div class="row" style="margin-top:8px"><input type="text" id="inv-new" placeholder="Novo item"><button class="btn" data-act="inv-add">+ ITEM</button>
        ${c.comp ? `<label class="tiny dim">memória <input type="number" class="w40" min="1" data-bind="comp.memory" value="${compMem(c)}"></label>` : ''}</div>
      <p class="tiny dim">Cada objeto ocupa de 1 a 7 espaços pelo tamanho e massa (máx. 50 kg e 3 m). Os espaços dos itens do livro são sugestões: ajuste com o mestre.</p></div></div>
    ${compDevWin(c)}
    <div class="grid g2"><div class="win rivet"><h2>APLICATIVOS DO COMP</h2>
      ${c.comp ? COMP_APPS.map(a => `<label class="row" style="gap:6px;align-items:flex-start"><input type="checkbox" ${compApps(c).includes(a.n) ? 'checked' : ''} data-act-change="app-toggle" data-arg="${esc(a.n)}"><span>${esc(a.n)}${a.std ? ' <span class="tag gr">PADRÃO</span>' : ''}<br><span class="tiny dim">${esc(a.d)}</span></span></label>`).join('') : '<p class="mut small">Sem COMP: nenhum aplicativo.</p>'}</div>
    <div class="win rivet"><h2>BLOCO DE NOTAS</h2>${c.comp ? `<textarea data-bind="comp.notes" data-norender rows="6">${esc(c.comp.notes)}</textarea>` : '<p class="mut small">Sem COMP.</p>'}
      <h2 style="margin-top:10px">E-MAIL</h2>
      ${c.mail.slice().reverse().map((m, j) => `<div class="skill"><div class="hd"><span class="nm">${esc(m.to || '—')}</span><span class="tiny dim">${new Date(m.t).toLocaleString('pt-BR')}</span><span class="grow"></span><button class="btn ghost ico" data-act="mail-del" data-arg="${c.mail.length - 1 - j}" aria-label="Apagar">×</button></div><div class="ds pre">${esc(m.body)}</div></div>`).join('')}
      <div class="row"><input type="text" id="mail-to" placeholder="Para (ID do COMP)"></div><textarea id="mail-body" placeholder="Mensagem"></textarea>
      <button class="btn" data-act="mail-send">ENVIAR</button></div></div>`;
}
const itemByName = n => dbItems().find(i => i.n === n);
// cabe mais um deste tipo em efeito? (2 armas, 1 armadura, 2 acessórios)
function equipRoom(c, e) { const k = equipSlot(e); if (!k) return { ok: false, why: `${e.n} não é arma, armadura nem acessório: fica guardado no COMP.` }; const n = equipCount(c)[k]; return n < EQUIP_LIMITS[k] ? { ok: true } : { ok: false, why: `Limite de ${EQUIP_SLOT_NAMES[k].toLowerCase()} em efeito: ${EQUIP_LIMITS[k]}. Desequipe outro antes; ${e.n} fica guardado no COMP.` }; }
ACT['eq-add'] = () => {
  const c = activeChar(); const it = itemByName(document.getElementById('eq-pick').value); if (!it) return;
  const room = equipRoom(c, it); c.equip.push({ ...deep(it), equipped: room.ok, curDur: it.dur }); if (!room.ok) toast(room.why, 'info'); saveState(); refresh();
};
ACT['inv-add-pick'] = () => { const c = activeChar(); const it = itemByName(document.getElementById('eq-pick').value); if (!it) return; invAdd(c, { n: it.n, d: [it.dmg, it.d].filter(Boolean).join(' · '), qty: 1, size: it.size || 1 }); saveState(); refresh(); };
ACT['eq-toggle'] = el => {
  const c = activeChar(); const e = c.equip[+el.dataset.arg];
  if (el.checked) { const room = equipRoom(c, e); if (!room.ok) { el.checked = false; toast(room.why, 'bad'); return; } }
  e.equipped = el.checked; saveState(); refresh();
};
ACT['eq-dur'] = el => { const c = activeChar(); c.equip[+el.dataset.arg].curDur = num(el.value); saveState(); };
ACT['eq-del'] = el => { const c = activeChar(); c.equip.splice(+el.dataset.arg, 1); saveState(); refresh(); };
ACT['eq-dmg'] = el => { const c = activeChar(); const e = c.equip[+el.dataset.arg]; rollDamage(c, e.dmg, e.n); };
ACT['inv-add'] = () => { const c = activeChar(); const n = document.getElementById('inv-new').value.trim(); if (!n) return; invAdd(c, { n, qty: 1, size: 1 }); saveState(); refresh(); };
// item repetido no inventário: soma na quantidade em vez de abrir outra linha
const invKey = n => fold(String(n || '').trim());
function invAdd(c, it) {
  const ex = c.inventory.find(x => invKey(x.n) === invKey(it.n));
  if (ex) { ex.qty = num(ex.qty, 1) + num(it.qty, 1); if (!ex.d && it.d) ex.d = it.d; toast(`${ex.n}: agora ×${ex.qty}.`, 'ok'); }
  else c.inventory.push(it);
}
function invMerge(list) {
  const out = []; (list || []).forEach(it => { if (!it || typeof it !== 'object') return; const ex = out.find(x => invKey(x.n) === invKey(it.n)); if (ex) ex.qty = num(ex.qty, 1) + num(it.qty, 1); else out.push(it); });
  return out;
}
ACT['inv-qty'] = el => { const c = activeChar(); c.inventory[+el.dataset.arg].qty = num(el.value); saveState(); refresh(); };
ACT['inv-size'] = el => { const c = activeChar(); c.inventory[+el.dataset.arg].size = clamp(num(el.value, 1), 1, 7); saveState(); refresh(); };
ACT['inv-del'] = el => { const c = activeChar(); c.inventory.splice(+el.dataset.arg, 1); saveState(); refresh(); };
ACT['app-toggle'] = el => { const c = activeChar(); if (!c.comp) return; const n = el.dataset.arg; c.comp.apps = el.checked ? [...new Set([...c.comp.apps, n])] : c.comp.apps.filter(x => x !== n); saveState(); refresh(); };
// ── o aparelho COMP: nome, trocar, largar (fica solto no mundo) e pegar um solto; apps, memória, notas e registro vão junto ──
function compDevWin(c) {
  const loose = S.looseComps; const others = S.chars.filter(x => x.id !== c.id && x.comp);
  const regN = c.comp?.reg.length || 0;
  return `<div class="win rivet"><h2>APARELHO COMP</h2>
    ${c.comp ? `<div class="row"><label class="f grow"><span>NOME DO COMP</span><input type="text" data-bind="comp.name" value="${esc(c.comp.name)}" placeholder="${esc(compName(c))}" data-norender></label></div>
      <p class="small">${compApps(c).length} aplicativo(s) · memória ${compMem(c)}${hasCompendiumApp(c) ? ` · <b class="ye">${regN}</b> demônio(s) registrado(s) no Compêndio <button class="btn ghost" data-act="go-fuse">ABRIR NA CATEDRAL</button>` : ''}</p>
      <div class="row"><button class="btn red" data-act="comp-drop">LARGAR / PERDER O COMP</button>${S.chars.length > 1 ? `<select id="comp-give-to" aria-label="Personagem que recebe">${S.chars.filter(x => x.id !== c.id).map(x => opt(x.id, '', x.name + (x.comp ? ' (já tem COMP: troca)' : ''))).join('')}</select><button class="btn ghost" data-act="comp-give">${others.length ? 'PASSAR / TROCAR' : 'PASSAR'}</button>` : ''}</div>
      <p class="tiny dim">Aplicativos, memória, bloco de notas e o registro do Compêndio de Demônios são do aparelho: se o personagem perde o COMP, perde tudo isso junto; quem pegar o aparelho fica com tudo.</p>`
    : `<p class="small or">${esc(c.name)} está sem COMP.</p>
      ${loose.length ? `<div class="row"><select id="comp-take" aria-label="COMP solto">${loose.map(p => opt(p.id, '', `${p.name} (${p.apps.length} apps, ${p.reg.length} registrados)`)).join('')}</select><button class="btn grn" data-act="comp-take">PEGAR ESTE COMP</button></div>` : ''}
      <div class="row" style="margin-top:6px"><button class="btn" data-act="compdev-new">+ COMP NOVO</button></div>`}
    ${loose.length && c.comp ? `<p class="tiny dim">COMPs soltos no mundo: ${loose.map(p => esc(p.name)).join(', ')}.</p>` : ''}</div>`;
}
ACT['go-fuse'] = () => { UI.sub.demons = 'fuse'; go('demons'); };
ACT['comp-drop'] = () => {
  const c = activeChar(); if (!c?.comp) return;
  askConfirm(`${c.name} larga o ${compName(c)}? Aplicativos, memória, notas e o registro de demônios ficam no aparelho, que fica solto (outro personagem pode pegar).`, 'LARGAR', () => {
    c.comp.name = compName(c); S.looseComps.push(c.comp); logLine(`${L_nm(c.name)} perdeu o ${esc(c.comp.name)}.`); c.comp = null; saveState(); refresh();
  });
};
ACT['comp-take'] = () => {
  const c = activeChar(); const id = document.getElementById('comp-take')?.value; const i = S.looseComps.findIndex(p => p.id === id); if (!c || c.comp || i < 0) return;
  c.comp = S.looseComps.splice(i, 1)[0]; logLine(`${L_nm(c.name)} pegou o ${esc(compName(c))}.`); saveState(); refresh();
};
ACT['compdev-new'] = () => { const c = activeChar(); if (!c || c.comp) return; c.comp = newCompDev(c.name); saveState(); refresh(); };
ACT['comp-give'] = () => {
  const c = activeChar(); const o = S.chars.find(x => x.id === document.getElementById('comp-give-to')?.value); if (!c?.comp || !o) return;
  askConfirm(o.comp ? `Trocar de COMP com ${o.name}? Cada um fica com o aparelho do outro, com tudo dentro.` : `Passar o ${compName(c)} para ${o.name}, com tudo dentro?`, o.comp ? 'TROCAR' : 'PASSAR', () => {
    c.comp.name = compName(c); if (o.comp) o.comp.name = compName(o); const mine = c.comp; c.comp = o.comp || null; o.comp = mine; logLine(`${esc(mine.name)}: de ${L_nm(c.name)} para ${L_nm(o.name)}.`); saveState(); refresh();
  });
};
ACT['mail-send'] = () => {
  const c = activeChar(); const to = document.getElementById('mail-to').value.trim(), body = document.getElementById('mail-body').value.trim();
  if (!body) return; c.mail.push({ t: Date.now(), to, body }); saveState(); logLine(`${L_c('Telecomunicador')}: mensagem enviada${to ? ' para ' + L_nm(to) : ''}.`); refresh();
};
ACT['mail-del'] = el => { const c = activeChar(); c.mail.splice(+el.dataset.arg, 1); saveState(); refresh(); };

// ── Perfil ──
// foto e token da forma transformada (só Atma Avatar)
const atmaImgHTML = c => (lineageOf(c).atma ? `<h3>FORMA ATMA (TRANSFORMADO)</h3><div class="grid g2 imgrow">`
  + imgPicker('char:' + c.id, 'atmaPortrait', 'Foto Atma') + imgPicker('char:' + c.id, 'atmaToken', 'Token Atma') + '</div>' : '');
const vantCardOf = (c, v, act, extra) => vantCard(v, c.vantagens.includes(v.name), act, { off: !vantFits(c, v), extra });
function sheetNotes(c) {
  const A = archetypeOf(c); const peso = A.vantagens.filter(v => c.vantagens.includes(v.name)).reduce((s, v) => s + v.peso, 0);
  const extra = c.vantagens.filter(n => !A.vantagens.some(v => v.name === n));
  return `<div class="grid g2"><div class="win rivet"><h2>PERFIL</h2>
      <div class="grid g2" style="gap:8px">
        <label class="f"><span>JOGADOR</span><input type="text" data-bind="player" value="${esc(c.player)}"></label>
        <label class="f"><span>LINHAGEM</span><select data-bind="lineage" data-after="lineage-changed">${LINEAGES.map(l => opt(l.n, c.lineage)).join('')}</select></label>
        <label class="f"><span>ARQUÉTIPO</span><select data-bind="archetype">${MT_BOOK.archetypes.map(a => opt(a.name, c.archetype)).join('')}</select></label>
        <label class="f"><span>LAW — CHAOS</span><select data-bind="alignLC">${ALIGN_LC.map(a => opt(a, c.alignLC)).join('')}</select></label>
        <label class="f"><span>LIGHT — DARK</span><select data-bind="alignLD">${ALIGN_LD.map(a => opt(a, c.alignLD)).join('')}</select></label>
        <label class="f"><span>SEXO</span><input type="text" data-bind="sexo" value="${esc(c.sexo)}" data-norender></label>
        <label class="f"><span>ARCANA</span><span class="row nowrap arcin">${arcanaMini(c.arcana)}<input type="text" data-bind="arcana"
          value="${esc(c.arcana)}" list="arc-list">${arcanaDatalist()}</span></label>
        <label class="f"><span>PESO (kg)</span><input type="text" data-bind="peso" value="${esc(c.peso)}" data-norender></label>
        <label class="f"><span>ALTURA (cm)</span><input type="text" data-bind="altura" value="${esc(c.altura)}" data-norender></label></div>
      <div class="grid g2" style="gap:8px">
        <label class="f"><span>TRAÇOS DE PERSONALIDADE</span><textarea data-bind="tracos" data-norender rows="3">${esc(c.tracos)}</textarea></label>
        <label class="f"><span>ANTECEDENTE</span><textarea data-bind="antecedente" data-norender rows="3">${esc(c.antecedente)}</textarea></label>
        <label class="f"><span>VÍNCULOS</span><textarea data-bind="vinculos" data-norender rows="3">${esc(c.vinculos)}</textarea></label>
        <label class="f"><span>IDEAIS</span><textarea data-bind="ideais" data-norender rows="3">${esc(c.ideais)}</textarea></label></div>
      <label class="f"><span>APARÊNCIA</span><textarea data-bind="appearance" data-norender>${esc(c.appearance)}</textarea></label>
      <label class="f"><span>HISTÓRIA</span><textarea data-bind="story" data-norender rows="6">${esc(c.story)}</textarea></label>
      <label class="f"><span>ANOTAÇÕES</span><textarea data-bind="notes" data-norender rows="4">${esc(c.notes)}</textarea></label></div>
    <div><div class="win rivet"><h2>FOTO E TOKEN</h2><div class="grid g2 imgrow">${imgPicker('char:' + c.id, 'portrait', 'Foto')}${imgPicker('char:' + c.id, 'token', 'Token')}</div>
      ${atmaImgHTML(c)}
      <p class="tiny dim">A foto aparece no perfil; o token (recortado em quadrado) aparece no grupo e serve para levar a mesas virtuais.</p></div>
    <div class="win rivet"><h2>PODER ÚNICO</h2>
      <div class="grid g2" style="gap:8px"><label class="f"><span>NOME</span><input type="text" data-bind="poder.name" value="${esc(c.poder.name)}"></label>
      <label class="f"><span>CATEGORIA</span><select data-bind="poder.cat">${['Ultimates', 'Conjunto de Vantagens', 'Evolutivos', 'Complexos'].map(x => opt(x, c.poder.cat)).join('')}</select></label></div>
      <label class="f"><span>DESCRIÇÃO</span><textarea data-bind="poder.text" data-norender rows="5">${esc(c.poder.text)}</textarea></label>
      ${puSheetHTML(c)}
      <p class="tiny dim">A evolução do Poder Único é decidida em segredo pelo mestre.</p></div>
    <div class="win rivet"><h2>VANTAGENS DO ${esc(A.name.toUpperCase())} <span class="tiny ${peso > vantPesoMax(c) ? 'rd' : 'dim'}">peso ${peso}/${vantPesoMax(c)}</span></h2>
      <div class="vlist">${A.vantagens.map(v => vantCardOf(c, v, 'vant-toggle', vantChoiceHTML(c, v.name))).join('')}</div>
      ${extra.length ? `<p class="small">De outros arquétipos: ${extra.map(n => `${esc(n)} ${vantChoiceHTML(c, n)}`).join('')}</p>` : ''}
      <p class="tiny dim">Nos níveis 10 e 20 escolha mais uma vantagem de qualquer arquétipo (a subida de nível já oferece a escolha).</p></div></div></div>`;
}
// marcar: confere o peso, pede a escolha e aplica; desmarcar desfaz o que a vantagem somou
ACT['vant-toggle'] = el => {
  const c = activeChar(); const n = el.dataset.arg; const v = vantDef(n);
  if (!el.checked) { vantRemove(c, n); saveState(); refresh(); return; }
  if (v && !vantFits(c, v)) { toast(`Passa do peso: ${vantPeso(c)} + ${v.peso} > ${vantPesoMax(c)}.`, 'bad'); refresh(); return; }
  vantAcquire(c, n);
};
ACT['lineage-changed'] = () => { const c = activeChar(); const mx = magnMaxOf(c); if (mx !== null) { c.magn.max = mx; if (!c.magn.cur) c.magn.cur = mx; } };
