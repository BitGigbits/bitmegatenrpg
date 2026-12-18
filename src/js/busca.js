// ═══ Busca global (botão 🔍 BUSCAR, Ctrl+K ou "/") e glossário de termos nos textos de regra ═══
// Uma caixa só procura em: programas, fichas, skills, demônios do compêndio, itens, efeitos de status e no livro.
// Todas as palavras, em qualquer ordem, sem ligar para acento. ↑ ↓ escolhem, Enter abre, Esc fecha.

const BX_PER = 6;   // resultados por grupo
const bxHas = (txt, words) => { const t = fold(txt); return words.every(w => t.includes(w)); };
// nome que começa com a busca vem antes; depois nome que contém; depois só o texto
const bxScore = (name, q) => { const n = fold(name); return n.startsWith(q) ? 0 : n.includes(q) ? 1 : 2; };
function bxPrograms() {
  const out = []; const seen = new Set();
  const cap = n => n.charAt(0) + n.slice(1).toLowerCase();
  MODES.forEach(([m, mn]) => MODE_NAV[m].forEach(([k, n]) => { if (!seen.has(k)) { seen.add(k); out.push({ k, n: cap(n), sub: mn }); } }));
  out.push({ k: 'inicio', n: 'Guia da primeira sessão', sub: 'PREPARO' }, { k: 'gerador', n: 'Gerador de personagem', sub: 'PREPARO' },
    { k: 'sim|dados', n: 'Dados', sub: 'SESSÃO' }, { k: 'skills|fx', n: 'Efeitos de status', sub: 'CONSULTA' },
    { k: 'skills|items', n: 'Itens', sub: 'CONSULTA' },
    { k: 'demons|fuse', n: 'Catedral das Sombras (fusão)', sub: 'PREPARO' });
  return out;
}
// grupos de resultados: [título, lista de { t: tipo, id, n: nome, s: detalhe }]
function bxResults(qRaw) {
  const q = fold(qRaw.trim()); const words = q.split(/\s+/).filter(Boolean); if (!words.length) return [];
  const pick = (list, name, text, map) => list.filter(x => bxHas(name(x) + ' ' + text(x), words))
    .sort((a, b) => bxScore(name(a), q) - bxScore(name(b), q) || fold(name(a)).localeCompare(fold(name(b)))).slice(0, BX_PER)
    .map(x => ({ ...map(x), sc: bxScore(name(x), q) }));
  const groups = [
    ['Programas', pick(bxPrograms(), p => p.n, p => p.k, p => ({ t: 'prog', id: p.k, n: p.n, s: p.sub }))],
    ['Fichas', pick(S.chars, c => c.name, c => `${c.lineage} ${c.archetype}`, c => ({ t: 'char', id: c.id, n: c.name, s: `Nv ${c.level} · ${c.lineage}` }))],
    ['Skills', pick(dbSkills().map((s, i) => ({ s, i })), x => x.s.name, x => `${x.s.alias || ''} ${x.s.desc || ''}`,
      x => ({ t: 'skill', id: x.i, n: x.s.name, s: `${x.s.category || ''} · ${affName(x.s.element || '')}${x.s.mp ? ' · MP ' + x.s.mp : ''}` }))],
    ['Demônios', pick(compVisible(), d => d.name, d => `${d.race || ''} ${d.sub || ''}`,
      d => ({ t: 'demon', id: d.id, n: d.name, s: `${d.sub || d.race || ''} · Nv ${d.lvInit ?? d.level}` }))],
    ['Efeitos de status', pick(dbEffects(), e => e.n, e => `${e.g} ${e.d}`, e => ({ t: 'fx', id: e.n, n: e.n, s: e.g }))],
    ['Itens', pick(dbItems(), it => it.n, it => `${it.t || ''} ${it.d || ''}`, it => ({ t: 'item', id: it.n, n: it.n, s: it.t || '' }))]
  ];
  const book = typeof bqSearch === 'function' && q.length >= 2 ? bqSearch(qRaw).hits.slice(0, BX_PER) : [];
  groups.push(['Livro de regras', book.map(h => ({ t: 'book', id: h.c.i, n: h.c.name, s: h.blocks.length ? `${h.blocks.length} trecho(s)` : 'no título' }))]);
  // o grupo com o nome mais parecido sobe (buscar "quei" mostra o efeito Queimadura antes das skills que só o citam); o livro fica por último
  const best = g => (g[0] === 'Livro de regras' ? 9 : Math.min(...g[1].map(r => r.sc)));
  return groups.filter(g => g[1].length).map((g, i) => ({ g, i })).sort((a, b) => best(a.g) - best(b.g) || a.i - b.i).map(x => x.g);
}
function bxListHTML(qRaw) {
  const groups = bxResults(qRaw); let n = 0;
  if (!qRaw.trim()) return '<p class="dim small">Digite o nome de uma skill, demônio, item, efeito, ficha ou um assunto do livro.</p>';
  if (!groups.length) return '<p class="mut">Nada encontrado. Tente menos palavras ou outra grafia.</p>';
  const sel = Math.min(UI.bxSel || 0, groups.reduce((a, g) => a + g[1].length, 0) - 1);
  return groups.map(([title, list]) => `<div class="bx-g"><h3>${esc(title)}</h3>${list.map(r => {
    const i = n++; return `<a href="#" class="bx-it ${i === sel ? 'on' : ''}" data-act="bx-open" data-arg="${r.t}|${esc(String(r.id))}" data-i="${i}">
      <span class="bx-n">${esc(r.n)}</span><span class="bx-s">${esc(r.s || '')}</span></a>`;
  }).join('')}</div>`).join('');
}
function openBusca(q = '') {
  UI.bxSel = 0;
  openModal(`<div class="bx"><h2>BUSCAR NO COMP <span class="mut">↑ ↓ escolhe · Enter abre · Esc fecha</span></h2>
    <input type="search" id="bx-q" class="full" placeholder="Agi, Pixie, Queimadura, TdC, fusão…" value="${esc(q)}" autocomplete="off"
      data-act-input="bx-q" aria-label="Buscar no COMP"><div id="bx-res" class="bx-res">${bxListHTML(q)}</div></div>`);
  document.querySelector('.modal')?.classList.add('bx-modal'); document.getElementById('bx-q')?.focus();
}
ACT.busca = () => openBusca();
ACT['bx-q'] = el => { UI.bxSel = 0; document.getElementById('bx-res').innerHTML = bxListHTML(el.value); };
function bxMove(d) {
  const its = [...document.querySelectorAll('#bx-res .bx-it')]; if (!its.length) return;
  UI.bxSel = (Math.min(UI.bxSel || 0, its.length - 1) + d + its.length) % its.length;
  its.forEach((a, i) => a.classList.toggle('on', i === UI.bxSel)); its[UI.bxSel].scrollIntoView({ block: 'nearest' });
}
const bxTyping = t => t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
document.addEventListener('keydown', ev => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); openBusca(); return; }
  const slash = ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !bxTyping(ev.target) && !document.querySelector('.modal-back');
  if (slash) { ev.preventDefault(); openBusca(); return; }
  if (ev.target?.id !== 'bx-q') return;
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); bxMove(ev.key === 'ArrowDown' ? 1 : -1); }
  if (ev.key === 'Enter') { ev.preventDefault(); document.querySelectorAll('#bx-res .bx-it')[UI.bxSel || 0]?.click(); }
});
ACT['bx-open'] = el => {
  const [t, ...rest] = el.dataset.arg.split('|'); const id = rest.join('|'); const q = document.getElementById('bx-q')?.value || '';
  if (t === 'skill') { bxSkillModal(+id); return; }
  if (t === 'fx') { openModal(glossaryHTML(id, true)); return; }
  closeModal();
  if (t === 'prog') { const [scr, sub] = id.split('|'); go(scr, sub); }
  else if (t === 'char') { S.activeId = id; saveState(); go('status', 'resumo'); }
  else if (t === 'demon') { UI.compSel = id; UI.compOpen = true; go('demons', 'comp'); mdTop(); }
  else if (t === 'item') { UI.itemRefQ = id; go('skills', 'items'); }
  else if (t === 'book') { UI.bookQ = q.trim(); UI.bookCh = +id; go('book'); bookScrollHit(0); }
};
function bxSkillModal(i) {
  const s = dbSkills()[i]; if (!s) return;
  const meta = [s.category, affName(s.element || ''), s.tier ? 'Tier ' + s.tier : '', s.mp ? 'MP ' + s.mp : '', s.hp ? 'HP ' + s.hp : '',
    s.tdc === null || s.tdc === undefined ? '' : 'TdC ' + sign(num(s.tdc))].filter(Boolean).join(' · ');
  openModal(`<h2>${skillIcon(s, '')} ${esc(s.name)}</h2><p class="ye small">${esc(meta)}</p>
    <div class="skill"><div class="ds">${hl(s.desc || '')}${s.effectRoll ? `<div class="tiny vi">${esc(s.effectRoll)}</div>` : ''}</div></div>
    <div class="row"><button class="btn" data-act="bx-skill-db" data-arg="${i}">Ver no banco de habilidades</button>
      <button class="btn ghost" data-act="busca">← Buscar outra</button><button class="btn ghost" data-act="modal-close">Fechar</button></div>`);
}
ACT['bx-skill-db'] = el => {
  const s = dbSkills()[+el.dataset.arg]; closeModal(); UI.skf = { q: s.name, cat: '', ic: '', tier: '' }; UI.skPage = 0; go('skills', 'db');
};

