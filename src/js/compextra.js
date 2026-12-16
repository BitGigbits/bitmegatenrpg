// ═══ COMPÊNDIOS EXTRAS (do mestre): demônios de uma campanha ou homebrew, separados do compêndio oficial ═══
// S.compX = [{ id, name, desc, fuse, demons: [] }]. Só o mestre vê, cria e edita. Qualquer um pode importar o arquivo,
// mas para o jogador o compêndio extra fica oculto (é spoiler): um demônio dele só aparece depois de registrado
// no app Compêndio de Demônios do COMP de algum personagem (c.comp.reg). Não vai no HTML dos jogadores.
const compXBooks = () => (Array.isArray(S.compX) ? S.compX : (S.compX = []));
const compXAll = () => compXBooks().flatMap(b => b.demons);
const compXBook = d => (d ? compXBooks().find(b => b.demons.includes(d)) || null : null);
const compXById = id => compXBooks().find(b => b.id === id) || null;
// registro de qualquer compêndio (o principal ou um extra)
const compFind = id => S.compendium.find(x => x.id === id) || compXAll().find(x => x.id === id) || null;
const compHas = d => !!d && (S.compendium.includes(d) || !!compXBook(d));
function compXSeen() { const s = new Set(); S.chars.forEach(c => (c.comp?.reg || []).forEach(r => s.add(r.id))); return s; }
function compXVisible() { if (isMaster()) return compXAll(); const s = compXSeen(); return compXAll().filter(d => s.has(d.id)); }
// fusão: o mestre marca na Catedral quais extras entram
const compXFuse = () => (isMaster() ? compXBooks().filter(b => b.fuse).flatMap(b => b.demons) : []);
function compXNormalize() {
  S.compX = compXBooks().filter(b => b && typeof b === 'object' && Array.isArray(b.demons));
  S.compX.forEach(b => { b.id = b.id || 'cx-' + uid(); b.name = String(b.name || 'Compêndio extra'); b.fuse = !!b.fuse;
    b.demons = b.demons.filter(d => d && typeof d === 'object').map(d => compLevelSync(normalizeDemon(d))); });
}
// a lista onde o registro mora (para duplicar, apagar, criar)
const compListOf = d => compXBook(d)?.demons || S.compendium;
// compêndio aberto na tela: '' todos · 'main' · id de um extra
const compXCur = () => (isMaster() && compXById(UI.compBook)) || null;
function compXFilter(list) {
  const b = UI.compBook || ''; if (!b) return list;
  if (b === 'main') return list.filter(d => S.compendium.includes(d));
  const bk = compXById(b); return bk ? list.filter(d => bk.demons.includes(d)) : list;
}
const compXTag = d => { const b = compXBook(d); return b ? ` <span class="tag vi" title="Compêndio extra">${esc(b.name)}</span>` : ''; };

