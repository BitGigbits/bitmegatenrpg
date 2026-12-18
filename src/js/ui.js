// ═══ Interface: navegação, barra superior, grupo, registro, avisos, janelas, modo mestre e ligação dos campos ═══

const ACT = {};              // ações dos botões: data-act="nome" data-arg="..."
const SCREENS = {};          // telas: SCREENS.nome = { title, render() }
const UI = { screen: 'home', sub: {}, logOpen: true };

function go(screen, sub) {
  // nomes antigos (dados, lutar, sistema) levam para onde a tela mora agora
  const al = typeof SCREEN_ALIAS !== 'undefined' && SCREEN_ALIAS[screen]; if (al) { screen = al[0]; if (al[1]) { UI.sub[screen] = al[1]; sub = undefined; } }
  // entrar no livro sempre relê o texto do arquivo (com as edições do mestre por cima)
  if (screen === 'book' && UI.screen !== 'book') BOOK_CHAPS = null;
  // o Simulador sempre abre no LUTAR (DADOS fica na outra aba)
  if (screen === 'sim' && !al && sub === undefined && UI.screen !== 'sim') UI.sub.sim = 'lutar';
  UI.screen = screen; if (sub !== undefined) UI.sub[screen] = sub;
  renderAll(); document.getElementById('screen').focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
}
function renderAll() { applyPrefs(); renderTop(); renderNav(); renderScreen(); renderParty(); renderLog(); }
// caminho de um elemento dentro da tela (índices dos filhos), para achar o "mesmo" elemento depois de redesenhar
function nodePath(el, root) { const p = []; while (el && el !== root) { p.unshift([...el.parentNode.children].indexOf(el)); el = el.parentNode; } return p; }
function nodeAt(root, path) { let el = root; for (const i of path) { el = el?.children[i]; if (!el) return null; } return el; }
// guarda a rolagem das caixas internas (índice do livro, tabelas, listas) para que não voltem ao início a cada clique
function saveInnerScroll(root) {
  const out = []; if (!root) return out;
  root.querySelectorAll('*').forEach(n => { if (n.scrollTop > 0 || n.scrollLeft > 0) out.push({ path: nodePath(n, root), cls: n.className, top: n.scrollTop, left: n.scrollLeft }); });
  return out;
}
function restoreInnerScroll(root, saved) {
  saved.forEach(s => { const n = nodeAt(root, s.path); if (n && n.className === s.cls) { n.scrollTop = s.top; n.scrollLeft = s.left; } });
}
// imagens fora da tela só carregam quando chegam perto (e decodificam sem travar a página)
const lazyImgs = h => String(h).replace(/<img (?![^>]*\bloading=)/g, '<img loading="lazy" decoding="async" ');
function renderScreen() {
  const el = document.getElementById('screen'); const sc = SCREENS[UI.screen] || SCREENS.home;
  const same = UI.lastScreen === UI.screen; UI.lastScreen = UI.screen; const kept = same ? saveInnerScroll(el) : [];
  try { el.innerHTML = lazyImgs(sc.render()); sc.after?.(); sessionLock(); diceDock(); restoreInnerScroll(el, kept); }
  catch (e) { console.error(e); el.innerHTML = `<div class="win"><h2 class="rd">ERRO NO PROGRAMA</h2><p>${esc(e.message)}</p><p class="dim">Seus dados continuam salvos. Tente outra tela ou recarregue a página.</p></div>`; }
}
// redesenha só a tela atual mantendo a rolagem
function refresh() { if (UI.batch) return; const y = window.scrollY; renderScreen(); renderParty(); renderTop(); renderNav(); window.scrollTo(0, y); }
function applyPrefs() {
  const b = document.body.classList, st = S.settings;
  b.toggle('font-clean', st.font === 'clean'); b.toggle('size-big', st.size === 'big'); b.toggle('size-huge', st.size === 'huge');
  document.getElementById('screen-wrap').classList.toggle('scan', st.scan !== false);
}

