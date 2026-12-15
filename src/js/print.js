// ═══ IMPRESSÃO: folha da linhagem e folhas de demônios ═══
// Folha 1 e 2 ficam em sheet.js. Aqui:
//  · folha da linhagem: recursos, slots e as ferramentas próprias de cada linhagem (uma versão para cada uma das 8);
//  · folhas de demônios: 3 por página, com atributos, afinidades e skills inteiras (antes ficavam espremidos na folha 2).

const PS_DEMONS_PER_PAGE = 3;
const psEsc = (blank, x) => (blank ? '' : esc(x == null ? '' : String(x)));
const psRows = (n, cols) => Array.from({ length: n }, () => `<tr>${'<td></td>'.repeat(cols)}</tr>`).join('');
const psPad = (arr, n, blank) => { const a = blank ? [] : arr.slice(); while (a.length < n) a.push(null); return a; };
const psF2 = (label, val) => `<div class="ps-f2"><i>${label}</i><span>${val}</span></div>`;
const psPanel = (t, body) => `<section class="ps-panel"><h3>${t}</h3>${body}</section>`;
function psTable(head, rows, n) {
  const th = head.map(h => `<th>${h}</th>`).join('');
  return `<table class="ps-t"><thead><tr>${th}</tr></thead><tbody>${rows.join('')}${psRows(Math.max(0, n - rows.length), head.length)}</tbody></table>`;
}

