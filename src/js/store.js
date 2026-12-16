// ═══ Armazenamento: ficha no localStorage, imagens grandes no IndexedDB ═══
// A tela trabalha com as imagens na memória (data URL), como sempre. Só a gravação muda:
// · imagem grande → vai para o IndexedDB com uma chave tirada do próprio conteúdo; no localStorage fica só "idb:chave";
// · a troca só acontece depois que o IndexedDB confirmou a gravação (até lá a imagem continua dentro do JSON): nada se perde;
// · sem IndexedDB (navegador que não deixa), tudo fica no localStorage, como antes.
// Backup (.json) e HTML dos jogadores usam o estado da memória: levam as imagens inteiras.

const IMG_MIN = 2048; // data URL menor que isso fica no próprio JSON
const IMG_DB = 'megaten-imagens', IMG_STORE = 'img';
const IMG = { db: null, cache: new Map(), keyOf: new Map(), pending: new Set(), late: false, failed: false };
// limite do localStorage: ~5 milhões de caracteres por origem (todos os HTML abertos do disco dividem o mesmo)
const STORE_QUOTA = 5000000;
const STORE_WARN = 0.8;

// chave pelo conteúdo: dois FNV-1a de 32 bits + tamanho (a mesma imagem sempre dá a mesma chave)
function imgKey(s) {
  let a = 0x811c9dc5, b = 0x9e3779b1;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b ^ c, 2246822519) >>> 0;
  }
  return a.toString(36) + b.toString(36) + s.length.toString(36);
}
const isBigImg = v => typeof v === 'string' && v.length >= IMG_MIN && v.startsWith('data:image/');