// ── modo mestre (senha) ──
function isMaster() { try { return sessionStorage.getItem('mt-master') === S.settings.masterHash; } catch (e) { return !!UI.masterMem; } }
function setMaster(on) {
  try { if (on) sessionStorage.setItem('mt-master', S.settings.masterHash); else sessionStorage.removeItem('mt-master'); } catch (e) { UI.masterMem = on; }
}
function masterLogin(pw) {
  if (!masterCheck(pw)) return false;
  setMaster(true); logLine(`${L_ok('Acesso do mestre')} liberado.`); return true;
}
// tela de senha para o que é só do mestre
function masterGate(what = 'Esta área') {
  return `<div class="win rivet lockbox"><h2>🔒 ACESSO DO MESTRE</h2>
    <p>${esc(what)} é só do mestre. Digite a senha para liberar neste navegador até fechar a aba.</p>
    <form class="row" data-act-submit="master-login"><input type="password" id="mpw" autocomplete="current-password" placeholder="Senha do mestre" aria-label="Senha do mestre">
      <button class="btn grn" type="submit">ENTRAR</button></form></div>`;
}
ACT['master-login'] = () => {
  const i = document.getElementById('mpw'); if (!i) return;
  if (masterLogin(i.value)) { toast('Modo mestre ligado.', 'ok'); renderAll(); }
  else { i.value = ''; toast('Senha incorreta.', 'bad'); i.focus(); }
};
ACT['master-logout'] = () => { setMaster(false); toast('Modo mestre desligado.'); renderAll(); };
ACT['master-ask'] = () => {
  openModal(`<h2>🔒 ACESSO DO MESTRE</h2><p class="small">Edição do compêndio, do banco de habilidades, dos itens, dos ícones e do livro.</p>
    <form class="row" data-act-submit="master-login-modal"><input type="password" id="mpw2" autocomplete="current-password" placeholder="Senha do mestre" aria-label="Senha do mestre">
    <button class="btn grn" type="submit">ENTRAR</button><button class="btn ghost" type="button" data-act="modal-close">CANCELAR</button></form>`);
};
ACT['master-login-modal'] = () => {
  const i = document.getElementById('mpw2');
  if (masterLogin(i.value)) { closeModal(); toast('Modo mestre ligado.', 'ok'); renderAll(); } else { i.value = ''; toast('Senha incorreta.', 'bad'); }
};
// botão pequeno "editar" que só aparece para o mestre; para os outros, um cadeado que pede a senha
const masterBtn = (act, arg, label = 'EDITAR') => isMaster() ? `<button class="btn ylw" data-act="${act}" data-arg="${esc(arg ?? '')}">${label}</button>` : '';