// ── folha da linhagem ──
function printLineageHTML(c, mode = 'full') {
  const blank = mode === 'blank', live = mode === 'full'; const L = lineageOf(c); const d = derived(c);
  const v = x => psEsc(blank, x); const cur = x => (live ? v(x) : '');
  const res = [...(L.magn ? [['MAGn', c.magn.cur, d.magnMax]] : []), ...(L.res || []).map(r => [r.n, c.res[r.k], resMaxOf(c, r)])];
  const resHTML = res.map(([n, a, m]) => `<div class="ps-hm"><b>${esc(n)}</b>${psF2('Atual:', cur(fmt(num(a))))}`
    + `  ${psF2('Máx:', m == null ? '' : v(fmt(m)))}</div>`).join('');
  const sec = (g, k, x) => `<div class="ps-sec"><span>${g}</span><b>${k}</b><em>${v(x)}</em></div>`;
  const dl = demonLimits(c);
  const strip = `<section class="ps-strip"><div class="ps-f"><b>Personagem:</b><span>${v(c.name)}</span></div>
    <div class="ps-f"><b>Linhagem:</b><span>${esc(L.n)}</span></div><div class="ps-f"><b>Nv.:</b><span>${v(c.level)}</span></div></section>`;
  const resPanel = `<div class="ps-panel"><h3>✧ Recursos da Linhagem</h3><div class="ps-in">${resHTML || '<p class="ps-rule">Sem recurso próprio.</p>'}
    ${psF2('PP base:', esc(L.pp))}${dl ? psF2('Demônios:', `${esc(dl.summoned)} invocado(s) · ${v(dl.stock)} no estoque`) : ''}</div></div>`;
  return `<div class="ps ps2 ps-lin">${PS_HEAD}${strip}
  ${psPanel(`✦ ${esc(L.n)} · regras de bolso`, `<p class="ps-in ps-rule">${esc(L.note || '')}</p>`)}
  <section class="ps-2 ps-pad">${resPanel}
    <div class="ps-panel"><h3>⛨ Slots de Habilidade</h3>${sec('⚡', 'Ativas', d.slots.A)}${sec('◇', 'Passivas', d.slots.P)}
      ${sec('✧', 'Automáticas', d.slots.Au)}</div></section>
  ${printLineageTools(c, L, blank, live)}
  ${psPanel('✎ Anotações da Linhagem', '<p class="ps-lines ps-notes"></p>')}
  <footer class="ps-foot">◆</footer></div>`;
}
const resMaxOf = (c, r) => (r.k === 'SP' ? spMaxOf(c) : r.k === 'EL' ? elMaxOf(c) : r.max ?? null);
// a parte que muda de linhagem para linhagem
function printLineageTools(c, L, blank, live) {
  if (L.keys) return psKeys(c, blank);
  if (L.atma) return psAtma(c, blank, live);
  if (L.traits) {
    const rows = blank ? [] : c.dtraits.map(t => `<tr><td><b>${esc(t.name)}</b></td><td class="ps-c">${esc(t.lv ?? '')}</td>`
      + `<td><small>${esc(t.text || t.d || '')}</small></td></tr>`);
    const title = `✿ Características de Demônios <small>(raça ${psEsc(blank, c.thenRace)} · ${L.traits} slots)</small>`;
    return psPanel(title, psTable(['Característica', 'Nv', 'Efeito'], rows, L.traits + 2));
  }
  if (L.n === 'Demi-Fiend') {
    const sk = m => m.skills.map(s => `${s.name} ${fmt(s.paid)}/${fmt(s.ap)}`).join(', ');
    const rows = blank ? [] : c.mantras.map(m => `<tr><td><b>${esc(m.name)}</b></td><td><small>${esc(sk(m))}</small></td></tr>`);
    return psPanel('☯ Mantras <small>(skill: AP pago / AP total)</small>', psTable(['Mantra', 'Skills'], rows, 8));
  }
  if (L.n === 'Elysium Traveler') {
    const rows = blank ? [] : (c.lin.blessings || []).map(b => `<tr><td class="ps-c">${esc(b.lv)}</td><td>Mutação ${esc(b.r)}</td>
      <td><small>${esc(MUTATIONS[b.r - 1] || '')}</small></td></tr>`);
    return psPanel('✺ Bênçãos de Elysium <small>(níveis 5, 10 e 15)</small>', psTable(['Nv', 'Bênção', 'Efeito'], rows, 3));
  }
  if (L.n === 'Star Summoner') {
    const rows = blank ? [] : c.skills.filter(s => num(s.up)).map(s => `<tr><td><b>${esc(s.name)}</b></td><td class="ps-c">+${esc(s.up)}</td>
      <td><small>${esc(s.upNote || '')}</small></td></tr>`);
    return psPanel('★ Melhorias de Skill <small>(5 SP × tier)</small>', psTable(['Skill', 'Melhoria', 'O que mudou'], rows, 8));
  }
  if (L.demons) {
    const rows = blank ? [] : c.demons.map(x => `<tr><td><b>${esc(x.name)}</b></td><td class="ps-c">${fmt(num(x.magnCost))}</td>
      <td class="ps-c">${fmt(num(x.maccaCost))}</td><td class="ps-c">${live && x.summoned ? '✔' : ''}</td></tr>`);
    return psPanel('☗ Contratos e Invocação', psTable(['Demônio', 'Custo MAGn', 'Custo Macca', 'Invocado'], rows, 8));
  }
  return psPanel('◎ Persona', psTable(['Persona / Arcana', 'Nv', 'Skills'], [], 6));
}
function psKeys(c, blank) {
  const sk = k => k.skills.map(s => `${s.name}${s.learned ? ' ✔' : ` (${fmt(s.magn)} MAGn)`}`).join(', ');
  const rows = blank ? [] : c.keys.map(k => `<tr><td><b>${esc(k.name)}</b></td><td class="ps-c">${esc(k.lv)}</td>
    <td><small>${esc(k.traits.join(', '))}</small></td><td><small>${esc(sk(k))}</small></td></tr>`);
  const head = ['Chave', 'Nv', 'Características', 'Skills (✔ aprendida)'];
  return psPanel(`⚿ Demon Keys <small>(${blank ? '' : keySlots(c)} slots)</small>`, psTable(head, rows, 8));
}
function psAtma(c, blank, live) {
  const at = ATTR_KEYS.map(k => `<div class="ps-av"><i>${k}</i><span>${blank ? '' : sign(num(c.atmaDelta[k]))}</span></div>`).join('');
  const pic = blank ? '' : c.atmaPortrait || c.atmaToken || '';
  return psPanel('✷ Forma Atma', `<div class="ps-atma"><div class="ps-pic">${pic ? `<img src="${esc(pic)}" alt="">` : ''}</div>
    <div class="ps-in"><p class="ps-rule">Atributos somados na forma transformada:</p><div class="ps-atma-at">${at}</div>
    ${psF2('Transformado:', live ? (c.atmaForm ? 'sim' : 'não') : '')}</div></div>`);
}