// abre o banco e já lê todas as imagens para a memória (a tela desenha sem esperar)
function imgStoreOpen(timeout = 4000) {
  return new Promise(res => {
    let done = false;
    const end = ok => { if (!done) { done = true; res(ok); } };
    setTimeout(() => { IMG.late = true; end(false); }, timeout);
    try {
      const rq = indexedDB.open(IMG_DB, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore(IMG_STORE);
      rq.onerror = () => end(false);
      rq.onsuccess = () => imgReadAll(rq.result, end);
    } catch (e) { end(false); }
  });
}
function imgReadAll(db, end) {
  try {
    const cur = db.transaction(IMG_STORE, 'readonly').objectStore(IMG_STORE).openCursor();
    cur.onerror = () => end(false);
    cur.onsuccess = () => {
      const c = cur.result;
      if (c) { IMG.cache.set(c.key, c.value); IMG.keyOf.set(c.value, c.key); c.continue(); return; }
      IMG.db = db;
      // chegou depois do tempo: a tela já abriu sem as imagens; completa agora
      if (IMG.late && typeof S !== 'undefined' && S) { imgResolve(S); renderAll(); }
      end(true);
    };
  } catch (e) { end(false); }
}
// "idb:chave" → imagem (na memória). Chave que não existe continua como está: a próxima gravação não a apaga.
function imgResolve(o) {
  if (!o || typeof o !== 'object' || !IMG.cache.size) return o;
  const keys = Array.isArray(o) ? o.keys() : Object.keys(o);
  for (const k of keys) {
    const v = o[k];
    if (typeof v === 'string') { if (v.startsWith('idb:') && IMG.cache.has(v.slice(4))) o[k] = IMG.cache.get(v.slice(4)); }
    else if (v && typeof v === 'object') imgResolve(v);
  }
  return o;
}
// JSON para o localStorage: imagem grande já guardada no IndexedDB vira "idb:chave"; a nova é mandada para lá
function storeStringify(obj) {
  if (!IMG.db) return JSON.stringify(obj);
  return JSON.stringify(obj, (k, v) => {
    if (!isBigImg(v)) return v;
    let key = IMG.keyOf.get(v);
    if (!key) { key = imgKey(v); IMG.keyOf.set(v, key); }
    if (IMG.cache.has(key)) return 'idb:' + key;
    imgPut(key, v);
    return v;
  });
}
function imgPut(key, v) {
  if (IMG.pending.has(key) || !IMG.db) return;
  IMG.pending.add(key);
  try {
    const tx = IMG.db.transaction(IMG_STORE, 'readwrite');
    tx.objectStore(IMG_STORE).put(v, key);
    tx.oncomplete = () => { IMG.pending.delete(key); IMG.cache.set(key, v); saveState(); };
    tx.onerror = tx.onabort = () => { IMG.pending.delete(key); IMG.failed = true; };
  } catch (e) { IMG.pending.delete(key); IMG.failed = true; }
}
// faxina: apaga do IndexedDB as imagens que nada mais usa (nem o estado, nem as cópias de segurança)
function imgGC() {
  if (!IMG.db || IMG.pending.size || !BK.ready) return 0;
  const used = new Set(BK.refs); // as imagens que um backup automático ainda usa ficam
  JSON.stringify(S, (k, v) => { if (isBigImg(v)) used.add(IMG.keyOf.get(v) || imgKey(v)); return v; });
  storeKeys().forEach(k => { for (const m of String(localStorage.getItem(k)).matchAll(/"idb:([a-z0-9]+)"/g)) used.add(m[1]); });
  const gone = [...IMG.cache.keys()].filter(k => !used.has(k));
  if (!gone.length) return 0;
  try {
    const st = IMG.db.transaction(IMG_STORE, 'readwrite').objectStore(IMG_STORE);
    gone.forEach(k => { st.delete(k); IMG.keyOf.delete(IMG.cache.get(k)); IMG.cache.delete(k); });
  } catch (e) { return 0; }
  return gone.length;
}

// ── quanto do armazenamento está em uso ──
function storeKeys() {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(STORE_KEY)) out.push(k); } }
  catch (e) { /* sem acesso */ }
  return out;
}
function storeUsage() {
  let total = 0, main = 0; const copies = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); const n = k.length + (localStorage.getItem(k) || '').length; total += n;
      if (k === STORE_KEY) main = n; else if (k.startsWith(STORE_KEY + '.')) copies.push({ k, n });
    }
  } catch (e) { /* sem acesso */ }
  let img = 0; IMG.cache.forEach(v => { img += v.length; });
  return { total, main, copies, pct: total / STORE_QUOTA, img, imgN: IMG.cache.size, idb: !!IMG.db };
}
// o que mais pesa (tamanho como fica gravado: imagens já no IndexedDB não contam)
function storeHeavy() {
  const size = o => storeStringify(o).length; const L = [];
  S.chars.forEach(c => L.push({ n: `Ficha: ${c.name}`, s: size(c) }));
  S.compendium.forEach(d => L.push({ n: `Compêndio: ${d.name}`, s: size(d) }));
  L.push({ n: 'Livro e banco do mestre', s: size(S.db) }, { n: 'Registro (log)', s: size(S.log) }, { n: 'Combate', s: size(S.combat) });
  return L.sort((a, b) => b.s - a.s).slice(0, 6);
}
// aviso uma vez por sessão quando passar de 80%
function storeWarnCheck() {
  const u = storeUsage(); if (u.pct < STORE_WARN || UI.storeWarned) return;
  UI.storeWarned = true;
  toast(`Armazenamento do navegador em ${Math.round(u.pct * 100)}%. Veja o que pesa em MENU → ARMAZENAMENTO.`, 'bad');
}
const kb = n => `${fmt(Math.round(n / 1024))} KB`;
function storageHTML() {
  const u = storeUsage(); const pct = Math.min(100, Math.round(u.pct * 100)); const cls = pct >= 95 ? 'rd' : pct >= 80 ? 'or' : 'gr';
  const heavy = storeHeavy().map(h => `<tr><td>${esc(h.n)}</td><td class="num">${kb(h.s)}</td></tr>`).join('');
  const copies = u.copies.reduce((s, c) => s + c.n, 0);
  return `<div class="win rivet"><h2>ARMAZENAMENTO <span class="tiny ${cls}">${pct}%</span></h2>
    <div class="bar store" title="${kb(u.total)} de ~${kb(STORE_QUOTA)}"><b class="${cls}" style="width:${pct}%"></b></div>
    <p class="small">Fichas e dados: <b class="ye">${kb(u.total)}</b> de ~${kb(STORE_QUOTA)}${copies ? ` (cópias de segurança: ${kb(copies)})` : ''}.</p>
    <p class="small">${u.idb ? `Imagens à parte (IndexedDB, sem esse limite): <b class="ye">${u.imgN}</b> · ${kb(u.img)}.`
      : '<span class="or">Este navegador não deixou usar o IndexedDB: as imagens ficam junto com as fichas e enchem mais rápido.</span>'}</p>
    ${heavy ? `<h3>O QUE MAIS PESA</h3><table class="t"><tbody>${heavy}</tbody></table>` : ''}
    <div class="row" style="margin-top:6px">${copies ? '<button class="btn ghost" data-act="store-copies-del">APAGAR CÓPIAS DE SEGURANÇA</button>' : ''}
      ${S.log.length > 50 ? '<button class="btn ghost" data-act="log-clear">LIMPAR REGISTRO</button>' : ''}</div>
    <p class="tiny dim">Todos os HTML do COMP abertos do disco neste navegador dividem este espaço.
      Imagem grande pesa mais: prefira recortes pequenos.</p></div>`;
}
const COPIES_ASK = 'Apagar as cópias de segurança automáticas (de antes de atualizar o arquivo ou de aplicar o pacote do mestre)? As fichas não mudam.';
ACT['store-copies-del'] = () => askConfirm(COPIES_ASK, 'APAGAR CÓPIAS', () => {
  storeKeys().filter(k => k !== STORE_KEY).forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* segue */ } });
  imgGC(); toast('Cópias de segurança apagadas.', 'ok'); refresh();
});