// ── barra superior ──
function moonPhase(date = new Date()) {
  const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
  const age = (((date - ref) / 864e5) % syn + syn) % syn;
  const eighth = Math.round(age / syn * 8) % 8; // 0 nova … 4 cheia
  return { age, eighth, frac: age / syn };
}
function moonLabel(p) {
  if (p.eighth === 0) return ['LUA', 'NOVA'];
  if (p.eighth === 4) return ['LUA', 'CHEIA'];
  return ['LUA', `${p.eighth < 4 ? p.eighth : 8 - p.eighth}/8 ${p.eighth < 4 ? '▲' : '▼'}`];
}
function drawMoon(cv, p) {
  const c = cv.getContext('2d'), N = 13; cv.width = N; cv.height = N; c.clearRect(0, 0, N, N);
  const r = 6, cx = 6, cy = 6;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy > r * r + 2) continue;
    const half = Math.sqrt(Math.max(0, r * r - dy * dy)) || 1;
    const t = Math.cos(p.frac * 2 * Math.PI); // 1 nova, -1 cheia
    const edge = t * half; // limite da sombra
    const waxing = p.frac < 0.5;
    const lit = waxing ? dx > edge : dx < -edge;
    c.fillStyle = lit ? ((x + y) % 4 === 0 ? '#fff3b0' : '#fffbe6') : '#123224';
    c.fillRect(x, y, 1, 1);
  }
}
function renderTop() {
  const c = activeChar(); const p = moonPhase(); const [a, b] = moonLabel(p);
  const opts = S.chars.filter(ch => !isNpc(ch) || ch.id === S.activeId)
    .map(ch => `<option value="${esc(ch.id)}" ${ch.id === S.activeId ? 'selected' : ''}>${esc(ch.name)} · Nv ${ch.level}</option>`).join('');
  let res = '';
  if (c) {
    const d = derived(c), L = lineageOf(c);
    if (L.magn) res += `<span class="chip" title="Magnetita">MAGn <b class="vi">${fmt(c.magn.cur)}</b></span>`;
    if (L.res.some(r => r.k === 'EL')) res += `<span class="chip">ÉL <b class="lg">${fmt(c.res.EL)}/${d.elMax}</b></span>`;
    if (L.res.some(r => r.k === 'SP')) res += `<span class="chip">SP <b class="lg">${fmt(c.res.SP)}/${d.spMax}</b></span>`;
    res += `<span class="chip" title="Macca"><span class="macca">ћ</span> <b class="ye">${fmt(c.macca)}</b></span>`;
  }
  document.getElementById('topbar').innerHTML = `
    ${brandJP()}<div class="brand">COMP // OS ${APP_VERSION}<b>MEGAMI TENSEI SYSTEM</b></div>
    <div class="grow"></div>
    ${S.chars.length ? `<select class="charsel" data-act-change="pick-char" aria-label="Personagem ativo">${opts}</select>` : ''}
    <div class="chips">${res}</div>
    ${radioChip()}<button class="chip lockchip ${isMaster() ? 'on' : ''}" data-act="${isMaster() ? 'master-logout' : 'master-ask'}" title="${isMaster() ? 'Modo mestre ligado (clique para sair)' : 'Entrar como mestre'}">${isMaster() ? '🔓 MESTRE' : '🔒'}</button>
    <div class="moon" title="Fase real da lua hoje"><canvas id="mooncv"></canvas><div>${a}<br>${b}</div></div>`;
  drawMoon(document.getElementById('mooncv'), p); radioSync();
}
// título da franquia em japonês (女神転生) no alto e o pentagrama como ícone da aba
const uiAsset = k => (typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.ui?.[k]) || '';
function brandJP() {
  if (uiAsset('favicon') && !document.querySelector('link[rel=icon]')) {
    const l = document.createElement('link'); l.rel = 'icon'; l.type = 'image/png'; l.href = uiAsset('favicon'); document.head.appendChild(l);
  }
  return uiAsset('kanji') ? `<img class="brand-jp" src="${uiAsset('kanji')}" alt="女神転生" title="女神転生 · Megami Tensei" lang="ja">` : '';
}
// barra de programas: os 3 modos, os programas do modo atual e a busca (modos.js)
function renderNav() { document.getElementById('cmdbar').innerHTML = modeNavHTML(); }

// ── grupo: personagem + demônios invocados (6 espaços) ──
function partyMembers() {
  const c = activeChar(); if (!c) return [];
  const list = [{ kind: 'char', o: c }];
  c.demons.filter(d => d.summoned).forEach(d => list.push({ kind: 'demon', o: d }));
  c.demons.filter(d => !d.summoned).forEach(d => list.push({ kind: 'demon', o: d, stock: true }));
  return list.slice(0, 6);
}
function barPct(cur, max) { return max > 0 ? clamp(cur / max * 100, 0, 100) : 0; }
function hpBar(cur, max) {
  if (cur < 0) return `<div class="bar neg"><b style="width:${barPct(-cur, max)}%"></b></div>`;
  return `<div class="bar hp"><b style="width:${barPct(cur, max)}%"></b></div>`;
}
// barra grossa do grupo: rótulo à esquerda e o valor atual grande à direita (o máximo fica no título)
// fx = id da ficha/demônio: liga o número que salta e a barra animada quando o valor muda (visual.js)
function gaugeBar(k, cur, max, fx = '') {
  const neg = cur < 0; const pct = neg ? barPct(-cur, max) : barPct(cur, max);
  const fxa = fx ? ` data-fx="${esc(fx)}|${k}" data-v="${cur}" data-max="${max}"` : '';
  return `<div class="gb ${k}${neg ? ' neg' : ''}"${fxa} title="${k.toUpperCase()} ${fmt(cur)}/${fmt(max)}"><b style="width:${pct}%"></b><span class="lb">${k.toUpperCase()}</span><span class="v">${fmt(cur)}<i>/${fmt(max)}</i></span></div>`;
}
function renderParty() {
  const el = document.getElementById('party'); const m = partyMembers(); let h = '';
  for (let i = 0; i < m.length; i++) {
    const x = m[i];
    const o = x.o, isC = x.kind === 'char';
    const down = isC ? (o.death.dead ? '☠' : o.death.down ? '✚' : '') : (o.hp.cur <= 0 ? '☠' : '');
    const img = isC ? charTok(o) : o.token || demonImg(o);
    const hp = num(o.hp.cur), hpM = num(o.hp.max), mp = num(o.mp.cur), mpM = num(o.mp.max);
    h += `<div class="slot ${isC ? 'on' : ''} ${x.stock ? 'stock' : ''}" data-act="${isC ? 'go' : 'open-demon'}" data-arg="${isC ? 'status' : esc(o.id)}" role="button" tabindex="0" title="${esc(o.name)}${x.stock ? ' · no estoque do COMP (não invocado)' : ''}">
      <div class="nm">${esc(o.name)}${x.stock ? ' <span class="mut">·COMP</span>' : ''}</div>
      <div class="sbody">${img ? `<img class="pt" src="${img}" alt="">` : `<span class="pt none">${esc(String(o.name || '?').trim().charAt(0).toUpperCase() || '?')}</span>`}
        <div class="gbars">${gaugeBar('hp', hp, hpM, o.id)}${gaugeBar('mp', mp, mpM, o.id)}</div></div>
      ${statusTagsHTML(o)}
      ${down ? `<span class="down">${down}</span>` : ''}</div>`;
  }
  el.innerHTML = h + partyAddSlot(m); renderFoot(); vitFx();
}
// no lugar dos 6 espaços VAZIO: um atalho só, quando ainda cabe alguém (sem personagem: criar; linhagem que invoca: Grimório)
function partyAddSlot(m) {
  const c = activeChar();
  if (!c) return '<div class="slot empty add" data-act="go" data-arg="create" role="button" tabindex="0"><b>+</b>Criar personagem</div>';
  if (m.length >= 6 || !lineageOf(c).demons) return '';
  return `<div class="slot empty add" data-act="go" data-arg="demons" role="button" tabindex="0" title="Contratar ou invocar no Grimório">
    <b>+</b>Adicionar ao grupo</div>`;
}

