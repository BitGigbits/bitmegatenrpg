// ═══ TALK: negociação com um demônio (só demônio) ═══
// A conversa é roleplay: a tela serve para rolar Carisma e as perícias de Carisma quando o mestre pedir.
// Quem joga ou o mestre marca SUCESSO ou FALHA. No sucesso o personagem escolhe o que ganha: um item (busca no
// banco, quantidade livre), Magnetita (quantidade) ou o contrato (o demônio entra direto na ficha e sai da luta).
const talkIsDemon = x => !!x && (x.kind === 'demon' || (x.kind === 'npc' && !x.fromChar && !!(x.race || x.sub)));
// quem fala: o personagem da vez; se for um demônio ou inimigo, o primeiro personagem aliado
function talkSpeaker(st) {
  const cur = st.list[st.turn];
  const x = cur?.kind === 'char' && cur.side === 'ally' ? cur : st.list.find(y => y.kind === 'char' && y.side === 'ally');
  return x ? cmbSrc(x) : activeChar();
}
ACT['bt-talk'] = () => {
  const st = cmbState(); const t = btTarget(st);
  if (!talkIsDemon(t)) { toast('TALK é só com demônios: escolha um demônio como alvo.', 'info'); return; }
  if (t.side === 'ally') { toast('Esse demônio já está do seu lado: escolha um demônio inimigo.', 'info'); return; }
  const c = talkSpeaker(st); if (!c) { toast('Precisa de um personagem no combate para negociar.', 'bad'); return; }
  UI.talk = { t: t.id, c: c.id, rolls: [], res: '', item: '', q: '' }; talkRender();
};
function talkRender() {
  const z = UI.talk; const t = cmbById(z.t); const c = S.chars.find(x => x.id === z.c); if (!t || !c) { closeModal(); return; }
  const s = cmbStats(t); const img = btImg(t); const d = derived(c);
  const pers = periciaList(c).filter(p => p.a === 'CAR');
  const chars = cmbState().list.filter(x => x.kind === 'char' && x.side === 'ally').map(x => cmbSrc(x)).filter(Boolean);
  const tag = r => (r.crit ? ' <span class="gr">CRÍTICO</span>' : r.fumble ? ' <span class="rd">FALHA CRÍTICA</span>' : '');
  const rolls = z.rolls.map(r => `<li><b>${esc(r.label)}</b>: <b class="ye">${fmt(r.total)}</b>${tag(r)}</li>`).join('');
  openModal(`<h2>NEGOCIAÇÃO · ${esc(cmbName(t))}</h2>
    <div class="talk-top">${img ? `<img class="talk-img" src="${img}" alt="">` : ''}<div>
      <p class="small">${esc(s.name)} · ${esc(cmbStats(t).o.race || '')} ${esc(cmbStats(t).o.sub || '')} · Nv ${s.level}</p>
      <label class="f"><span>QUEM NEGOCIA</span><select data-act-change="talk-who">
        ${chars.map(x => opt(x.id, c.id, x.name)).join('') || opt(c.id, c.id, c.name)}</select></label>
      <p class="tiny dim">Converse no roleplay. Quando o mestre pedir, role aqui; depois marque se deu certo.</p></div></div>
    <h3>TESTES DE CARISMA</h3>
    <div class="row"><button class="btn" data-act="talk-roll" data-arg="">CARISMA (${sign(d.mod.CAR)})</button>
      ${pers.map(p => `<button class="btn ghost" data-act="talk-roll" data-arg="${esc(p.n)}">
        ${esc(p.n)} (${sign(d.mod.CAR + 2 * p.lv)})</button>`).join('')}</div>
    ${rolls ? `<ul class="talk-rolls">${rolls}</ul>` : ''}
    <h3 style="margin-top:8px">RESULTADO</h3>${talkResHTML(z, c, t)}`);
}
function talkResHTML(z, c, t) {
  if (!z.res) return `<div class="row"><button class="btn grn" data-act="talk-res" data-arg="ok">SUCESSO</button>
    <button class="btn red" data-act="talk-res" data-arg="bad">FALHA</button>
    <button class="btn ghost" data-act="modal-close">FECHAR (SEM RESULTADO)</button></div>`;
  const TAB = { item: 'ITEM', magn: 'MAGNETITA', pact: 'CONTRATO' };
  const tab = k => `<button class="btn ${z.res === k ? 'ylw' : 'ghost'}" data-act="talk-res" data-arg="${k}">${TAB[k]}</button>`;
  const head = `<p class="small gr">Sucesso! O que ${esc(c.name)} ganha?</p><div class="row">${tab('item')}${tab('magn')}${tab('pact')}</div>`;
  if (z.res === 'ok') return head;
  if (z.res === 'item') {
    return `${head}<div class="dd" style="margin-top:6px"><input type="search" id="talk-q" class="full" placeholder="Buscar item…" value="${esc(z.q)}"
        data-act-input="talk-q" autocomplete="off" aria-label="Buscar item"><ul id="talk-items" class="menu-list dd-list">${talkItems(z.q, z.item)}</ul></div>
      <div class="row"><label>Quantidade <input type="number" id="talk-n" class="w60" min="1" value="1"></label>
        <button class="btn grn" data-act="talk-give-item">DAR O ITEM</button></div>`;
  }
  if (z.res === 'magn') {
    return `${head}<div class="row" style="margin-top:6px">
      <label>MAGn <input type="number" id="talk-m" class="w80" min="1" value="${num(t.magn?.cur) || 100}"></label>
      <button class="btn grn" data-act="talk-give-magn">DAR A MAGNETITA</button></div>`;
  }
  const lim = demonLimits(c); const full = lim && c.demons.length >= lim.stock;
  return `${head}<p class="small" style="margin-top:6px">${esc(cmbStats(t).name)} entra no COMP de ${esc(c.name)} no Nv ${cmbStats(t).level} e sai da luta.
    ${full ? `<span class="or">Estoque cheio (${c.demons.length}/${lim.stock})${isMaster() ? ': o mestre pode deixar mesmo assim.' : '.'}</span>` : ''}</p>
    <div class="row"><button class="btn grn" data-act="talk-pact" ${full && !isMaster() ? 'disabled' : ''}>FAZER O CONTRATO</button></div>`;
}
const talkItems = (q, cur) => {
  const f = fold(String(q || '').trim());
  return dbItems().filter(i => !f || fold(`${i.n} ${i.t || ''}`).includes(f)).slice(0, 30)
    .map(i => `<li class="sel-item ${i.n === cur ? 'on' : ''}" data-act="talk-item" data-arg="${esc(i.n)}" role="option" tabindex="0">
      <b>${esc(i.n)}</b> <span class="tiny dim">${esc(i.t || '')}${i.d ? ' · ' + esc(i.d) : ''}</span></li>`).join('')
    || '<li class="mut small" style="padding:4px 8px">Nenhum item com esse nome. O nome digitado entra como item novo.</li>';
};
ACT['talk-who'] = el => { UI.talk.c = el.value; talkRender(); };
ACT['talk-roll'] = el => {
  const c = S.chars.find(x => x.id === UI.talk.c); const d = derived(c); const p = periciaList(c).find(x => x.n === el.dataset.arg);
  const label = p ? `${p.n} (CAR)` : 'Carisma';
  const r = rollTest(c, { label: `Negociação · ${label}`, mod: d.mod.CAR + (p ? 2 * p.lv : 0) });
  attrUse(c, 'CAR'); UI.talk.rolls.push({ label, total: r?.total, crit: r?.crit, fumble: r?.fumble }); talkRender();
};
ACT['talk-res'] = el => {
  const z = UI.talk; const k = el.dataset.arg; const t = cmbById(z.t); const c = S.chars.find(x => x.id === z.c);
  if (k === 'bad') {
    logLine(`${L_nm(c.name)} negociou com ${L_nm(cmbName(t))}: ${L_no('não deu certo')}.`); closeModal(); talkDone(); return;
  }
  z.res = k; talkRender();
};
ACT['talk-q'] = el => { UI.talk.q = el.value; const box = document.getElementById('talk-items'); if (box) box.innerHTML = talkItems(el.value, UI.talk.item); };
ACT['talk-item'] = el => { UI.talk.item = el.dataset.arg; UI.talk.q = el.dataset.arg; talkRender(); };
ACT['talk-give-item'] = () => {
  const z = UI.talk; const c = S.chars.find(x => x.id === z.c); const t = cmbById(z.t);
  const name = (z.item || document.getElementById('talk-q')?.value || '').trim(); if (!name) { toast('Escolha ou digite o item.', 'info'); return; }
  const n = Math.max(1, num(document.getElementById('talk-n')?.value, 1)); const base = dbItems().find(i => i.n === name);
  invAdd(c, { n: name, qty: n, size: num(base?.size, 1), d: base?.d || '' });
  logLine(`${L_nm(cmbName(t))} aceitou a conversa: ${L_nm(c.name)} ${L_ok('ganhou')} ${n}× ${esc(name)}.`); closeModal(); talkDone();
};
ACT['talk-give-magn'] = () => {
  const z = UI.talk; const c = S.chars.find(x => x.id === z.c); const t = cmbById(z.t);
  const n = Math.max(1, num(document.getElementById('talk-m')?.value, 1)); c.magn.cur = num(c.magn.cur) + n;
  logLine(`${L_nm(cmbName(t))} aceitou a conversa: ${L_nm(c.name)} ${L_ok('ganhou')} ${fmt(n)} de Magnetita.`); closeModal(); talkDone();
};
// contrato: a ficha do demônio como está na luta (nível, atributos, HP) vai para o COMP; ele sai do combate
ACT['talk-pact'] = () => {
  const z = UI.talk; const c = S.chars.find(x => x.id === z.c); const t = cmbById(z.t); const st = cmbState();
  const lim = demonLimits(c); if (lim && c.demons.length >= lim.stock && !isMaster()) { toast('Estoque cheio.', 'bad'); return; }
  const src = t.kind === 'demon' ? findDemon(t.ref) : t; const d = normalizeDemon(deep(src));
  ['side', 'init', 'initTie', 'effects', 'buffs', 'buffT', 'guard', 'seq', 'kind', 'ref', 'esq', 'def'].forEach(k => { delete d[k]; });
  d.id = uid(); d.summoned = false; d.effects = []; d.fromComp = t.fromComp || compVisible().find(x => fold(x.name) === fold(btBase(d.name)))?.id || null;
  d.name = btBase(d.name); d.contractAt = c.level; d.lvAtContract = num(d.level, 1); d.whispered = false;
  c.demons.push(d); const i = st.list.indexOf(t); st.list.splice(i, 1); if (i < st.turn) st.turn -= 1;
  logLine(`${L_ok('Contrato')}: ${L_nm(d.name)} (Nv ${d.level}) aceitou e entrou no COMP de ${L_nm(c.name)}.`); closeModal(); talkDone();
};
// negociar gasta a vez de quem falou
function talkDone() { UI.talk = null; ACT['cmb-next'](); }