// ── folhas de demônios (3 por página) ──
function printDemonsHTML(c, mode = 'full') {
  const blank = mode === 'blank'; const list = psPad(c.demons, blank ? PS_DEMONS_PER_PAGE : 0, blank);
  const pages = []; for (let i = 0; i < list.length; i += PS_DEMONS_PER_PAGE) pages.push(list.slice(i, i + PS_DEMONS_PER_PAGE));
  return pages.map((pg, i) => `<div class="ps ps2 ps-dmpage">${PS_HEAD}
    <section class="ps-strip"><div class="ps-f"><b>Demônios de:</b><span>${psEsc(blank, c.name)}</span></div>
      <div class="ps-f"><b>Folha:</b><span>${i + 1} / ${pages.length}</span></div></section>
    ${pg.map(x => printDemonCard(x, mode)).join('')}<footer class="ps-foot">◆</footer></div>`).join('');
}
function printDemonCard(x, mode) {
  const live = mode === 'full'; const img = x ? x.token || demonImg(x) : ''; const co = x ? demonCoef(x) : null;
  const atv = k => (x ? `${num(x.attrs[k])} <small>${sign(attrMod(num(x.attrs[k])))}</small>` : '');
  const at = ATTR_KEYS.map(k => `<div class="ps-av"><i>${k}</i><span>${atv(k)}</span></div>`).join('');
  const afv = a => { const r = x?.aff?.[a] || {}; return x ? `${r.rel ? esc(r.rel) : ''}${num(r.v) ? ' ' + sign(num(r.v)) : ''}` : ''; };
  const aff = AFFS.map(a => `<div class="ps-dmaf"><b>${esc(affName(a))}</b><span>${afv(a)}</span></div>`).join('');
  const rows = (x?.skills || []).filter(s => !s.reserve).map(s => `<tr><td><b>${esc(s.name)}</b><br>`
    + `<small>${esc(s.category || '')}${s.tier ? ' · T' + esc(s.tier) : ''}</small></td><td class="ps-c">${esc(skillCostLabel(x, s).text)}</td>`
    + `<td>${esc(s.formula || '')}</td><td><small>${esc(String(s.desc || '').slice(0, 220))}</small></td></tr>`);
  const hm = k => (x ? `${live ? fmt(num(x[k].cur)) : ''} / ${fmt(num(x[k].max))}` : ' / ');
  const title = x ? `${esc(x.name)} <small>${esc(x.race || '')}${x.sub ? ' / ' + esc(x.sub) : ''} · Nv ${esc(x.level)}</small>` : 'Demônio';
  return `<section class="ps-panel ps-dmc"><h3>☗ ${title}</h3>
    <div class="ps-dmtop"><div class="ps-pic">${img ? `<img src="${esc(img)}" alt="">` : ''}</div>
      <div class="ps-in"><div class="ps-2">${psF2('HP:', hm('hp'))}${psF2('MP:', hm('mp'))}</div>
        <div class="ps-2">${psF2('DEF/ESQ/PP:', co ? `${co.def} / ${co.esq} / ${co.pp}` : '')}${psF2('Red. de Dano:', x ? esc(x.rd || '0') : '')}</div>
        <div class="ps-dmat">${at}</div></div></div>
    <div class="ps-dmafs">${aff}</div>
    <table class="ps-t ps-sk"><thead><tr><th>Skill</th><th>Custo</th><th>Dano / Efeito</th><th>Descrição</th></tr></thead>
      <tbody>${rows.join('')}${psRows(Math.max(0, 4 - rows.length), 4)}</tbody></table>
    ${x?.notes ? `<p class="ps-rule">${esc(x.notes)}</p>` : ''}</section>`;
}