// ── registro ──
function renderLog() {
  const el = document.getElementById('log'); if (!el) return;
  document.getElementById('logtoggle').textContent = UI.logOpen ? 'RECOLHER' : 'ABRIR';
  document.getElementById('logwin').classList.toggle('closed', !UI.logOpen);
  if (!UI.logOpen) return;
  const memo = new Map();
  el.innerHTML = S.log.slice(-120).map(l => `<div class="l"><span class="t">${new Date(l.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>${logAvatar(l.h, memo)}${l.h}</div>`).join('') || '<div class="l mut">Nenhum registro ainda.</div>';
  el.scrollTop = el.scrollHeight;
}
// ── quem age em cada linha do registro: o primeiro nome marcado (L_nm) ganha o token ao lado (sem token: o retrato; sem imagem: a inicial) ──
const LOG_NM_RE = /<span class="nm">([^<]+)<\/span>/;
const logUnesc = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const logBase = n => String(n).replace(/\s+(\d+|[A-Z])$/, ''); // "Pixie 2", "Demônio A" → nome da ficha
// imagem de um nome: quem está no combate, depois fichas, demônios das fichas e o compêndio
function logActorImg(n) {
  const b = logBase(n); const hit = d => d.name === n || d.name === b; const list = S.combat?.list || [];
  const x = list.find(y => { try { return cmbName(y) === n; } catch (e) { return false; } }); if (x) return btTok(x);
  const c = S.chars.find(hit); if (c) return charTok(c);
  for (const o of S.chars) { const d = (o.demons || []).find(hit); if (d) return d.token || demonImg(d); }
  const d = compVisible().find(hit); return d ? d.token || demonImg(d) : '';
}
// data: URL grande vira blob: uma vez (a mesma imagem repetida em 120 linhas não pesa)
const LOG_BLOBS = new Map();
function logSrc(src) {
  if (!src || !src.startsWith('data:')) return src || '';
  if (LOG_BLOBS.has(src)) return LOG_BLOBS.get(src);
  let url = src;
  try {
    const [h, b] = src.split(','); const bin = atob(b); const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    url = URL.createObjectURL(new Blob([u8], { type: (h.match(/data:([^;,]+)/) || [])[1] || 'image/png' })); } catch (e) { url = src; }
  LOG_BLOBS.set(src, url); return url;
}
function logAvatar(h, memo = new Map()) {
  const m = String(h).match(LOG_NM_RE); if (!m) return '<span class="lav none"></span>';
  const n = logUnesc(m[1]); if (!memo.has(n)) memo.set(n, logSrc(logActorImg(n)));
  const src = memo.get(n);
  if (src) return `<span class="lav" title="${esc(n)}"><img src="${src}" alt=""></span>`;
  return `<span class="lav ltr" title="${esc(n)}">${esc(n.charAt(0).toUpperCase())}</span>`;
}
// atalhos para escrever no registro com as cores do COMP
const L_ok = s => `<b class="ok">${esc(s)}</b>`, L_no = s => `<b class="no">${esc(s)}</b>`, L_nm = s => `<span class="nm">${esc(s)}</span>`;
const L_n = s => `<span class="n">${esc(s)}</span>`, L_c = s => `<span class="c">${esc(s)}</span>`;

