// ═══ Combate: entrar num nível escolhido, nomes numerados, pesquisa na lista e a faixa de iniciativa ═══
// · Nível: demônio do compêndio e ficha de NPC podem entrar acima do nível deles; a subida é automática.
//   O mestre responde se a subida também vai para a ficha: NPC sobe de verdade; demônio do compêndio vira
//   uma cópia escondida dos jogadores (copyOf), que não entra em fusão e não mexe no demônio oficial.
//   Sem modo mestre, só o combatente desta luta sobe.
// · Nomes repetidos ganham número na escolha do alvo: Pixie 1, Pixie 2...

// nome do combatente com número quando há outros com o mesmo nome
// cópias do mesmo demônio (Kobold 1, Kobold 2…): o número vai para a ficha da luta, e os dados e o registro usam esse nome
function cmbTagNames(st = cmbState()) { st.list.forEach(x => { if (x.kind === 'npc') x.cmbNm = cmbName(x, st); }); }
function cmbName(x, st = cmbState()) {
  const n = cmbStats(x).name; const same = st.list.filter(y => cmbStats(y).name === n);
  return same.length > 1 ? `${n} ${same.indexOf(x) + 1}` : n;
}

// ── pesquisa na lista de quem entra (nome, raça, linhagem) ──
function cmbFilter() {
  const sel = document.getElementById('cmb-pick'); if (!sel) return; const q = fold(UI.cmbQ || '').trim();
  [...sel.options].forEach(o => { o.hidden = !!q && !fold(o.textContent).includes(q); });
  if (sel.selectedOptions[0]?.hidden) { const v = [...sel.options].find(o => !o.hidden); if (v) sel.value = v.value; }
}
ACT['cmb-q'] = el => { UI.cmbQ = el.value; cmbFilter(); };
// rótulos da lista (com a raça, para a pesquisa achar)
const cmbOptChar = (x, pick) => opt('char:' + x.id, pick, `${x.name} (${isNpc(x) ? 'NPC' : 'personagem'} · ${x.lineage} · Nv ${x.level})`);
const cmbOptDemon = (d, c, pick) => opt('demon:' + d.id, pick, `${d.name} · ${d.sub} · Nv ${d.level} (demônio de ${c.name})`);
const cmbOptComp = (d, pick) => opt('compnpc:' + d.id, pick, `${d.name} · ${d.sub} · Nv ${d.level} (${d.copyOf ? 'cópia do mestre' : 'Compêndio'})`);

