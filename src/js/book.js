// ═══ LIVRO: cada capítulo numa página, índice, busca e edição pelo mestre ═══

// títulos de capítulo do livro (linhas exatas do texto)
const BOOK_TITLES = ['Megami Tensei RPG: O Sistema', 'Atributos:', 'Modificadores:', 'Raças de Demônios', 'Níveis de Dados:', 'Tempo de Canalização (TdC)', 'Sistema de Combate:',
  'Negociação com Demônios:', 'Perícias:', 'Proficiências', 'Experiência:', 'Valores Bases por nível:', 'Aumentando de nível', 'Criação de Personagem', 'Arquétipo de Personagem',
  'Polímata', 'Batedor', 'Feiticeiro', 'Trapaceiro', 'Guardião', 'Linhagem de Personagem', '🔒Persona User', 'Star Summoner', 'Devil Summoner', 'Demon Gazer', 'Elysium Travelers',
  'Atma Avatar', 'Demi-Fiend', 'Thenian', 'Elementos e Magias:', 'Habilidades:', 'Mantras', 'Itens', 'Equipamentos', 'Armaduras', 'Acessórios', 'Materiais', 'Aplicativos do COMP:', 'Alinhamento:', 'Sobre o Mundo:'];
// capítulos que ficam dentro de outro no índice
const BOOK_PARENT = {
  'Polímata': 'Arquétipo de Personagem', 'Batedor': 'Arquétipo de Personagem', 'Feiticeiro': 'Arquétipo de Personagem', 'Trapaceiro': 'Arquétipo de Personagem', 'Guardião': 'Arquétipo de Personagem',
  '🔒Persona User': 'Linhagem de Personagem', 'Star Summoner': 'Linhagem de Personagem', 'Devil Summoner': 'Linhagem de Personagem', 'Demon Gazer': 'Linhagem de Personagem', 'Elysium Travelers': 'Linhagem de Personagem',
  'Atma Avatar': 'Linhagem de Personagem', 'Demi-Fiend': 'Linhagem de Personagem', 'Thenian': 'Linhagem de Personagem',
  'Mantras': 'Habilidades:', 'Equipamentos': 'Itens', 'Armaduras': 'Itens', 'Acessórios': 'Itens', 'Materiais': 'Itens', 'Modificadores:': 'Atributos:'
};
const chapTitle = t => t.replace(/:$/, '').replace(/^🔒/, '');
let BOOK_CHAPS = null;
// notas extras por capítulo, mostradas no fim (hoje as regras estão todas no próprio texto do livro)
const BOOK_ADDENDA = {};
// divide o texto em capítulos; o mestre pode ter reescrito algum (S.db.book[título] = texto)
function bookChapters() {
  if (BOOK_CHAPS) return BOOK_CHAPS;
  const lines = MT_BOOK.text.replace(/\r/g, '').split('\n'); const out = []; let cur = { title: 'Introdução', raw: [] };
  lines.forEach(raw => { const l = raw.trim(); if (BOOK_TITLES.includes(l)) { if (cur.raw.some(x => x.trim()) || cur.title !== 'Introdução') out.push(cur); cur = { title: l, raw: [] }; } else cur.raw.push(raw); });
  out.push(cur);
  const ov = S.db.book || {};
  out.forEach(c => { c.parent = BOOK_PARENT[c.title] || null; c.edited = ov[c.title] !== undefined; c.text = c.edited ? ov[c.title] : c.raw.join('\n'); });
  // capítulos novos do mestre: entram logo depois do capítulo-pai e dos filhos dele (ou no fim)
  (S.db.bookNew || []).forEach(n => {
    const ch = { title: n.title, raw: [], custom: n.id, parent: n.parent || null, edited: false, text: n.text || '' };
    let at = -1; if (n.parent) out.forEach((c, i) => { if (c.title === n.parent || c.parent === n.parent) at = i; });
    if (at < 0) out.push(ch); else out.splice(at + 1, 0, ch);
  });
  out.forEach((c, i) => { c.i = i; c.name = chapTitle(c.title); c.blocks = bookBlocks(c.text); });
  BOOK_CHAPS = out; return out;
}
// modelo para um capítulo novo: mostra cada formato que o livro reconhece
const BOOK_TEMPLATE = `Escreva aqui a introdução, dizendo do que o capítulo trata e quando o jogador vai usar. Uma linha por parágrafo.

Primeira Seção
Uma linha curta e sozinha, sem pontuação no fim, abre uma seção (uma caixa com título).
Rótulo em destaque: o começo da linha até os dois-pontos fica em verde.
Escolha uma das opções:
1. Primeira opção numerada.
2. Segunda opção numerada.

Valores Base
Defesa Base: 24 Esquiva Base: 26

Subtítulo dentro da seção:
* Item de lista com marcador.
* Outro item de lista.

Vantagens
Nome da Vantagem ⭐
Uma vantagem é um nome terminando em emoji, a descrição e a linha "Peso N" no fim.
Peso 1

Tabela
A primeira célula vem sozinha; cada célula seguinte numa linha começando com TAB.
Nível
	Bônus
	1
	+1
	5
	+2
	10
	+3

![Legenda da imagem (troque pelo link da sua imagem)](https://exemplo.com/imagem.png)`;
// O texto veio de um documento em que cada célula de tabela virou uma linha começando com TAB
// (a primeira célula da tabela vem sem TAB). Aqui as células são juntadas de novo e as colunas
// são deduzidas pelo padrão: número, texto curto ou texto longo se repetem a cada N células.
const cellKind = c => (/^[-—–]$/.test(c) ? '*' : /^[-+−]?\d+([.,]\d+)?%?$|^\d*d\d+(\s*\+\s*\d*d?\d+)*$/.test(c) ? 'n' : c.length < 40 && !c.includes('\n') ? 's' : 'l');
// tabelas cujo cabeçalho diz o número de colunas (o padrão das células não basta)
const BOOK_TABLE_HEADS = [['Efeito', 'Descrição', 'Duração/Dificuldade']];
function tableShape(cells) {
  const forced = BOOK_TABLE_HEADS.find(h => h.every((x, j) => cells[j] === x));
  if (forced) return { n: forced.length, header: true };
  const kinds = cells.map(cellKind); let best = null;
  for (let n = 2; n <= 8 && n <= cells.length / 2; n++) {
    const rows = []; for (let i = n; i + n <= cells.length; i += n) rows.push(kinds.slice(i, i + n));
    if (!rows.length) continue;
    // padrão mais comum das linhas de dados; '*' (traço) combina com qualquer coisa
    const match = (r, p) => r.every((k, j) => k === '*' || p[j] === '*' || k === p[j]);
    let pat = null, hits = 0;
    rows.forEach(p => { const h = rows.filter(r => match(r, p)).length; if (h > hits) { hits = h; pat = p; } });
    const leftover = cells.length - n * (rows.length + 1);
    const score = hits / rows.length - (leftover ? 0.15 : 0);
    // precisa de alguma variação entre as colunas (senão qualquer N serve)
    const varied = new Set(pat).size > 1 || n === 2;
    if (varied && score >= 0.7 && rows.length >= 2 && (!best || score > best.score + 0.01)) best = { n, score, pat };
  }
  if (!best) return null;
  const n = best.n; const head = kinds.slice(0, n);
  const header = head.every(k => k !== 'n') && head.some(k => k === 's') && !head.every((k, j) => k === '*' || best.pat[j] === '*' || k === best.pat[j]);
  return { n, header };
}
function bookBlocks(text) {
  const out = []; let cells = null; const lines = text.split('\n');
  const flush = () => {
    if (!cells) return; const all = cells; cells = null;
    // célula curta terminando em ":" no meio da tabela é um subtítulo que ocupa a linha inteira
    const isSec = x => x.length <= 42 && /:$/.test(x) && !x.includes('\n');
    const c = all.filter((x, k) => !(k > 0 && isSec(x)));
    const shape = c.length >= 4 ? tableShape(c) : null;
    if (shape) {
      const rows = []; let row = [];
      all.forEach((x, k) => {
        if (k > 0 && isSec(x)) { if (row.length) { rows.push(row); row = []; } rows.push({ sec: x.replace(/:$/, '') }); return; }
        row.push(x); if (row.length === shape.n) { rows.push(row); row = []; }
      });
      // sobra no fim que não fecha uma linha: vira texto normal depois da tabela
      out.push({ t: 'table', v: rows, head: shape.header });
      row.forEach(x => out.push(x.length < 40 ? { t: 'h6', v: x } : { t: 'p', v: x }));
    } else all.forEach(x => out.push(x.length < 40 && !x.includes('\n') ? { t: 'h6', v: x } : { t: 'p', v: x }));
  };
  // dentro de uma tabela, a próxima linha com TAB vem em até 8 linhas (sem cruzar separador ____)?
  const tabSoon = i => { for (let j = i + 1; j < lines.length && j - i <= 8; j++) { const t = lines[j].trim(); if (/^_{5,}$/.test(t)) return false; if (/^\t\S/.test(lines[j])) return true; if (/^[*•]/.test(t) || (t.length <= 42 && /:$/.test(t))) return false; } return false; };
  lines.forEach((raw, i) => {
    const tab = /^\t/.test(raw); const l = raw.trim();
    if (!l && cells && cells.length >= 2 && tabSoon(i)) return; // linha em branco dentro de uma célula
    if (!l || /^_{5,}$/.test(l)) { flush(); return; }
    if (tab) {
      if (!cells) {
        cells = [];
        // a primeira célula da tabela vem sem TAB na linha de cima
        const prev = out[out.length - 1]; const prevRaw = (lines[i - 1] || '').trim();
        if (prev && (prev.t === 'p' || prev.t === 'h5') && prev.v === prevRaw.replace(/^[*•]\s*/, '') && prevRaw.length <= 40 && !/:$/.test(prevRaw)) { out.pop(); cells.push(prevRaw); }
      }
      cells.push(l); return;
    }
    // linha sem TAB no meio de uma tabela (entre duas linhas com TAB): continuação da célula de cima
    if (cells && cells.length >= 2 && !/^[*•]/.test(l) && tabSoon(i)) { cells[cells.length - 1] += '\n' + l; return; }
    flush();
    // imagem: ![legenda](link)
    const im = /^!\[([^\]]*)\]\((\S+?)\)$/.exec(l);
    if (im) { out.push({ t: 'img', v: im[1], src: im[2] }); return; }
    const isSub = l.length <= 42 && /:$/.test(l) && !/^\*/.test(l);
    out.push({ t: isSub ? 'h5' : /^[*•]/.test(l) ? 'li' : 'p', v: l.replace(/^[*•]\s*/, '') });
  });
  flush(); return structureBlocks(out);
}
// ── Estrutura do capítulo ──
// O documento não marca seções: os títulos são linhas curtas soltas ("Rodada e Turno", "Marcos do Guardião"),
// cada vantagem é um nome terminando em emoji seguido da descrição e de "Peso N". Aqui isso vira
// seção (h3), cartão de vantagem (perk), opção numerada (opt), linha de valores (stats) e rótulo em destaque (lead).
const EMOJI_END = /\s*((?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|️|‍)+)$/u;
const headLike = b => b && b.t === 'p' && b.v.length >= 3 && b.v.length <= 48 && /^\p{Lu}/u.test(b.v) && !/[.:;,]$/.test(b.v) && !b.v.includes(':')
  && !/^Peso\s*\d/i.test(b.v) && b.v.split(/\s+/).length <= 7 && !EMOJI_END.test(b.v);