// ── ícones de afinidade (imagens do documento do autor; o mestre pode trocar) ──
function affIcon(a, cls = '') {
  const src = iconSrc(a);
  return src ? `<img class="ai ${cls}" src="${src}" alt="" title="${esc(AFF_LABEL[a] || a)}">` : `<span class="ai glyph ${cls}" title="${esc(AFF_LABEL[a] || a)}">${AFF_ICON[a] || '•'}</span>`;
}
const affName = a => AFF_LABEL[a] || a;
// ícone do grupo (Nervos, Mente, Maldição) antes do nome de um efeito de status
const fxIcon = n => { const d = effectDef(n); return d ? affIcon(d.g, 'sm') + ' ' : ''; };
// chave do ícone de uma skill: passiva e automática têm ícone de categoria; efeito usa o grupo (Nervos, Mente, Maldição); o resto, o elemento
function skillIconKey(s) {
  if (!s) return '';
  if (SKILL_CAT_ICONS.includes(s.category)) return s.category;
  if (s.category === 'Efeito') return AFF_GROUPS[2].list.includes(s.element) ? s.element : effectGroupOf(s);
  return AFFS.includes(s.element) ? s.element : '';
}
const skillIcon = (s, cls = 'sm') => { const k = skillIconKey(s); return k ? affIcon(k, cls) : ''; };

// texto de regra em blocos: uma linha = um parágrafo; linhas com "*", "-" ou "•" viram lista
function ruleText(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean);
  let out = '', list = false;
  for (const l of lines) {
    const li = /^[*•-]\s*/.test(l);
    if (li && !list) { out += '<ul>'; list = true; } else if (!li && list) { out += '</ul>'; list = false; }
    out += li ? `<li>${hl(l.replace(/^[*•-]\s*/, ''))}</li>` : `<p>${hl(l)}</p>`;
  }
  return `<div class="rtext">${out}${list ? '</ul>' : ''}</div>`;
}
// cartão de vantagem (criação e ficha): caixinha, ícone, nome, peso e o texto organizado
// opts.off: passa do peso permitido (fica desmarcável só); opts.extra: escolha feita / botão de escolher
function vantCard(v, checked, act, opts = {}) {
  return `<label class="vcard ${checked ? 'on' : ''} ${opts.off && !checked ? 'off' : ''}" ${opts.off && !checked ? 'title="Passa do peso permitido"' : ''}>
    <div class="vhd"><input type="checkbox" ${checked ? 'checked' : ''} ${opts.off && !checked ? 'disabled' : ''}
      data-act-change="${act}" data-arg="${esc(v.name)}">
      <span class="vic" aria-hidden="true">${esc(v.icon || '◆')}</span><b class="vname">${esc(v.name)}</b><span class="tag peso p${v.peso}">PESO ${v.peso}</span></div>
    ${ruleText(v.text)}${opts.extra || ''}</label>`;
}

