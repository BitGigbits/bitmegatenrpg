// ═══ ARCANAS: as cartas dos Arcanos Maiores (nome em português, número, miniatura) ═══
// As imagens ficam em MT_ASSETS.arcana (assets.json), pelo nome em português. Nomes em inglês ou com artigo
// ("Fool", "O Louco", "Aeon") viram o nome certo; assim um demônio novo com o nome da Arcana já puxa a miniatura.
const ARCANAS = [
  ['Louco', '0', ['fool', 'tolo']], ['Mago', 'I', ['magician', 'mágico', 'magico']], ['Sacerdotisa', 'II', ['priestess', 'high priestess', 'papisa']],
  ['Imperatriz', 'III', ['empress']], ['Imperador', 'IV', ['emperor']], ['Hierofante', 'V', ['hierophant', 'papa', 'sumo sacerdote']],
  ['Amantes', 'VI', ['lovers', 'enamorados']], ['Carro', 'VII', ['chariot', 'carruagem']], ['Justiça', 'VIII', ['justice']],
  ['Eremita', 'IX', ['hermit']], ['Fortuna', 'X', ['fortune', 'wheel of fortune', 'roda da fortuna']], ['Força', 'XI', ['strength']],
  ['Enforcado', 'XII', ['hanged man', 'pendurado']], ['Morte', 'XIII', ['death']], ['Temperança', 'XIV', ['temperance']],
  ['Diabo', 'XV', ['devil']], ['Torre', 'XVI', ['tower']], ['Estrela', 'XVII', ['star']], ['Lua', 'XVIII', ['moon']], ['Sol', 'XIX', ['sun']],
  ['Julgamento', 'XX', ['judgement', 'judgment', 'juízo', 'juizo']], ['Éon', 'XX', ['aeon', 'eon', 'aion']], ['Mundo', 'XXI', ['world', 'universe', 'universo']]
];
// sem acento, minúsculo e sem artigo na frente ("A Torre" → "torre")
const arcKey = n => fold(String(n || '').trim()).replace(/^(o|a|os|as|the)\s+/, '').replace(/\s+/g, ' ');
function arcanaCanon(n) {
  const k = arcKey(n); if (!k) return '';
  const a = ARCANAS.find(([pt, , al]) => arcKey(pt) === k || al.includes(k)); return a ? a[0] : '';
}
const arcanaImg = n => (typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.arcana?.[arcanaCanon(n)]) || '';
const arcanaNum = n => ARCANAS.find(a => a[0] === arcanaCanon(n))?.[1] || '';
// miniatura da carta (some se o nome não for de uma Arcana)
function arcanaMini(n, cls = '') {
  const img = arcanaImg(n); const pt = arcanaCanon(n);
  return img ? `<img class="arcmini ${cls}" src="${img}" alt="" title="${esc(pt)} (${arcanaNum(pt)})" data-act="arc-zoom" data-arg="${esc(pt)}"
    role="button" tabindex="0">` : '';
}
// "🂠 Carro" para mostrar ao lado do texto
const arcanaTag = n => (n ? `<span class="arctag">${arcanaMini(n)}<b class="ye">${esc(arcanaCanon(n) || n)}</b></span>` : '');
const arcanaDatalist = () => `<datalist id="arc-list">${ARCANAS.map(a => `<option value="${a[0]}">${a[1]}</option>`).join('')}</datalist>`;
// tocar na miniatura mostra a carta grande
ACT['arc-zoom'] = el => {
  const pt = el.dataset.arg; const img = arcanaImg(pt); if (!img) return;
  openModal(`<div class="arczoom"><img src="${img}" alt="${esc(pt)}"><h2>${esc(pt)} · ${arcanaNum(pt)}</h2>
    <p class="small dim">Veja o capítulo Arcanas no livro.</p><button class="btn" data-act="modal-close">OK</button></div>`);
};
