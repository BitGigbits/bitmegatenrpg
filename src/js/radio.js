// ═══ RÁDIO: músicas por link (lista do mestre), volume, mudo, pausa e troca; abas com música própria tocam sozinhas ═══
// S.db.radio = { tracks: [{ id, name, url }], tabs: { 'demons|fuse': trackId, ... } } (vai no pacote dos jogadores)
// S.settings.radio = { vol, mute, noTabs } (deste aparelho); o site abre em silêncio: só toca depois que alguém aperta ▶
// ou entra numa aba com música própria (entrar é um clique, então o navegador deixa tocar)

// abas que podem ter música própria: [chave, nome]
const RADIO_TABS = [
  ['demons|fuse', 'Catedral das Sombras'], ['sim|lutar', 'Lutar'], ['sim|dados', 'Dados'], ['demons', 'Grimório'], ['home', 'Menu'],
  ['status', 'Ficha'], ['create', 'Criar personagem'], ['skills', 'Skills'], ['book', 'Sistema (livro)'], ['gm', 'Área do mestre'],
  ['inicio', 'Primeira sessão']
];
const RADIO = { audio: null, cur: '', tab: '', user: '', playing: false };
const radioDb = () => S.db.radio || {};
const radioTracks = () => radioDb().tracks || [];
const radioSet = () => S.settings.radio || (S.settings.radio = { vol: 0.5, mute: false, noTabs: false });
function radioEditable() { const r = S.db.radio || (S.db.radio = {}); if (!Array.isArray(r.tracks)) r.tracks = []; if (!r.tabs) r.tabs = {}; return r; }

// links de compartilhamento comuns viram link direto do arquivo
function radioUrl(u) {
  u = String(u || '').trim();
  const gd = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]+)/);
  if (gd) return `https://drive.google.com/uc?export=download&id=${gd[1]}`;
  if (/dropbox\.com\//.test(u)) { try { const x = new URL(u); x.searchParams.delete('dl'); x.searchParams.set('raw', '1'); return x.toString();
    } catch { return u; } }
  return u;
}
function radioAudio() {
  if (RADIO.audio) return RADIO.audio;
  const a = RADIO.audio = new Audio(); a.preload = 'none';
  a.addEventListener('ended', () => { if (!a.loop) radioNext(); });
  a.addEventListener('error', () => { if (RADIO.cur) toast('Não deu para tocar essa música (link fora do ar ou sem acesso direto).', 'bad');
    RADIO.playing = false; radioPaint(); });
  a.addEventListener('play', () => { RADIO.playing = true; radioPaint(); });
  a.addEventListener('pause', () => { RADIO.playing = false; radioPaint(); });
  return a;
}
// volume base da faixa (o mestre ajusta ao cadastrar, 5–100%) × volume do jogador
const radioBase = t => clamp(num(t?.vol, 100), 5, 100) / 100;
function radioApplyVol() {
  const a = radioAudio(); const s = radioSet(); const t = radioTracks().find(x => x.id === RADIO.cur);
  a.volume = clamp(num(s.vol, 0.5), 0, 1) * radioBase(t); a.muted = !!s.mute;
}
// toca uma faixa (loop = música de aba)
function radioPlay(id, loop = false) {
  const t = radioTracks().find(x => x.id === id); if (!t) return;
  const a = radioAudio(); a.loop = loop;
  if (RADIO.cur !== id) { a.src = radioUrl(t.url); RADIO.cur = id; }
  radioApplyVol();
  a.play().catch(() => { RADIO.playing = false; radioPaint(); });
}
function radioStop() { if (RADIO.audio) RADIO.audio.pause(); }
function radioNext(step = 1) {
  const L = radioTracks(); if (!L.length) return;
  const i = L.findIndex(x => x.id === (RADIO.user || RADIO.cur)); const t = L[(i + step + L.length) % L.length];
  RADIO.user = t.id; RADIO.tab = ''; radioPlay(t.id);
}
// a aba mudou: toca a música dela (se houver) ou volta ao que a pessoa escolheu
function radioTabKey() { const s = UI.screen; const sub = UI.sub[s]; const tabs = radioDb().tabs || {};
  return sub && tabs[`${s}|${sub}`] ? `${s}|${sub}` : tabs[s] ? s : ''; }
function radioSync() {
  if (!radioTracks().length || radioSet().noTabs) return;
  const k = radioTabKey(); const id = k ? radioDb().tabs[k] : '';
  if (id && RADIO.tab !== k) { RADIO.tab = k; radioPlay(id, true); return; }
  if (!id && RADIO.tab) { RADIO.tab = ''; if (RADIO.user && RADIO.wasOn) radioPlay(RADIO.user); else radioStop(); }
}