// barra no topo do compêndio: escolher, criar, exportar e importar
function compXBarHTML() {
  const M = isMaster(); const books = compXBooks(); const cur = compXCur();
  const imp = `<label class="btn ghost" title="Arquivo .json de um compêndio extra">IMPORTAR COMPÊNDIO EXTRA
      <input type="file" accept=".json,application/json" data-act-change="cx-import" hidden></label>`;
  const note = books.length ? `<span class="tiny dim">${books.length} extra(s) importado(s): só os registrados no COMP aparecem.</span>` : '';
  if (!M) return `<div class="row cx-bar">${imp}${note}</div>`;
  const cb = UI.compBook || '';
  const sel = `<select data-act-change="cx-pick" aria-label="Compêndio mostrado">${opt('', cb, 'Todos os compêndios')}${opt('main', cb, 'Principal (oficial)')}
    ${books.map(b => opt(b.id, cb, `Extra · ${b.name} (${b.demons.length})`)).join('')}</select>`;
  return `<div class="cx-bar"><div class="row">${sel}<button class="btn grn" data-act="cx-new">+ COMPÊNDIO EXTRA</button></div>
    <div class="row">${cur ? `<button class="btn ghost" data-act="cx-rename">RENOMEAR</button><button class="btn ghost" data-act="cx-export">EXPORTAR</button>
      <button class="btn ghost red" data-act="cx-del">APAGAR</button>` : ''}${imp}</div>
    ${books.length ? `<div class="row tiny">Copiar o selecionado para <select id="cx-to" aria-label="Compêndio de destino">${opt('main', '', 'Principal')}
      ${books.map(b => opt(b.id, cur?.id || '', b.name)).join('')}</select><button class="btn ghost" data-act="cx-copy">COPIAR</button></div>` : ''}
    ${cur ? '<p class="tiny dim">+ NOVO e + DO MODELO criam neste compêndio extra. Os jogadores não veem até registrarem um demônio dele.</p>' : ''}</div>`;
}
ACT['cx-pick'] = el => { UI.compBook = el.value; UI.compSel = null; refresh(); };
const cxGuard = () => { if (isMaster()) return true; toast('Só o mestre mexe nos compêndios extras.', 'bad'); return false; };
function cxNameModal(title, val, act) {
  openModal(`<h2>${title}</h2><label class="f"><span>NOME</span>
    <input type="text" id="cx-n" class="full" value="${esc(val)}" placeholder="Campanha, homebrew…"></label>
    <div class="row"><button class="btn grn" data-act="${act}">SALVAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
}
ACT['cx-new'] = () => { if (cxGuard()) cxNameModal('NOVO COMPÊNDIO EXTRA', '', 'cx-new-ok'); };
ACT['cx-new-ok'] = () => {
  if (!cxGuard()) return; const name = document.getElementById('cx-n').value.trim() || 'Compêndio extra';
  const b = { id: 'cx-' + uid(), name, desc: '', fuse: false, demons: [] }; compXBooks().push(b); UI.compBook = b.id;
  closeModal(); saveState(); toast(`Compêndio extra ${name} criado.`, 'ok'); refresh();
};
ACT['cx-rename'] = () => { const b = compXCur(); if (b && cxGuard()) cxNameModal('RENOMEAR COMPÊNDIO EXTRA', b.name, 'cx-rename-ok'); };
ACT['cx-rename-ok'] = () => {
  const b = compXCur(); if (!b || !cxGuard()) return;
  b.name = document.getElementById('cx-n').value.trim() || b.name; closeModal(); saveState(); refresh();
};
ACT['cx-del'] = () => {
  const b = compXCur(); if (!b || !cxGuard()) return;
  const msg = `Apagar o compêndio extra ${b.name} (${b.demons.length} demônios)? Os já contratados continuam com os jogadores.`
    + ' Exporte antes se quiser guardar.';
  askConfirm(msg, 'APAGAR', () => {
    S.compX = compXBooks().filter(x => x !== b); UI.compBook = ''; saveState(); refresh(); });
};
ACT['cx-export'] = () => {
  const b = compXCur(); if (!b || !cxGuard()) return;
  download(`compendio-${fileSafe(b.name)}-${stamp()}.json`, JSON.stringify({ app: 'megaten-comp', v: 2, compX: b }, null, 1));
};
ACT['cx-copy'] = () => {
  if (!cxGuard()) return; const d = compFind(UI.compSel); const to = document.getElementById('cx-to')?.value;
  if (!d) { toast('Selecione um demônio na lista.', 'info'); return; }
  const list = to === 'main' ? S.compendium : compXById(to)?.demons; if (!list) return;
  const x = normalizeDemon(deep(d)); x.id = uid(); delete x.seedName; delete x.copyOf; list.push(compLevelSync(x));
  UI.compSel = x.id; saveState(); refresh();
  toast(`${d.name} copiado para ${to === 'main' ? 'o Principal' : compXById(to).name}.`, 'ok');
};
// importar (mestre e jogador): mesmo id troca o que havia; senão entra como novo
ACT['cx-import'] = el => {
  const f = el.files[0]; if (!f) return; const rd = new FileReader();
  rd.onload = () => { let j; try { j = JSON.parse(rd.result); } catch (e) { toast('Arquivo inválido (não é JSON).', 'bad'); return; } importCompX(j); };
  rd.readAsText(f); el.value = '';
};
function importCompX(j) {
  const b = j?.app === 'megaten-comp' ? j.compX : null;
  if (!b || typeof b !== 'object' || !Array.isArray(b.demons)) { toast('Este arquivo não é um compêndio extra do COMP.', 'bad'); return; }
  const nb = deep(b); const old = compXById(nb.id);
  const go = () => {
    if (old) Object.assign(old, nb); else compXBooks().push(nb);
    compXNormalize(); saveState(); toast(`Compêndio extra ${nb.name} importado (${nb.demons.length} demônios).`, 'ok'); refresh();
  };
  if (old) askConfirm(`Já existe o compêndio extra ${old.name} aqui. Trocar pelo do arquivo?`, 'TROCAR', go, false); else go();
}
// Catedral: caixa do mestre para incluir os extras na fusão
function compXFuseHTML() {
  if (!isMaster() || !compXBooks().length) return '';
  return `<div class="cx-fuse">${compXBooks().map(b => `<label class="row tiny"><input type="checkbox" data-act-change="cx-fuse" data-arg="${esc(b.id)}"
    ${b.fuse ? 'checked' : ''}> Incluir o compêndio extra <b>${esc(b.name)}</b> na fusão (${b.demons.length})</label>`).join('')}</div>`;
}
ACT['cx-fuse'] = el => { const b = compXById(el.dataset.arg); if (!b || !cxGuard()) return; b.fuse = el.checked; saveState(); refresh(); };