// ── entrar num nível escolhido ──
// devolve true se cuidou da entrada (abriu a pergunta ou já pôs no combate)
function cmbAddLeveled(k, id, side, lv, pin) {
  if (!lv) return false;
  const base = k === 'compnpc' ? compFind(id) : k === 'char' ? S.chars.find(x => x.id === id) : null;
  const npc = k === 'compnpc' || (k === 'char' && isNpc(base));
  if (!base || !npc) { if (base || k === 'demon') toast('O nível escolhido só vale para demônios do compêndio e fichas de NPC.', 'info'); return false; }
  if (lv <= num(base.level, 1)) return false;
  UI.cmbAsk = { k, id, side, lv, pin };
  if (!isMaster()) { cmbLevelDo(false); return true; }
  const what = k === 'compnpc' ? 'Sim: cria uma cópia da ficha no compêndio, escondida dos jogadores; o demônio oficial não muda.'
    : 'Sim: a ficha do NPC sobe de nível de verdade.';
  openModal(`<h2>LEVEL UP AUTOMÁTICO</h2><p>${esc(base.name)} entra no combate no <b class="ye">Nv ${lv}</b> (está no ${num(base.level, 1)}).</p>
    <p><b>Esse level up também deve ir para a ficha do NPC?</b></p><p class="tiny dim">${what} Não: só o combatente desta luta sobe.</p>
    <div class="row"><button class="btn grn" data-act="cmb-lv-yes">SIM</button><button class="btn" data-act="cmb-lv-no">NÃO, SÓ NESTA LUTA</button>
      <button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
  return true;
}
ACT['cmb-lv-yes'] = () => { if (isMaster()) cmbLevelDo(true); };
ACT['cmb-lv-no'] = () => cmbLevelDo(false);
// combatente só da luta, tirado de um demônio (ou da cópia)
function cmbAddSnap(n, side, from) {
  const dc = demonCoef(n); cmbAdd({ kind: 'npc', ...n, id: uid(), side, esq: dc.esq, def: dc.def, fromComp: from });
}
function cmbLevelDo(keep) {
  const z = UI.cmbAsk; UI.cmbAsk = null; closeModal(); if (!z) return;
  let msg;
  if (z.k === 'compnpc') {
    const base = compFind(z.id); if (!base) return;
    if (keep) { const cp = cmbCompCopy(base, z.lv); cmbAddSnap(normalizeDemon(deep(cp)), z.side, cp.id); msg = `${cp.name}: cópia escondida no compêndio`; }
    else { const n = normalizeDemon(deep(base)); demonAutoLevel(n, z.lv); cmbAddSnap(n, z.side, base.id); msg = `${n.name} entrou no Nv ${n.level}`; }
  } else {
    const c = S.chars.find(x => x.id === z.id); if (!c) return;
    if (keep) { charAutoLevel(c, z.lv); cmbAdd({ kind: 'char', ref: c.id, side: z.side }); msg = `ficha de ${c.name} subiu para o Nv ${c.level}`; }
    else { cmbCharSnap(c, z.lv, z.side); msg = `${c.name} entrou no Nv ${z.lv} (a ficha não mudou)`; }
  }
  logLine(`${L_c('Combate')}: ${esc(msg)}.`); toast(msg + '.', 'ok'); saveState(); refresh(); z.pin?.();
}
// cópia do demônio do compêndio já no nível; reaproveita uma cópia desse nível se já existir
function cmbCompCopy(base, lv) {
  const old = S.compendium.find(x => x.copyOf === base.id && num(x.level) === lv); if (old) return old;
  const cp = normalizeDemon(deep(base)); demonAutoLevel(cp, lv);
  Object.assign(cp, { id: uid(), name: `${base.name} (Nv ${cp.level})`, lvInit: cp.level, hidden: true, copyOf: base.id });
  delete cp.seedName; delete cp.fusePrice; delete cp.test; S.compendium.push(cp); return cp;
}
// ficha de NPC subida só para esta luta: vira combatente próprio com os números da ficha subida
function cmbCharSnap(c, lv, side) {
  const c2 = deep(c); c2.history = deep(c.history || []); charAutoLevel(c2, lv); const d = derived(c2);
  cmbAdd({ kind: 'npc', name: c2.name, level: c2.level, hp: deep(c2.hp), mp: deep(c2.mp), attrs: d.attrs, aff: deep(c2.aff),
    skills: deep(c2.skills || []), token: charTok(c2), img: charPic(c2), esq: d.esq, def: d.def, side, fromChar: c.id });
}

// ── faixa de iniciativa: tokens e o número, na ordem; a vez de quem está marcada ──
function btInitStrip(st) {
  if (!st.list.length) return '';
  const cur = st.list[st.turn];
  return `<ol class="bt-init" aria-label="Ordem de iniciativa">${st.list.map(x => { const img = btTok(x); const nm = cmbName(x, st);
    return `<li class="${x === cur ? 'on' : ''} ${x.side === 'foe' ? 'foe' : 'ally'} ${btAlive(x) ? '' : 'dead'}" title="${esc(nm)}">
      ${img ? `<img src="${img}" alt="">` : `<span class="ini">${esc(nm.slice(0, 1))}</span>`}
      <b>${x.init == null ? '–' : Math.floor(x.init)}</b></li>`; }).join('')}</ol>`;
}
// a vez de quem fica visível dentro da faixa (sem rolar a página)
function btInitScroll() {
  const box = document.querySelector('.bt-init'); const on = box?.querySelector('li.on'); if (!on) return;
  box.scrollTop = on.offsetTop - box.clientHeight / 2 + on.offsetHeight / 2;
}
