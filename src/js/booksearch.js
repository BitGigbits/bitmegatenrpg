// ═══ Busca no livro de regras ═══
// Todas as palavras, em qualquer ordem, sem ligar para acento nem maiúscula. Busca enquanto digita.
// Resultados por capítulo com trechos; tocar num trecho abre o capítulo já rolado até ele.
const BQ_MIN = 2;
const bqWords = q => [...new Set(fold(q).split(/[^a-z0-9ç]+/i).filter(w => w.length >= BQ_MIN || /^\d$/.test(w)))];
// marca todas as palavras no texto (qualquer uma delas)
function bqRegex(words, flags = 'gi') {
  if (!words.length) return null;
  return new RegExp(words.slice().sort((a, b) => b.length - a.length).map(w => accentRe(w, '').source).join('|'), flags);
}
const bqHas = (txt, words) => { const t = fold(txt); return words.every(w => t.includes(w)); };
// trecho em volta da primeira palavra achada
function bqSnippet(txt, words, re) {
  const t = fold(txt); const at = Math.min(...words.map(w => t.indexOf(w)).filter(i => i >= 0));
  const a = Math.max(0, at - 50), b = Math.min(txt.length, at + 110);
  return (a ? '…' : '') + markText(txt.slice(a, b), re) + (b < txt.length ? '…' : '');
}
// capítulos com as palavras: nome do capítulo vale mais; trechos = blocos que têm todas as palavras
function bqSearch(q) {
  const words = bqWords(q); if (!words.length) return { words, hits: [] };
  const hits = [];
  bookChapters().forEach(c => {
    const blocks = c.blocks.map((b, i) => ({ i, txt: blockText(b) })).filter(x => bqHas(x.txt, words));
    const inName = bqHas(c.name, words);
    if (!blocks.length && !inName && !bqHas(c.text || '', words)) return;
    hits.push({ c, blocks, score: (inName ? 1000 : 0) + blocks.length });
  });
  hits.sort((x, y) => y.score - x.score || x.c.i - y.c.i);
  return { words, hits };
}
function bookResultsHTML(q, ci) {
  const { words, hits } = bqSearch(q);
  if (!words.length) return `<div class="win rivet"><p class="small dim">Digite ao menos ${BQ_MIN} letras.</p></div>`;
  const re = bqRegex(words); const total = hits.reduce((s, h) => s + h.blocks.length, 0);
  const list = hits.slice(0, 30).map(h => `<div class="bq-ch ${h.c.i === ci ? 'on' : ''}">
      <a href="#" class="hit" data-act="book-hit" data-arg="${h.c.i}|0">${markText(h.c.name, re)} <span class="ye">${h.blocks.length || ''}</span></a>
      ${h.blocks.slice(0, 3).map((b, k) => `<a href="#" class="bq-sn" data-act="book-hit" data-arg="${h.c.i}|${k}">
        ${bqSnippet(b.txt, words, re)}</a>`).join('')}
      ${h.blocks.length > 3 ? `<span class="tiny dim">+${h.blocks.length - 3} no capítulo</span>` : ''}</div>`).join('');
  return `<div class="win rivet bq"><h2>BUSCA: "${esc(q)}"</h2>
    <p class="tiny dim">${hits.length ? `${total} trecho(s) em ${hits.length} capítulo(s) · todas as palavras, em qualquer ordem` : ''}</p>
    ${list || '<p class="mut">Nada encontrado. Tente menos palavras ou outra grafia.</p>'}
    <p><a href="#" data-act="book-clear">limpar busca</a></p></div>`;
}
// o k-ésimo trecho com todas as palavras, já na tela
function bookScrollHit(k) {
  const words = bqWords(UI.bookQ || ''); if (!words.length) return;
  const seen = new Set(); const els = [];
  document.querySelectorAll('.bookbody mark').forEach(m => {
    const el = m.closest('p, li, tr, .perk, .statline, h4, h3, figcaption, .cells'); if (!el || seen.has(el)) return;
    seen.add(el); if (bqHas(el.textContent, words)) els.push(el);
  });
  const el = els[Math.min(k, els.length - 1)] || document.querySelector('.bookbody mark');
  if (!el) return;
  el.scrollIntoView({ block: 'center' }); el.classList.add('bq-flash'); setTimeout(() => el.classList.remove('bq-flash'), 1600);
}
ACT['book-hit'] = el => { const [ci, k] = el.dataset.arg.split('|').map(Number); UI.bookCh = ci; refresh(); bookScrollHit(k); };
// busca enquanto digita (com uma pequena espera), mantendo o cursor no campo
let _bqT = null;
ACT['book-type'] = el => {
  clearTimeout(_bqT); const v = el.value;
  _bqT = setTimeout(() => {
    UI.bookQ = v; const hit = bqSearch(v).hits[0]; if (hit && !bqSearch(v).hits.some(h => h.c.i === UI.bookCh)) UI.bookCh = hit.c.i;
    refresh(); const f = document.getElementById('bookq'); if (f) { f.focus(); f.setSelectionRange(v.length, v.length); }
  }, 280);
};
