// ═══ BACKUP AUTOMÁTICO: uma cópia por dia, guarda os últimos 7, no IndexedDB (não ocupa o espaço das fichas) ═══
// A cópia é o mesmo texto que vai para o localStorage (imagens grandes como "idb:chave", que continuam no banco de
// imagens); a faxina das imagens (imgGC) não apaga as que um backup ainda usa. Restaurar guarda antes uma cópia
// "antes de restaurar", para dar para voltar atrás.
const BK_DB = 'megaten-backups', BK_STORE = 'bk', BK_KEEP = 7, BK_UNDO = 'antes-de-restaurar';
const BK = { db: null, ready: false, list: [], refs: new Set(), last: '' };
const bkDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const bkRefs = txt => [...String(txt).matchAll(/"idb:([a-z0-9]+)"/g)].map(m => m[1]);
function bkOpen() {
  return new Promise(res => {
    const end = () => { BK.ready = true; res(); }; setTimeout(end, 4000);
    try {
      const rq = indexedDB.open(BK_DB, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore(BK_STORE);
      rq.onerror = end;
      rq.onsuccess = () => { BK.db = rq.result; bkReload().then(end, end); };
    } catch (e) { end(); }
  });
}
// lista (sem o texto) e as imagens que os backups usam
function bkReload() {
  return new Promise(res => {
    if (!BK.db) { res(); return; }
    const out = []; const refs = new Set();
    try {
      const cur = BK.db.transaction(BK_STORE, 'readonly').objectStore(BK_STORE).openCursor();
      cur.onsuccess = () => { const c = cur.result;
        if (c) { const v = c.value; out.push({ k: c.key, t: v.t, n: v.n, names: v.names, size: v.json.length });
          bkRefs(v.json).forEach(r => refs.add(r)); c.continue(); return; }
        BK.list = out.sort((a, b) => b.t - a.t); BK.refs = refs; res(); };
      cur.onerror = () => res();
    } catch (e) { res(); }
  });
}
function bkPut(key, json) {
  return new Promise(res => {
    if (!BK.db) { res(false); return; }
    try {
      const tx = BK.db.transaction(BK_STORE, 'readwrite');
      tx.objectStore(BK_STORE).put({ t: Date.now(), json, n: S.chars.length, names: S.chars.slice(0, 6).map(c => c.name) }, key);
      tx.oncomplete = () => bkReload().then(() => res(true)); tx.onerror = tx.onabort = () => res(false);
    } catch (e) { res(false); }
  });
}
function bkGet(key) {
  return new Promise(res => {
    if (!BK.db) { res(null); return; }
    try { const rq = BK.db.transaction(BK_STORE, 'readonly').objectStore(BK_STORE).get(key);
      rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); }
    catch (e) { res(null); }
  });
}
function bkDel(keys) {
  if (!BK.db || !keys.length) return;
  try { const st = BK.db.transaction(BK_STORE, 'readwrite').objectStore(BK_STORE); keys.forEach(k => st.delete(k)); } catch (e) { /* segue */ }
}
// chamado depois de cada gravação: a primeira do dia vira o backup do dia; sobram os 7 dias mais novos
function bkAfterSave(json) {
  const day = bkDay(); if (!BK.db || BK.last === day || !S.chars.length) return;
  if (BK.list.some(b => b.k === day)) { BK.last = day; return; }
  BK.last = day;
  bkPut(day, json).then(() => {
    const days = BK.list.filter(b => /^\d{4}-/.test(b.k)).map(b => b.k).sort().reverse();
    bkDel(days.slice(BK_KEEP)); if (days.length > BK_KEEP) bkReload();
  });
}
const bkLabel = k => (k === BK_UNDO ? 'Antes da última restauração' : k === bkDay() ? 'Hoje' : k.split('-').reverse().join('/'));
function autoBackupHTML() {
  if (!BK.db) return '<div class="win rivet"><h2>BACKUP AUTOMÁTICO</h2><p class="small or">Este navegador não deixou usar o IndexedDB:'
    + ' sem backup automático. Use BAIXAR BACKUP.</p></div>';
  const rows = BK.list.map(b => `<tr><td><b>${esc(bkLabel(b.k))}</b><div class="tiny dim">${new Date(b.t).toLocaleString('pt-BR')}</div></td>
    <td class="small">${b.n} ficha(s)<div class="tiny dim">${esc((b.names || []).join(', '))}</div></td>
    <td class="nowrap"><button class="btn ghost" data-act="bk-restore" data-arg="${esc(b.k)}">RESTAURAR</button>
      <button class="btn ghost" data-act="bk-file" data-arg="${esc(b.k)}" title="Baixar este backup como arquivo">BAIXAR</button></td></tr>`).join('');
  return `<div class="win rivet"><h2>BACKUP AUTOMÁTICO</h2>
    <p class="small dim">Todo dia o COMP guarda sozinho uma cópia de tudo neste aparelho (as ${BK_KEEP} mais novas ficam).
      Apagou algo sem querer? Volte para a cópia de um dia.</p>
    ${rows ? `<div class="tscroll"><table class="t"><tbody>${rows}</tbody></table></div>`
      : '<p class="mut small">A primeira cópia sai na próxima vez que algo for salvo.</p>'}</div>`;
}
// restaurar: o mestre volta tudo; o jogador volta só as fichas e os COMPs (livro e compêndio continuam os do mestre)
ACT['bk-restore'] = el => {
  const k = el.dataset.arg; const b = BK.list.find(x => x.k === k); if (!b) return;
  const what = isMaster() ? 'tudo (fichas, livro, compêndio)' : 'as fichas e os COMPs';
  const msg = `Voltar ${what} para a cópia de ${bkLabel(k)}? O que está aqui agora vira a cópia "antes da última restauração", para dar para desfazer.`;
  askConfirm(msg, 'RESTAURAR', async () => {
    const v = await bkGet(k); if (!v) { toast('Não achei essa cópia.', 'bad'); return; }
    let data; try { data = imgResolve(JSON.parse(v.json)); } catch (e) { toast('A cópia está danificada.', 'bad'); return; }
    if (k !== BK_UNDO) await bkPut(BK_UNDO, storeStringify(S));
    bkApply(data); saveState(true); toast(`Restaurado: ${bkLabel(k)}.`, 'ok'); renderAll();
  });
};
function bkApply(data) {
  if (!isMaster()) {
    S.chars = (data.chars || []).filter(c => c && typeof c === 'object'); S.looseComps = (data.looseComps || []).map(normalizeCompDev);
    S.chars.forEach(c => { normalizeChar(c); c.demons.forEach(normalizeDemon); }); S.activeId = S.chars[0]?.id || null; return;
  }
  const keepHash = S.settings.masterHash, keepKdf = S.settings.masterKdf || null;
  S = Object.assign(freshState(), data);
  S.settings = Object.assign(freshState().settings, data.settings || {}, { masterHash: keepHash, masterKdf: keepKdf });
  S.db = S.db || {}; S.compendium = S.compendium || []; S.looseComps = (S.looseComps || []).map(normalizeCompDev);
  S.chars.forEach(c => { normalizeChar(c); c.demons.forEach(normalizeDemon); });
  S.compendium.forEach(d => compLevelSync(normalizeDemon(d))); compXNormalize(); WIZ = null; BOOK_CHAPS = null;
}
ACT['bk-file'] = async el => {
  const v = await bkGet(el.dataset.arg); if (!v) return;
  const data = imgResolve(JSON.parse(v.json));
  download(`comp-megaten-auto-${el.dataset.arg}.json`, JSON.stringify({ app: 'megaten-comp', v: 2, data }, null, 1));
};