// título de seção: linha com cara de título que não está no meio de uma lista de linhas curtas
const isHeading = (b, prev, next) => headLike(b) && !!next && !headLike(next) && !headLike(prev) && !(next.t === 'p' && next.v.length < 30 && !/[.:]$/.test(next.v) && !EMOJI_END.test(next.v));
const STATS_RE = /^(?:\p{Lu}[\p{L} ]{1,24}:\s*[^\s:]+\s*){2,}$/u;
// títulos que sempre abrem uma seção (com ou sem ":" no texto); depois de um deles, título solto vira subtítulo
const SECTION_P = /^(Resumo da Linhagem|Características e Habilidades|Crescimento d[ae] Linhagem|Modos de se tornar.*|Cosmos Blessing|Invocação de Demônios|Essência de Él|Sintonias)$/;
// só para linhas terminadas em ":" (os nomes de elemento também são nomes de perícia, como "Cura")
const SECTION_RE = /^(Resumo da Linhagem|Características e Habilidades|Crescimento d[ae] Linhagem|Modos de se tornar.*|Cosmos Blessing|Invocação de Demônios|Essência de Él|Sintonias|Mutação|Ultimates|Conjunto de Vantagens|Evolutivos|Complexos|Fogo|Gelo|Terra|Vento|Trovão|Psíquico|Luz|Escuridão|Almighty|Impacto|Corte|Perfurante|Efeito de status|Debuffs|Buffs|Cura|Passivas|Especial|Habilidades Automáticas|Afinidades Mágicas|Efeitos de Status Negativos|Demônios|Magnetita|COMP|Makai|Universo Central|Poder Único|Informações Gerais sobre Habilidades|Cada habilidade possui uma categoria)$/;
function refineBlock(b) {
  if (b.t !== 'p' && b.t !== 'li') return b;
  const v = b.v;
  // "Tier 1; MP: 6; TdC: 0"
  const segs = v.split(/\s*;\s*/).filter(Boolean);
  if (b.t === 'p' && segs.length >= 2 && segs.every(s => /^(Tier\s*\d+|\p{Lu}[\p{L}]{0,12}:\s*\S+)$/u.test(s))) return { t: 'stats', v: segs.map(s => { const m = /^(.+?)(?::\s*|\s+)(\S+)$/.exec(s); return [m[1], m[2]]; }) };
  if (b.t === 'p' && STATS_RE.test(v)) return { t: 'stats', v: [...v.matchAll(/(\p{Lu}[\p{L} ]{1,24}):\s*([^\s:]+)/gu)].map(m => [m[1].trim(), m[2]]) };
  const o = b.t === 'p' && /^(\d{1,2})\s*(?:[.)]|[-–—])\s+(.+)$/s.exec(v);
  if (o) return { t: 'opt', n: o[1], v: o[2] };
  const l = /^([^:]{2,42}):\s+(\S.*)$/s.exec(v);
  if (l && l[1].split(/\s+/).length <= 6 && !/[.;]/.test(l[1])) return { ...b, lead: l[1], v: l[2] };
  // "Agi - Dispara pequenas labaredas…": nome em destaque
  const d = /^(\p{Lu}[^-–—:.;,]{1,30}?) [-–—] (\S.{20,})$/su.exec(v);
  if (d && d[1].split(/\s+/).length <= 4) return { ...b, lead: d[1], sep: ' —', v: d[2] };
  if (b.t === 'p' && /:$/.test(v) && v.length <= 90) return { t: 'p', cls: 'lead-in', v };
  return b;
}
function structureBlocks(blocks) {
  const out = []; let perk = null, promoted = false;
  const closePerk = () => { if (perk) { out.push(perk); perk = null; } };
  // só é vantagem se um "Peso N" aparecer antes do próximo nome com emoji
  const hasPeso = i => { for (let j = i + 1; j < blocks.length && j <= i + 15; j++) { const v = blocks[j].t === 'p' ? blocks[j].v : ''; if (/^Peso\s*\d+$/i.test(v)) return true; if (EMOJI_END.test(v) || blocks[j].t === 'h5') return false; } return false; };
  blocks.forEach((b, i) => {
    if (b.t === 'p') {
      const pm = /^Peso\s*(\d+)$/i.exec(b.v);
      if (pm && perk) { perk.peso = +pm[1]; closePerk(); return; }
      const em = b.v.length <= 52 && /^\p{Lu}/u.test(b.v) ? EMOJI_END.exec(b.v) : null;
      if (em && !/[.:;,]/.test(b.v.slice(0, em.index)) && hasPeso(i)) { closePerk(); perk = { t: 'perk', name: b.v.slice(0, em.index).trim(), icon: em[1], body: [] }; return; }
      if (isHeading(b, blocks[i - 1], blocks[i + 1])) { closePerk(); const top = SECTION_P.test(b.v); if (top) promoted = true; out.push({ t: top || !promoted ? 'h3' : 'h5', v: b.v }); return; }
    }
    if (b.t === 'h5' && SECTION_RE.test(b.v.replace(/:$/, ''))) { closePerk(); promoted = true; out.push({ t: 'h3', v: b.v.replace(/:$/, '') }); return; }
    if (b.t === 'table' || b.t === 'h5') closePerk();
    (perk ? perk.body : out).push(refineBlock(b));
  });
  closePerk(); return out;
}
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// busca sem ligar para acento nem maiúscula: "pericia" acha "Perícia"
const ACCENT_CLASS = { a: '[aáàâãä]', e: '[eéèêë]', i: '[iíìîï]', o: '[oóòôõö]', u: '[uúùûü]', c: '[cç]', n: '[nñ]' };
const accentRe = (q, flags = 'gi') => new RegExp([...fold(q)].map(ch => ACCENT_CLASS[ch] || reEsc(ch)).join(''), flags);
// marca as ocorrências sem quebrar o HTML escapado (procura no texto puro, escapa cada pedaço)
function markText(s, re) {
  let out = '', last = 0; re.lastIndex = 0; let m;
  while ((m = re.exec(s))) { if (!m[0]) { re.lastIndex++; continue; } out += esc(s.slice(last, m.index)) + `<mark>${esc(m[0])}</mark>`; last = m.index + m[0].length; }
  return out + esc(s.slice(last));
}
function blockHTML(b, fmtT) {
  const cell = (c, tag) => `<${tag}>${c.split('\n').map(fmtT).join('<br>')}</${tag}>`;
  const lead = b.lead ? `<b class="lead">${fmtT(b.lead)}${b.sep || ':'}</b> ` : '';
  return b.t === 'h5' ? `<h4>${fmtT(b.v.replace(/:$/, ''))}</h4>`
    : b.t === 'h6' ? `<p class="lbl">${fmtT(b.v)}</p>`
    : b.t === 'table' ? `<div class="tscroll"><table class="t btable ${b.head ? 'h' : ''}">${b.head ? `<thead><tr>${b.v[0].map(c => cell(c, 'th')).join('')}</tr></thead>` : ''}<tbody>${b.v.slice(b.head ? 1 : 0).map(r => r.sec ? `<tr class="sec"><td colspan="${b.v[0].length}">${fmtT(r.sec)}</td></tr>` : `<tr>${r.map(c => cell(c, 'td')).join('')}</tr>`).join('')}</tbody></table></div>`
    : b.t === 'cells' ? `<div class="cells">${b.v.map(c => `<span>${fmtT(c)}</span>`).join('')}</div>`
    : b.t === 'perk' ? `<div class="perk"><div class="perk-h"><span class="perk-ic">${esc(b.icon)}</span><b>${fmtT(b.name)}</b>${b.peso ? `<span class="tag peso p${b.peso}">PESO ${b.peso}</span>` : ''}</div>${b.body.map(x => blockHTML(x, fmtT)).join('')}</div>`
    : b.t === 'stats' ? `<div class="statline">${b.v.map(([k, x]) => `<span><i>${fmtT(k)}</i><b>${fmtT(x)}</b></span>`).join('')}</div>`
    : b.t === 'opt' ? `<p class="opt"><span class="n">${esc(b.n)}</span><span>${fmtT(b.v)}</span></p>`
    : b.t === 'img' ? figureHTML({ src: b.src, cap: b.v })
    : b.t === 'li' ? `<p class="li">${lead}${fmtT(b.v)}</p>` : `<p${b.cls ? ` class="${b.cls}"` : ''}>${lead}${fmtT(b.v)}</p>`;
}
// ilustração; del = "título|id" para o mestre poder tirar
const figureHTML = (im, del = '') => `<figure class="bimg"><img src="${esc(im.src)}" alt="${esc(im.cap || '')}" loading="lazy">${im.cap ? `<figcaption>${esc(im.cap)}</figcaption>` : ''}${del ? `<button class="btn ghost ico bimg-del" data-act="bimg-del" data-arg="${esc(del)}" title="Tirar a imagem" aria-label="Tirar a imagem">×</button>` : ''}</figure>`;
// cada título de seção abre uma caixa que vai até o próximo título.
// imgs: ilustrações do mestre presas ao começo do capítulo (at '') ou ao começo de uma seção (at = título da seção)
function blocksHTML(blocks, fmtT = hl, imgs = [], chTitle = '') {
  const M = !!chTitle && isMaster(); const used = new Set();
  const figs = at => imgs.filter(im => (im.at || '') === at).map(im => { used.add(im.id); return figureHTML(im, M ? chTitle + '|' + im.id : ''); }).join('');
  let html = figs(''), open = false;
  blocks.forEach(b => {
    if (b.t === 'h3') { html += (open ? '</div></section>' : '') + `<section class="bsec"><h3 class="bsh">${fmtT(b.v)}</h3><div class="bsec-b">${figs(b.v)}`; open = true; }
    else html += blockHTML(b, fmtT);
  });
  html += open ? '</div></section>' : '';
  // seção que sumiu depois de uma edição: a imagem vai para o fim
  return html + imgs.filter(im => !used.has(im.id)).map(im => figureHTML(im, M ? chTitle + '|' + im.id : '')).join('');
}
const bookImgs = title => (S.db.bookImgs || {})[title] || [];
const blockText = b => (b.t === 'table' ? b.v.map(r => (r.sec ? r.sec : r.join(' '))).join(' ') : b.t === 'cells' ? b.v.join(' ')
  : b.t === 'perk' ? [b.name, ...b.body.map(blockText)].join(' ') : b.t === 'stats' ? b.v.map(x => x.join(': ')).join(' ')
  : b.t === 'opt' ? b.n + '. ' + b.v : b.t === 'img' ? b.v || '' : (b.lead ? b.lead + (b.sep || ':') + ' ' : '') + b.v);