// ── realce de palavras-chave em textos de regra (amarelo: números e dados; verde claro: atributos e elementos; vermelho: perigo) ──
let _hlRe = null;
const glSpan = m => `<span class="${m === 'TdC' ? 'k-num' : 'k-bad'} gl" data-gl="${m}" role="button" tabindex="0" title="O que é ${m}?">${m}</span>`;
function hl(text) {
  if (!_hlRe) {
    const elems = [...AFFS.map(affName), ...AFFS, ...Object.keys(AFF_ALIAS), 'Elétrico', 'Todo Poderoso', 'Almighty'].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const attrs = [...ATTR_KEYS, ...ATTRS.map(a => a.n), 'Sorte', 'Carisma'].filter((v, i, a) => a.indexOf(v) === i);
    // termos do glossário (efeitos de status e TdC): clicáveis, abrem a explicação (busca.js)
    const gl = glossaryTerms().filter((v, i, a) => v && a.indexOf(v) === i).sort((a, b) => b.length - a.length)
      .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    _hlRe = new RegExp([
      '(Mais Um!?|[Cc]r[ií]tic[oa]s?)',
      `((?<![A-Za-zÀ-ÿ])(?:${gl.join('|')})(?![A-Za-zÀ-ÿ]))`,
      '(\\b\\d*d\\d+\\b|[+−-]\\s?\\d+(?:[.,]\\d+)?%?|\\b\\d+(?:[.,]\\d+)?\\s?(?:%|MP|HP|MAGn|metros|m\\b|rodadas?|turnos?))',
      `(\\b(?:${attrs.join('|')})\\b)`,
      `(\\b(?:${elems.join('|')})\\b)`,
      '(\\b(?:[Ff]raqueza|[Ff]raquejar|Fraq|morre|morte|caído|falha|Falha|insta-kill|Veneno|Queimadura|Congelamento|Choque|Medo|Charme|Confus[ãa]o|Sono|Mudo|Maldi[çc][ãa]o)\\b)'
    ].join('|'), 'g');
  }
  return esc(text).replace(_hlRe, (m, a, g, b, c, d, e) => a ? `<b class="k-crit">${m}</b>` : g ? glSpan(m) : b ? `<span class="k-num">${m}</span>` : c ? `<span class="k-attr">${m}</span>` : d ? `<span class="k-el">${m}</span>` : `<span class="k-bad">${m}</span>`);
}

// ── avisos e janelas ──
function toast(msg, kind = 'info', ms = 3200) {
  if (UI.batch) return;
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg;
  const box = document.getElementById('toasts'); box.appendChild(t); setTimeout(() => t.remove(), ms);
  while (box.children.length > 4) box.firstElementChild.remove(); // avisos não se acumulam por cima da tela
}
function openModal(html, onClose) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="modal-back" data-act="modal-bg"><div class="modal win rivet" role="dialog" aria-modal="true">${html}</div></div>`;
  UI.onModalClose = onClose || null;
  root.querySelector('input, select, textarea, button')?.focus();
}
function closeModal() { document.getElementById('modal-root').innerHTML = ''; const f = UI.onModalClose; UI.onModalClose = null; f?.(); }
// confirmação dentro do app (nada de alert/confirm do navegador)
function askConfirm(text, yesLabel, onYes, danger = true) {
  UI.confirmYes = onYes;
  openModal(`<h2>${danger ? '<span class="rd">ATENÇÃO</span>' : 'CONFIRMAR'}</h2><p>${esc(text)}</p>
    <div class="row"><button class="btn ${danger ? 'red' : 'grn'}" data-act="confirm-yes">${esc(yesLabel)}</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
}
ACT['confirm-yes'] = () => { const f = UI.confirmYes; UI.confirmYes = null; closeModal(); f?.(); };
ACT['modal-close'] = () => closeModal();
ACT['modal-bg'] = (el, ev) => { if (ev.target === el) closeModal(); };

// ═══ zoom nas imagens: clique numa foto (demônio, personagem, ilustração do livro) e ela abre centralizada e ampliada ═══
// Não vale para imagens que são botão (token do grupo, item de lista): ali o clique continua fazendo o que fazia.
const ZOOM_MIN_PX = 24; // ícones pequenos não abrem
function zoomable(im) {
  if (!im || im.tagName !== 'IMG' || im.closest('#zoom, .no-zoom, button, a, label, select')) return false;
  const act = im.closest('[data-act]'); if (act && act.dataset.act !== 'modal-bg') return false;
  return (im.naturalWidth || im.width) >= ZOOM_MIN_PX;
}
function zoomOpen(src, alt) {
  zoomClose(); const z = document.createElement('div'); z.id = 'zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Imagem ampliada');
  z.innerHTML = `<img src="${esc(src)}" alt="${esc(alt || '')}"><button class="btn ghost ico zoom-x" aria-label="Fechar">×</button>
    <span class="zoom-tip tiny">toque na imagem para ampliar mais · fora dela para fechar</span>`;
  z.addEventListener('click', e => { if (e.target.tagName === 'IMG') e.target.classList.toggle('big'); else zoomClose(); });
  document.body.appendChild(z); requestAnimationFrame(() => z.classList.add('on'));
}
function zoomClose() { document.getElementById('zoom')?.remove(); }
document.addEventListener('click', e => {
  const im = e.target.closest?.('img'); if (zoomable(im)) { e.stopPropagation(); zoomOpen(im.currentSrc || im.src, im.alt); }
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('zoom')) { e.stopPropagation(); zoomClose(); } }, true);
ACT.go = el => { const [scr, sub] = el.dataset.arg.split('|'); go(scr, sub); };
ACT['log-clear'] = () => { S.log = []; saveState(); renderLog(); };
ACT['log-toggle'] = () => { UI.logOpen = !UI.logOpen; renderLog(); };
ACT['pick-char'] = el => { S.activeId = el.value; saveState(); renderAll(); };