// ── botão na barra de cima e o painel ──
function radioChip() {
  return `<button class="chip radiochip ${RADIO.playing ? 'on' : ''}" data-act="radio-open"
    title="Rádio" aria-label="Rádio">📻${RADIO.playing ? ' ♪' : ''}</button>`;
}
function radioPanelHTML() {
  const s = radioSet(); const L = radioTracks(); const cur = L.find(x => x.id === RADIO.cur);
  const list = L.map(t => `<li class="sel-item ${t.id === RADIO.cur ? 'on' : ''}" data-act="radio-pick" data-arg="${esc(t.id)}" role="button" tabindex="0">
    ${t.id === RADIO.cur && RADIO.playing ? '♪ ' : ''}${esc(t.name || 'Sem nome')}</li>`).join('');
  return `<div class="row sb"><b class="px">RÁDIO</b><button class="btn ghost ico" data-act="radio-close" aria-label="Fechar rádio">×</button></div>
    <p class="small ${cur ? 'ye' : 'mut'}">${cur ? esc(cur.name) + (RADIO.tab ? ' <span class="tag">ABA</span>' : '') : 'Desligada'}</p>
    <div class="row"><button class="btn" data-act="radio-prev" aria-label="Anterior">⏮</button>
      <button class="btn grn" data-act="radio-toggle" aria-label="${RADIO.playing ? 'Pausar' : 'Tocar'}">${RADIO.playing ? '⏸' : '▶'}</button>
      <button class="btn" data-act="radio-next" aria-label="Próxima">⏭</button>
      <button class="btn ${s.mute ? 'red' : 'ghost'}" data-act="radio-mute" aria-label="Mudo">${s.mute ? '🔇' : '🔊'}</button></div>
    <label class="row small">VOL
      <input type="range" min="0" max="100" value="${Math.round(num(s.vol, 0.5) * 100)}" data-act-input="radio-vol" aria-label="Volume"></label>
    <label class="row tiny"><input type="checkbox" data-act-change="radio-notabs" ${s.noTabs ? 'checked' : ''}> não tocar música das abas sozinha</label>
    ${list ? `<ul class="menu-list radio-list">${list}</ul>` : '<p class="mut small">Nenhuma música. O mestre coloca em ÁREA DO MESTRE → RÁDIO.</p>'}`;
}
function radioPaint() {
  const chip = document.querySelector('.radiochip'); if (chip) chip.outerHTML = radioChip();
  const p = document.getElementById('radio'); if (p && UI.radioOpen) p.innerHTML = radioPanelHTML();
}
function radioPanel(open) {
  UI.radioOpen = open; let p = document.getElementById('radio');
  if (!open) { p?.remove(); return; }
  if (!p) { p = document.createElement('div'); p.id = 'radio'; p.className = 'radio win rivet'; p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', 'Rádio'); document.body.appendChild(p); }
  p.innerHTML = radioPanelHTML();
}
ACT['radio-open'] = () => radioPanel(!UI.radioOpen);
ACT['radio-close'] = () => radioPanel(false);
ACT['radio-pick'] = el => { RADIO.user = el.dataset.arg; RADIO.wasOn = true; RADIO.tab = ''; radioPlay(el.dataset.arg); };
ACT['radio-toggle'] = () => {
  if (RADIO.playing) { RADIO.wasOn = false; radioStop(); return; }
  const id = RADIO.tab ? RADIO.cur : RADIO.user || radioTracks()[0]?.id; if (!id) { toast('Nenhuma música na lista.', 'info'); return; }
  if (!RADIO.tab) { RADIO.user = id; RADIO.wasOn = true; } radioPlay(id, !!RADIO.tab);
};
ACT['radio-next'] = () => { RADIO.wasOn = true; radioNext(1); };
ACT['radio-prev'] = () => { RADIO.wasOn = true; radioNext(-1); };
ACT['radio-mute'] = () => { const s = radioSet(); s.mute = !s.mute; radioApplyVol(); saveState(); radioPaint(); };
ACT['radio-vol'] = el => { radioSet().vol = clamp(num(el.value) / 100, 0, 1); radioApplyVol(); saveState(); };
ACT['radio-notabs'] = el => { radioSet().noTabs = el.checked; saveState(); if (el.checked && RADIO.tab) { RADIO.tab = ''; radioStop(); } };

// ── área do mestre: lista de músicas e música de cada aba ──
function gmRadio() {
  const r = radioDb(); const L = radioTracks();
  const rows = L.map((t, i) => `<tr><td><input value="${esc(t.name)}" data-act-change="gr-name" data-arg="${i}" aria-label="Nome"></td>
    <td><input class="w100" value="${esc(t.url)}" data-act-change="gr-url" data-arg="${i}" aria-label="Link"></td>
    <td class="nowrap"><input type="range" min="5" max="100" step="5" value="${Math.round(radioBase(t) * 100)}" data-act-input="gr-vol" data-arg="${i}"
      aria-label="Volume base de ${esc(t.name)}"> <span class="tiny" id="gr-vol-${i}">${Math.round(radioBase(t) * 100)}%</span></td>
    <td class="nowrap"><button class="btn ghost" data-act="radio-pick" data-arg="${esc(t.id)}">▶</button>
      <button class="btn ghost ico" data-act="gr-del" data-arg="${i}" aria-label="Apagar">×</button></td></tr>`).join('');
  const tabs = RADIO_TABS.map(([k, n]) => `<label class="f"><span>${esc(n)}</span><select data-act-change="gr-tab" data-arg="${esc(k)}">
    <option value="">— nenhuma (segue a rádio) —</option>${L.map(t => opt(t.id, (r.tabs || {})[k] || '', t.name)).join('')}</select></label>`).join('');
  return `<div class="grid g2"><div class="win rivet"><h2>MÚSICAS DA RÁDIO</h2>
    <p class="small dim">Cole o link direto do arquivo (mp3, ogg, m4a). Links do Google Drive e do Dropbox são convertidos sozinhos;
      o arquivo precisa estar aberto para qualquer pessoa com o link.
      O volume base abaixa só aquela música (a barra de volume de cada jogador continua valendo por cima).</p>
    ${rows ? `<div class="tscroll"><table class="t"><thead><tr><th>Nome</th><th>Link</th><th>Volume base</th><th></th></tr></thead>
      <tbody>${rows}</tbody></table></div>`
      : '<p class="mut small">Nenhuma música.</p>'}
    <div class="row" style="margin-top:6px"><input id="gr-new-name" placeholder="nome" class="w160" aria-label="Nome da música">
      <input id="gr-new-url" placeholder="https://…" class="grow" aria-label="Link da música"><button class="btn grn" data-act="gr-add">+ MÚSICA
        </button></div></div>
    <div class="win rivet"><h2>MÚSICA DE CADA ABA</h2><p class="small dim">Ao entrar na aba, a música dela toca em loop sozinha; ao sair, volta o que
      a pessoa estava ouvindo (ou silêncio). Cada um pode desligar isso no painel da rádio.</p>${tabs}</div></div>`;
}
const grGuard = () => { if (!isMaster()) { toast('Só o mestre edita a rádio.', 'bad'); return false; } return true; };
ACT['gr-add'] = () => {
  if (!grGuard()) return; const n = document.getElementById('gr-new-name').value.trim(); const u = document.getElementById('gr-new-url').value.trim();
  if (!/^https?:\/\//i.test(u)) { toast('Cole um link que comece com http:// ou https://', 'info'); return; }
  radioEditable().tracks.push({ id: uid(), name: n || `Música ${radioTracks().length + 1}`, url: u }); saveState(); refresh();
};
ACT['gr-name'] = el => { if (!grGuard()) return; radioEditable().tracks[+el.dataset.arg].name = el.value.trim(); saveState(); };
// volume base: só desta música; a barra de volume do jogador continua por cima
ACT['gr-vol'] = el => {
  if (!grGuard()) return; const t = radioEditable().tracks[+el.dataset.arg]; t.vol = clamp(num(el.value, 100), 5, 100);
  const lb = document.getElementById('gr-vol-' + el.dataset.arg); if (lb) lb.textContent = t.vol + '%';
  if (RADIO.cur === t.id) radioApplyVol(); saveState();
};
ACT['gr-url'] = el => {
  if (!grGuard()) return; const t = radioEditable().tracks[+el.dataset.arg]; t.url = el.value.trim();
  if (RADIO.cur === t.id) RADIO.cur = ''; saveState();
};
ACT['gr-del'] = el => {
  if (!grGuard()) return; const r = radioEditable(); const [t] = r.tracks.splice(+el.dataset.arg, 1);
  Object.keys(r.tabs).forEach(k => { if (r.tabs[k] === t.id) delete r.tabs[k]; }); if (RADIO.cur === t.id) { radioStop(); RADIO.cur = ''; }
  saveState(); refresh();
};
ACT['gr-tab'] = el => {
  if (!grGuard()) return; const r = radioEditable(); if (el.value) r.tabs[el.dataset.arg] = el.value; else delete r.tabs[el.dataset.arg];
  RADIO.tab = ''; saveState(); refresh();
};