SCREENS.book = {
  render() {
    const chs = bookChapters(); const q = (UI.bookQ || '').trim(); const ci = clamp(UI.bookCh ?? 0, 0, chs.length - 1); const ch = chs[ci];
    const re = q ? accentRe(q) : null;
    const fmtT = s => (re ? markText(s, re) : hl(s));
    const body = blocksHTML(ch.blocks, fmtT, bookImgs(ch.title), ch.title);
    // índice agrupado
    const toc = chs.map(c => `<a href="#" class="${c.i === ci ? 'on' : ''} ${c.parent ? 'sub' : ''}" data-act="book-ch" data-arg="${c.i}">${esc(c.name)}${c.edited ? ' <span class="tag ye">EDITADO</span>' : ''}${c.custom ? ' <span class="tag gr">NOVO</span>' : ''}</a>`).join('');
    let results = '';
    if (q) {
      const rq = accentRe(q, 'i'); const hits = [];
      chs.forEach(c => { const n = c.blocks.filter(b => rq.test(blockText(b))).length + (rq.test(c.name) ? 1 : 0); if (n) hits.push({ c, n }); });
      results = `<div class="win rivet"><h2>BUSCA: "${esc(q)}"</h2>${hits.length ? hits.map(h => `<a href="#" class="hit ${h.c.i === ci ? 'on' : ''}" data-act="book-ch" data-arg="${h.c.i}">${esc(h.c.name)} <span class="ye">${h.n}</span></a>`).join('') : '<p class="mut">Nada encontrado.</p>'}
        <p><a href="#" data-act="book-clear">limpar busca</a></p></div>`;
    }
    const prev = chs[ci - 1], next = chs[ci + 1];
    const nav = `<div class="row sb booknav">${prev ? `<button class="btn ghost" data-act="book-ch" data-arg="${ci - 1}">◀ ${esc(prev.name)}</button>` : '<span></span>'}<span class="dim small">${ci + 1} / ${chs.length}</span>${next ? `<button class="btn ghost" data-act="book-ch" data-arg="${ci + 1}">${esc(next.name)} ▶</button>` : '<span></span>'}</div>`;
    return `<div class="grid side bookgrid"><div class="booktoc-wrap">
        <div class="win rivet"><h2>CAPÍTULOS</h2>
          <form class="row" data-act-submit="book-search"><input type="search" class="grow1" id="bookq" placeholder="Buscar no livro" value="${esc(q)}" aria-label="Buscar no livro"><button class="btn" type="submit">BUSCAR</button></form>
          <select class="full mobile-only" data-act-change="book-ch-sel" aria-label="Capítulo">${chs.map(c => opt(c.i, ci, (c.parent ? '— ' : '') + c.name)).join('')}</select>
          <div class="toc desktop-only">${toc}</div>
          ${isMaster() ? '<button class="btn grn" data-act="book-new" style="margin-top:8px">+ NOVO CAPÍTULO</button>' : ''}</div>${results}</div>
      <div><div class="win rivet book"><div class="row sb"><h2 class="chap">${ch.parent ? `<span class="dim">${esc(chapTitle(ch.parent))} ›</span> ` : ''}${esc(ch.name)}</h2>${isMaster() ? `<div class="row"><button class="btn ghost" data-act="bimg-add" data-arg="${ci}">+ IMAGEM</button><button class="btn ylw" data-act="book-edit" data-arg="${ci}">EDITAR CAPÍTULO</button></div>` : ''}</div>
        ${nav}<div class="bookbody">${body || '<p class="mut">Capítulo vazio.</p>'}${(BOOK_ADDENDA[ch.title] || []).map(a => `<div class="addendum"><b class="ye">ADENDO DO APP</b> ${fmtT(a)}</div>`).join('')}</div>${nav}</div></div></div>`;
  }
};
// troca de capítulo: o índice fica onde estava; só a página sobe se o começo do capítulo ficou fora da tela
ACT['book-ch'] = el => {
  UI.bookCh = +el.dataset.arg; refresh();
  const b = document.querySelector('.book'); if (b && b.getBoundingClientRect().top < 0) b.scrollIntoView({ block: 'start' });
};
ACT['book-ch-sel'] = el => { UI.bookCh = +el.value; refresh(); };
ACT['book-search'] = () => {
  const q = document.getElementById('bookq').value.trim(); UI.bookQ = q;
  if (q) { const rq = accentRe(q, 'i'); const c = bookChapters().find(c => rq.test(c.text) || rq.test(c.name)); if (c) UI.bookCh = c.i; }
  refresh();
};
ACT['book-q'] = el => { UI.bookQ = el.value; refresh(); };
ACT['book-clear'] = () => { UI.bookQ = ''; refresh(); };
ACT['book-edit'] = el => {
  if (!isMaster()) return; const ch = bookChapters()[+el.dataset.arg];
  openModal(`<h2>EDITAR · ${esc(ch.name)}</h2><p class="tiny dim">Uma linha por parágrafo. Linha curta sozinha, sem pontuação, abre uma seção; linha curta terminando em ":" vira subtítulo; nome terminando em emoji seguido de "Peso N" vira cartão de vantagem; "1." ou "1 -" vira opção numerada; linha começando com TAB vira célula de tabela; "*" vira item de lista.</p>
    <textarea id="bk-text" rows="20" class="mono">${esc(ch.text)}</textarea>
    <p class="tiny dim">Imagem no meio do texto: uma linha <code>![legenda](https://link-da-imagem)</code>. Para enviar um arquivo, use o botão + IMAGEM do capítulo.</p>
    ${ch.custom ? `<label class="f"><span>TÍTULO</span><input type="text" id="bk-title" value="${esc(ch.title)}"></label>` : ''}
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="book-save" data-arg="${ch.i}">SALVAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button><button class="btn ghost" data-act="book-tpl-insert" title="Acrescenta no fim do texto um exemplo de cada formato">+ COLAR MODELO</button><span class="grow"></span>
      ${ch.edited ? `<button class="btn red" data-act="book-revert" data-arg="${ch.i}">VOLTAR AO TEXTO ORIGINAL</button>` : ''}${ch.custom ? `<button class="btn red" data-act="book-del" data-arg="${ch.i}">APAGAR CAPÍTULO</button>` : ''}</div>`);
};
ACT['book-tpl-insert'] = () => { const t = document.getElementById('bk-text'); if (t) t.value = (t.value.trim() ? t.value.replace(/\s+$/, '') + '\n\n' : '') + BOOK_TEMPLATE; };
// capítulo novo (mestre): título, onde fica no índice e se começa pelo modelo
ACT['book-new'] = () => {
  if (!isMaster()) return; const tops = bookChapters().filter(c => !c.parent);
  openModal(`<h2>NOVO CAPÍTULO</h2><div class="grid g2" style="gap:8px">
    <label class="f"><span>TÍTULO</span><input type="text" id="bn-title" placeholder="Ex.: Facções de Tóquio"></label>
    <label class="f"><span>DENTRO DE</span><select id="bn-parent"><option value="">— capítulo próprio (no fim do índice)</option>${tops.map(c => `<option value="${esc(c.title)}">${esc(c.name)}</option>`).join('')}</select></label></div>
    <label class="row" style="gap:6px;margin-top:6px"><input type="checkbox" id="bn-tpl" checked> Começar pelo MODELO (um exemplo de cada formato: seção, rótulo, opções numeradas, valores, lista, vantagem com peso, tabela e imagem)</label>
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="book-new-ok">CRIAR E EDITAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['book-new-ok'] = () => {
  if (!isMaster()) return; const title = document.getElementById('bn-title').value.trim();
  if (!title) { toast('Dê um título ao capítulo.', 'bad'); return; }
  if (bookChapters().some(c => c.title === title)) { toast('Já existe um capítulo com esse título.', 'bad'); return; }
  const n = { id: uid(), title, parent: document.getElementById('bn-parent').value || null, text: document.getElementById('bn-tpl').checked ? BOOK_TEMPLATE : '' };
  (S.db.bookNew ||= []).push(n); BOOK_CHAPS = null; saveState(); closeModal();
  const ch = bookChapters().find(c => c.custom === n.id); UI.bookCh = ch.i; refresh(); ACT['book-edit']({ dataset: { arg: String(ch.i) } });
};
ACT['book-del'] = el => {
  if (!isMaster()) return; const ch = bookChapters()[+el.dataset.arg]; if (!ch?.custom) return;
  askConfirm(`Apagar o capítulo "${ch.name}" e as imagens dele? Isso não pode ser desfeito (faça um backup antes se quiser guardar).`, 'APAGAR', () => {
    S.db.bookNew = (S.db.bookNew || []).filter(n => n.id !== ch.custom); if (S.db.bookImgs) delete S.db.bookImgs[ch.title];
    BOOK_CHAPS = null; UI.bookCh = Math.max(0, ch.i - 1); saveState(); closeModal(); refresh();
  });
};
// ── ilustrações do mestre (arquivo reduzido ou link), presas ao começo do capítulo ou de uma seção ──
ACT['bimg-add'] = el => {
  if (!isMaster()) return; const ch = bookChapters()[+el.dataset.arg]; const secs = ch.blocks.filter(b => b.t === 'h3').map(b => b.v);
  openModal(`<h2>IMAGEM · ${esc(ch.name)}</h2><div data-chap="${ch.i}" id="bimg-form">
    <div class="grid g2" style="gap:8px"><label class="f"><span>ONDE</span><select id="bi-at"><option value="">Começo do capítulo</option>${secs.map(s => `<option value="${esc(s)}">Seção: ${esc(s)}</option>`).join('')}</select></label>
      <label class="f"><span>LEGENDA (opcional)</span><input type="text" id="bi-cap"></label></div>
    <div class="row" style="margin-top:8px"><label class="btn grn">ENVIAR ARQUIVO<input type="file" accept="image/*" data-act-change="bimg-file" data-arg="${ch.i}" hidden></label>
      <span class="dim">ou</span><input type="url" id="bi-url" class="grow1" placeholder="https://link-da-imagem"><button class="btn" data-act="bimg-url" data-arg="${ch.i}">USAR LINK</button></div>
    <p class="tiny dim">O arquivo é reduzido (até 720 px de altura) e fica salvo neste navegador e nos backups. Imagens de link só aparecem com internet.</p>
    <div class="row"><button class="btn ghost" data-act="modal-close">FECHAR</button></div></div>`);
};
function bookImgPush(ci, src) {
  const ch = bookChapters()[ci]; const im = { id: uid(), src, at: document.getElementById('bi-at')?.value || '', cap: document.getElementById('bi-cap')?.value.trim() || '' };
  ((S.db.bookImgs ||= {})[ch.title] ||= []).push(im); saveState(); closeModal(); toast('Imagem adicionada.', 'ok'); refresh();
}
ACT['bimg-file'] = el => { if (!isMaster()) return; const f = el.files[0]; el.value = ''; if (!f) return; const ci = +el.dataset.arg; resizeImage(f, 720, url => bookImgPush(ci, url)); };
ACT['bimg-url'] = el => { if (!isMaster()) return; const v = document.getElementById('bi-url').value.trim(); if (!/^https?:\/\//i.test(v)) { toast('Use um link http(s).', 'bad'); return; } bookImgPush(+el.dataset.arg, v); };
ACT['bimg-del'] = el => {
  if (!isMaster()) return; const [title, id] = el.dataset.arg.split('|');
  askConfirm('Tirar esta imagem do livro?', 'TIRAR', () => { if (S.db.bookImgs?.[title]) S.db.bookImgs[title] = S.db.bookImgs[title].filter(x => x.id !== id); saveState(); refresh(); });
};
ACT['book-save'] = el => {
  if (!isMaster()) return; const ch = bookChapters()[+el.dataset.arg]; const text = document.getElementById('bk-text').value;
  if (ch.custom) {
    const n = (S.db.bookNew || []).find(x => x.id === ch.custom); if (!n) return; n.text = text;
    const t = document.getElementById('bk-title')?.value.trim();
    if (t && t !== n.title) { if (bookChapters().some(c => c.title === t)) { toast('Já existe um capítulo com esse título.', 'bad'); return; } if (S.db.bookImgs?.[n.title]) { S.db.bookImgs[t] = S.db.bookImgs[n.title]; delete S.db.bookImgs[n.title]; } n.title = t; }
  } else (S.db.book ||= {})[ch.title] = text;
  BOOK_CHAPS = null; saveState(); closeModal(); toast('Capítulo salvo.', 'ok'); refresh();
};
ACT['book-revert'] = el => { if (!isMaster()) return; const ch = bookChapters()[+el.dataset.arg]; if (S.db.book) delete S.db.book[ch.title]; BOOK_CHAPS = null; saveState(); closeModal(); refresh(); };