// ── campos ligados ao estado: data-bind="attrs.FOR" (na ficha ativa) ou data-scope="demon:ID" / "cmb:ID" ──
function getPath(o, p) { return p.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
function setPath(o, p, v) { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] ??= {}), o); t[last] = v; }
function scopeObj(el) {
  const sc = el.closest('[data-scope]')?.dataset.scope || 'char';
  if (sc === 'char') return activeChar();
  if (sc === 'state') return S;
  const [k, id] = sc.split(':');
  if (k === 'demon') return findDemon(id);
  if (k === 'cmb') return S.combat?.list.find(x => x.id === id);
  if (k === 'comp') return isMaster() ? compFind(id) : null; // compêndio: só o mestre edita
  if (k === 'skilldb') return isMaster() ? dbSkillsEditable()[+id] : null;
  if (k === 'itemdb') return isMaster() ? dbItemsEditable()[+id] : null;
  if (k === 'effectdb') return isMaster() ? dbEffectsEditable()[+id] : null;
  if (k === 'tdcdb') return isMaster() ? dbTdcEditable()[+id] : null;
  if (k === 'limitdb') return isMaster() ? dbLimitsEditable(id) : null;
  if (k === 'wiz') return WIZ;
  return null;
}
// cópias editáveis do mestre (a primeira edição copia a tabela do livro para S.db)
function dbEffectsEditable() { if (!S.db.effects) S.db.effects = deep(EFFECTS_BOOK); return S.db.effects; }
function dbTdcEditable() { if (!S.db.tdc) S.db.tdc = deep(TDC_BOOK); return S.db.tdc; }
function dbLimitsEditable(arch) { S.db.limits ||= {}; if (!S.db.limits[arch]) { const a = MT_BOOK.archetypes.find(x => x.name === arch); S.db.limits[arch] = deep(archLimits(a).lim || { 'Física': [...LIM_SEC], 'Mágica': [...LIM_SEC], 'Efeito': [...LIM_WEAK], 'Suporte': [...LIM_SEC] }); } return S.db.limits[arch]; }
function readInput(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.type === 'number' || el.dataset.num !== undefined) return el.value === '' && el.dataset.nullable !== undefined ? null : num(el.value);
  return el.value;
}
function onBound(el) {
  const o = scopeObj(el); if (!o) { if (/^comp:|^skilldb|^itemdb|^effectdb|^tdcdb|^limitdb/.test(el.closest('[data-scope]')?.dataset.scope || '')) toast('Só o mestre pode editar.', 'bad'); return; }
  let v = readInput(el);
  if (el.type === 'number' && v !== null) {
    if (el.min !== '') v = Math.max(num(el.min), v);
    if (el.max !== '') v = Math.min(num(el.max), v);
    v = clamp(v, -9999999, 9999999); // nada de 1e308 na ficha
  }
  setPath(o, el.dataset.bind, v);
  if (el.dataset.after && ACT[el.dataset.after]) ACT[el.dataset.after](el);
  saveState();
  if (el.dataset.norender === undefined) laterRefresh();
}
// botões − e + em volta de um campo numérico ligado (data-bind): usam os mesmos limites min/max do campo
const stepper = (inputHTML, label = '') => `<span class="stepper"><button type="button" class="btn ghost st" data-act="bump" data-arg="-1" aria-label="Diminuir ${esc(label)}" title="−1">−</button>${inputHTML}<button type="button" class="btn ghost st" data-act="bump" data-arg="1" aria-label="Aumentar ${esc(label)}" title="+1">+</button></span>`;
ACT.bump = el => {
  const inp = el.closest('.stepper')?.querySelector('input[type=number]'); if (!inp || inp.disabled) return;
  let v = num(inp.value) + num(el.dataset.arg);
  if (inp.min !== '') v = Math.max(num(inp.min), v); if (inp.max !== '') v = Math.min(num(inp.max), v);
  if (v === num(inp.value)) return;
  inp.value = v;
  if (inp.dataset.bind) onBound(inp); else inp.dispatchEvent(new Event('change', { bubbles: true }));
};
// Ao sair de um campo clicando num botão, o "change" chega entre apertar e soltar o mouse. Se a tela fosse redesenhada
// nessa hora, o botão sumiria e o clique se perderia (era por isso que AVANÇAR / REGISTRAR às vezes não respondiam).
// Então, com o ponteiro apertado, o redesenho espera o clique terminar.
const PTR = { down: false, pending: false };
function laterRefresh() { if (PTR.down) PTR.pending = true; else refresh(); }
function flushRefresh() { if (PTR.pending) { PTR.pending = false; refresh(); } }