// ── glossário: efeitos de status e TdC nos textos de regra (skills, livro) viram termos clicáveis ──
function glossaryTerms() { return [...dbEffects().map(e => e.n), 'TdC']; }
function glossaryHTML(term, modal = false) {
  const e = dbEffects().find(x => fold(x.n) === fold(term));
  let body;
  if (e) {
    body = `<p class="small dim">Efeito de status · grupo <b>${esc(e.g)}</b></p><p>${esc(e.d)}</p>${e.note ? `<p class="small ye">${esc(e.note)}</p>` : ''}
      <p class="small">Acerto: <b>${esc(e.hit)}</b> · Resiste com: <b>${esc(e.res)}</b> · Sair: <b>${esc(e.exit)}</b></p>`;
  } else {
    const hit = typeof bqSearch === 'function' ? bqSearch(term).hits[0] : null; const words = bqWords(term);
    body = hit?.blocks[0] ? `<p class="small dim">${esc(hit.c.name)}</p><p>${bqSnippet(hit.blocks[0].txt, words, bqRegex(words))}</p>`
      : '<p class="mut">Sem trecho no livro.</p>';
  }
  const acts = `<button class="btn ghost" data-act="gl-book" data-arg="${esc(term)}">Abrir no livro</button>`
    + (e ? '<button class="btn ghost" data-act="gl-fx">Tabela de efeitos</button>' : '')
    + (modal ? '<button class="btn ghost" data-act="busca">← Buscar outra</button>' : '');
  const head = modal ? `<h2>${esc(e ? e.n : term)}</h2>` : `<b class="gl-t">${esc(e ? e.n : term)}</b>`;
  return `${head}${body}<div class="row">${acts}</div>`;
}
function glClose() { document.getElementById('glpop')?.remove(); }
function glOpen(el) {
  glClose(); const pop = document.createElement('div'); pop.id = 'glpop'; pop.className = 'glpop win'; pop.setAttribute('role', 'dialog');
  pop.innerHTML = glossaryHTML(el.dataset.gl); document.body.appendChild(pop);
  const r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  const left = Math.max(8, Math.min(r.left + window.scrollX, window.scrollX + innerWidth - w - 8));
  const below = r.bottom + h + 8 < innerHeight; pop.style.left = left + 'px'; pop.style.top = (below ? r.bottom + 6 : r.top - h - 6) + window.scrollY + 'px';
}
// na fase de captura: o termo pode estar dentro de um botão ou cartão clicável, que não deve disparar junto
document.addEventListener('click', ev => {
  const g = ev.target.closest?.('.gl[data-gl]'); if (g) { ev.preventDefault(); ev.stopPropagation(); glOpen(g); return; }
  if (!ev.target.closest?.('#glpop') || ev.target.closest?.('#glpop [data-act]')) glClose();
}, true);
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') glClose();
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches?.('.gl[data-gl]')) { ev.preventDefault(); glOpen(ev.target); }
});
ACT['gl-book'] = el => {
  const q = el.dataset.arg; closeModal(); const hit = bqSearch(q).hits[0]; UI.bookQ = q; if (hit) UI.bookCh = hit.c.i; go('book'); bookScrollHit(0);
};
ACT['gl-fx'] = () => { closeModal(); go('skills', 'fx'); };