// executa uma ação mostrando, ao fim, os dados que ela rolou
function runAct(f, el, ev) {
  if (DICE.depth++ === 0) { DICE.batch = []; DICE.cur = null; }
  try { f(el, ev); }
  catch (e) { console.error(e); toast('Erro: ' + e.message, 'bad'); }
  finally {
    if (--DICE.depth === 0) { const b = DICE.batch; DICE.batch = null; DICE.cur = null; if (b && b.some(g => g.dice.length)) showDice(b); }
  }
}

// ── um único ouvinte para tudo ──
function wireEvents() {
  document.addEventListener('pointerdown', ev => {
    PTR.down = true;
    // tocar fora da bandeja de dados fecha a bandeja (o toque segue normalmente para o botão)
    const tray = diceTray();
    if (tray && tray.classList.contains('show') && !tray.contains(ev.target)) hideDice();
  }, true);
  const up = () => { setTimeout(() => { PTR.down = false; flushRefresh(); }, 0); };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el || el.disabled) return;
    const f = ACT[el.dataset.act]; if (!f) { console.warn('ação desconhecida', el.dataset.act); return; }
    if (el.tagName === 'A') ev.preventDefault();
    runAct(f, el, ev);
  });
  document.addEventListener('submit', ev => {
    const el = ev.target.closest('[data-act-submit]'); if (!el) return; ev.preventDefault();
    const f = ACT[el.dataset.actSubmit]; if (f) runAct(f, el, ev);
  });
  document.addEventListener('keydown', ev => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role=button][data-act]')) { ev.preventDefault(); ev.target.click(); }
    if (ev.key === 'Escape') { if (document.querySelector('.modal-back')) closeModal(); else hideDice(); }
  });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.dataset.bind) onBound(el);
    else if (el.dataset.actChange && ACT[el.dataset.actChange]) runAct(ACT[el.dataset.actChange], el, ev);
  });
  document.addEventListener('input', ev => {
    const el = ev.target;
    if (el.dataset.actInput && ACT[el.dataset.actInput]) ACT[el.dataset.actInput](el, ev);
  });
}

// pequenos geradores de HTML
const opt = (v, cur, label) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label ?? v)}</option>`;
const numIn = (bind, v, extra = '') => `<input type="number" data-bind="${bind}" value="${esc(v)}" ${extra}>`;
const txtIn = (bind, v, extra = '') => `<input type="text" data-bind="${bind}" value="${esc(v)}" ${extra}>`;
const relBadge = r => (r ? `<span class="relb ${r}">${r.toUpperCase()}</span>` : '');
const sgnCls = v => (v > 0 ? 'gr' : v < 0 ? 'rd' : 'mut');
function noChar(msg = 'Nenhum personagem selecionado.') {
  return `<div class="win rivet"><h2>SEM DADOS</h2><p>${esc(msg)}</p><div class="row"><button class="btn big" data-act="go" data-arg="create">CRIAR PERSONAGEM</button><button class="btn big ghost" data-act="go" data-arg="home">VER PERSONAGENS</button></div></div>`;
}
