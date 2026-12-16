// ═══ LUTAR: rastreador de combate ═══
// Fichas e demônios entram ligados à origem (o HP muda na ficha também); inimigos rápidos vivem só aqui.

function cmbState() {
  const st = S.combat || (S.combat = { round: 1, turn: 0, list: [] });
  // ficha ou demônio apagado some do combate; o turno nunca aponta para fora da lista
  st.list = st.list.filter(x => x && (x.kind === 'npc' || cmbSrc(x)));
  st.turn = st.list.length ? clamp(num(st.turn), 0, st.list.length - 1) : 0; st.round = Math.max(1, num(st.round, 1));
  return st;
}
function cmbSrc(x) {
  if (x.kind === 'char') return S.chars.find(c => c.id === x.ref) || null;
  if (x.kind === 'demon') return findDemon(x.ref);
  return x; // inimigo rápido
}
// demônio só usa a habilidade a partir do nível em que aprende (skill.learn); personagem não tem essa trava
const skillLocked = (o, s) => !!o && !o.bonus && !!s && num(s.learn) > num(o.level, 1);
function cmbStats(x) {
  const o = cmbSrc(x) || x; const isChar = x.kind === 'char';
  const d = isChar ? derived(o) : null;
  // demônio com ficha do compêndio: base + modificador; inimigo rápido: o valor digitado
  const dc = !isChar && (o.defBase !== undefined || o.esqBase !== undefined) && x.def === undefined ? demonCoef(o) : null;
  const suku = 2 * num(x.buffs?.suku) - (x.prone ? PRONE_PEN : 0); // Caído (no chão): −4 na ESQ e na DEF
  return {
    o, name: o.name, hp: o.hp, mp: o.mp, aff: o.aff || blankAff(), attrs: isChar ? d.attrs : (o.attrs || blankAttrs(10)),
    def: isChar ? d.def : (dc ? dc.def : num(x.def, 22)) + suku, esq: isChar ? d.esq : (dc ? dc.esq : num(x.esq, 25)) + suku,
    init: isChar ? d.init : attrMod(o.attrs?.AGI ?? 10), level: num(o.level, 1), skills: [...(o.skills || []).filter(k => !k.dormant && !skillLocked(o, k)), ...puSkill(o)]
  };
}
// seq: ordem de entrada no combate (os painéis da party seguem ela; a iniciativa só muda os turnos)
function cmbAdd(entry) { const st = cmbState(); st.seq = num(st.seq) + 1; st.list.push(Object.assign({ id: uid(), seq: st.seq, init: null, effects: [], buffs: { taru: 0, maka: 0, raku: 0, suku: 0 }, guard: false, side: 'ally' }, entry)); saveState(); }

SCREENS.combat = {
  render() {
    const st = cmbState(); const c = activeChar();
    const order = st.list;
    const cur = order[st.turn];
    const rows = order.map((x, i) => {
      const s = cmbStats(x); const hp = num(s.hp.cur), mx = num(s.hp.max);
      const down = hp <= 0;
      return `<tr class="${i === st.turn ? 'on' : ''}" style="${i === st.turn ? 'outline:2px solid var(--sel)' : ''}" data-scope="cmb:${esc(x.id)}">
        <td>${i === st.turn ? '▶' : ''}</td>
        <td><input type="number" class="w40" data-bind="init" value="${x.init ?? ''}" aria-label="iniciativa"></td>
        <td><span class="px ${x.side === 'foe' ? 'rd' : 'cy'}" style="font-size:9px">${esc(cmbName(x))}</span><div class="tiny dim">${cmbKindTxt(x)} · Nv ${s.level}</div></td>
        <td style="min-width:150px">${hpBar(hp, mx)}<span class="tiny">${fmt(hp)}/${fmt(mx)} HP${down ? ' <span class="rd">CAÍDO</span>' : ''}</span><div class="bar mp"><b style="width:${barPct(num(s.mp.cur), num(s.mp.max))}%"></b></div><span class="tiny">${fmt(num(s.mp.cur))}/${fmt(num(s.mp.max))} MP</span></td>
        <td class="small">ESQ <b class="ye">${fmt(s.esq)}</b><br>DEF <b class="ye">${fmt(s.def)}</b>${x.kind !== 'char' ? `<div class="row" style="gap:2px"><input type="number" class="w40" data-bind="esq" value="${num(x.esq, 25)}" title="ESQ base"><input type="number" class="w40" data-bind="def" value="${num(x.def, 22)}" title="DEF base"></div>` : ''}</td>
        <td class="small">${x.effects.map((e, j) => { const f = effectDef(e.n); return `<span class="tag pk" title="${esc((f?.d || '') + (f?.note ? ' · ' + f.note : ''))}">${fxIcon(e.n)}${esc(e.n)} ${e.rounds == null ? '∞' : e.rounds + 'r'}${f?.noRoll ? '' : ` <span class="tiny" title="Dificuldade para sair agora">CD ${effectDiffNow(e.diff, e.age)}</span> <a href="#" data-act="cmb-fx-try" data-arg="${esc(x.id)}|${j}" title="Tentar se livrar (d50 + ${esc(f?.res || 'VIT')})">↻</a>`} <a href="#" data-act="cmb-fx-del" data-arg="${esc(x.id)}|${j}" aria-label="remover">×</a></span>`; }).join(' ')}
          ${x.guard ? '<span class="tag gr">GUARD</span>' : ''}${x.prone ? ' <span class="tag rd" title="No chão: −4 ESQ e DEF">CAÍDO (CHÃO)</span>' : ''}
          ${x.noReact === st.round ? ' <span class="tag mut" title="Acertou quem anula, reflete ou absorve">SEM AÇÕES NA RODADA</span>' : ''}${clTagsHTML(st, x)} ${BUFFS.filter(b => num(x.buffs[b.k])).map(b => `<span class="tag ${x.buffs[b.k] > 0 ? 'gr' : 'rd'}">${b.n}${sign(x.buffs[b.k])}</span>`).join(' ')}</td>
        <td><div class="row" style="gap:3px"><button class="btn" data-act="cmb-act" data-arg="${esc(x.id)}">AÇÃO</button><button class="btn ghost" data-act="cmb-hp" data-arg="${esc(x.id)}">HP±</button>${clRowBtn(st, x)}
          <button class="btn ghost ico" data-act="cmb-more" data-arg="${esc(x.id)}" aria-label="Mais opções">⋯</button></div></td></tr>`;
    }).join('');
    const opts = [];
    if (c) { opts.push(cmbOptChar(c, UI.cmbPick)); c.demons.forEach(d => opts.push(cmbOptDemon(d, c, UI.cmbPick))); }
    S.chars.filter(x => x !== c).forEach(x => opts.push(cmbOptChar(x, UI.cmbPick))); // NPCs também: aqui dá para entrar com outro nível
    compVisible().forEach(d => opts.push(cmbOptComp(d, UI.cmbPick)));
    return `${battleView(st)}<div class="win"><div class="row sb"><h2 style="margin:0">PAINEL DE COMBATE · RODADA <span class="ye">${st.round}</span></h2>
        <div class="row"><button class="btn ylw" data-act="cmb-init">ROLAR INICIATIVA</button><button class="btn" data-act="cmb-next">PRÓXIMO TURNO ▶</button><button class="btn ghost" data-act="cmb-round">NOVA RODADA</button><button class="btn ghost" data-act="cmb-exp" title="EXP dos inimigos derrotados, dividido entre os personagens">EXP DA LUTA</button><button class="btn red" data-act="cmb-end">ENCERRAR</button></div></div>
      ${st.list.length ? restBtnsHTML('cmball', '', 'DESCANSO DE TODOS NA LUTA') : ''}
      ${cur ? `<p class="small">Vez de <b class="ye">${esc(cmbName(cur))}</b>. Ação Padrão · Ação Bônus · Reação. ${cur.guard ? 'Guard ativa.' : ''}</p>` : '<p class="small dim">Adicione combatentes e role a iniciativa (1d20 + mod AGI).</p>'}
      <div class="tscroll"><table class="t cmbt"><thead><tr><th></th><th>INIC.</th><th>NOME</th><th>VIDA</th><th>COEF.</th><th>ESTADO</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="mut">Ninguém em combate.</td></tr>'}</tbody></table></div></div>
    <div class="grid g2"><div class="win rivet"><h2>ADICIONAR</h2>
        <div class="row"><input id="cmb-q" class="full" placeholder="Pesquisar nome ou raça" value="${esc(UI.cmbQ || '')}" data-act-input="cmb-q" aria-label="Pesquisar"><select id="cmb-pick" class="full">${opts.join('')}</select><label class="row" title="Demônio do compêndio ou NPC: entra neste nível (level up automático)">Nv <input id="cmb-lv" type="number" min="1" max="99" style="width:4.5em" value="${esc(UI.cmbLv || '')}" placeholder="—"></label></div>
        <div class="row" style="margin-top:6px"><label class="row"><input type="radio" name="cside" value="ally" data-act-change="cmb-side" ${UI.cmbSide === 'foe' ? '' : 'checked'}> aliado</label><label class="row"><input type="radio" name="cside" value="foe" data-act-change="cmb-side" ${UI.cmbSide === 'foe' ? 'checked' : ''}> inimigo</label><button class="btn grn" data-act="cmb-add" ${opts.length ? '' : 'disabled'}>+ ADICIONAR</button><button class="btn" data-act="cmb-party" ${c ? '' : 'disabled'} title="O personagem ativo e os demônios invocados dele (até o limite da linhagem), como aliados">+ PARTY COMPLETA</button></div>
        ${cmbNpcRowHTML(st)}
        <hr class="sep"><h3>INIMIGO RÁPIDO</h3>
        <div class="row"><input type="text" id="q-name" placeholder="Nome" value="Demônio"><label>Nv <input type="number" id="q-lv" value="1" min="1"></label><label>HP <input type="number" id="q-hp" value="20"></label>
          <label>ESQ <input type="number" id="q-esq" value="25"></label><label>DEF <input type="number" id="q-def" value="22"></label><label>×<input type="number" id="q-n" value="1" min="1" max="12" class="w40"></label>
          <button class="btn red" data-act="cmb-quick">+ INIMIGO</button></div></div>
      <div class="win"><h2>LEMBRETES</h2><p class="small">• O alvo escolhe ESQ ou DEF <b>antes</b> do dado. Empate com ESQ: a esquiva perde. Empate com DEF: bloqueia 50%, o resto vai para a armadura/arma.<br>
        • Fraqueza: +50% e Mais Um! (uma vez por inimigo por rodada; magia em área só um por rodada). Guard evita o bônus da fraqueza.<br>
        • Crítico (50): +50% de dano e Mais Um!. Mais Um! devolve 25% do MP da magia (50% com MAG 28) e 50% do deslocamento. Pode passar o bastão.<br>
        • Caído (HP 0): fica fora da luta até ser curado. Testes de morte e sangramento ficam fora do simulador por enquanto.<br>
        • Inimigos que fogem: vitória com EXP completa. Fugir do combate: EXP reduzida.</p></div></div>`;
  }
};
ACT['cmb-add'] = () => {
  const v = document.getElementById('cmb-pick').value; const side = document.querySelector('input[name=cside]:checked').value; const [k, id] = v.split(':');
  UI.cmbPick = v; UI.cmbSide = side; const pin = cmbPin(); const lv = num(document.getElementById('cmb-lv')?.value, 0); UI.cmbLv = lv || '';
  if (cmbAddLeveled(k, id, side, lv, pin)) return;
  if (k === 'compnpc') cmbAddSnap(normalizeDemon(deep(compFind(id))), side, id);
  else if (k === 'demon') { const dc = demonCoef(findDemon(id)); cmbAdd({ kind: k, ref: id, side, esq: dc.esq, def: dc.def }); cmbFollow(cmbState()); }
  else cmbAdd({ kind: k, ref: id, side });
  refresh(); pin();
};
// mantém o painel ADICIONAR no mesmo lugar da tela quando a lista de cima cresce
function cmbPin() {
  const top = () => document.getElementById('cmb-pick')?.getBoundingClientRect().top; const y0 = top();
  return () => { const y1 = top(); if (y0 != null && y1 != null && y1 !== y0) window.scrollBy(0, y1 - y0); };
}
ACT['cmb-side'] = el => { UI.cmbSide = el.value; };
// tipo na tabela: personagem, NPC aliado/inimigo, demônio ou inimigo rápido
function cmbKindTxt(x) {
  if (x.kind === 'npc') return 'inimigo';
  if (x.kind !== 'char') return 'demônio';
  return isNpc(cmbSrc(x)) ? (x.side === 'foe' ? 'NPC inimigo' : 'NPC aliado') : 'personagem';
}
// NPCs do mestre: um seletor próprio com ALIADO / INIMIGO (quem já está no combate fica marcado)
function cmbNpcRowHTML(st) {
  const L = npcChars(); if (!L.length) return '';
  const inFight = id => st.list.some(x => x.kind === 'char' && x.ref === id);
  return `<hr class="sep"><h3>NPCs DO MESTRE</h3><div class="row"><select id="cmb-npc" class="grow1" aria-label="NPC">${L.map(n => opt(n.id, UI.cmbNpc,
    `${n.name} · Nv ${n.level} · ${n.lineage}${inFight(n.id) ? ' (já no combate)' : ''}`)).join('')}</select>
    <button class="btn grn" data-act="cmb-npc" data-arg="ally" title="Entra no time do jogador (no AUTO a IA joga por ele)">+ ALIADO</button>
    <button class="btn red" data-act="cmb-npc" data-arg="foe">+ INIMIGO</button></div>`;
}
// coloca um NPC no combate do lado escolhido; o mesmo NPC não entra duas vezes (troca de lado se já estiver)
function cmbAddNpc(id, side) {
  const n = npcById(id); if (!n) return false; const st = cmbState(); const had = st.list.find(x => x.kind === 'char' && x.ref === id);
  if (had) { if (had.side === side) { toast(`${n.name} já está no combate.`, 'info'); return false; } had.side = side; }
  else cmbAdd({ kind: 'char', ref: id, side });
  logLine(`${L_nm(n.name)} (NPC) ${had ? 'mudou para' : 'entrou no combate como'} ${side === 'foe' ? 'inimigo' : 'aliado do grupo'}.`);
  saveState(); return true;
}
ACT['cmb-npc'] = el => {
  const id = document.getElementById('cmb-npc')?.value; UI.cmbNpc = id; const pin = cmbPin();
  if (cmbAddNpc(id, el.dataset.arg === 'foe' ? 'foe' : 'ally')) { refresh(); pin(); }
};
// o personagem ativo e todos os demônios dele, como aliados (quem já está no combate não entra de novo)
// demônios que vão para a luta com o personagem: só os invocados, até o limite de invocados da linhagem
function partyDemons(c) {
  const on = c.demons.filter(d => d.summoned); const lim = demonLimits(c)?.summoned ?? on.length;
  return { list: on.slice(0, lim), cut: Math.max(0, on.length - lim), idle: c.demons.length - on.length };
}
ACT['cmb-party'] = () => {
  const c = activeChar(); if (!c) return; const st = cmbState(); const pin = cmbPin(); let n = 0;
  const has = ref => st.list.some(x => x.ref === ref);
  if (!has(c.id)) { cmbAdd({ kind: 'char', ref: c.id, side: 'ally' }); n++; }
  // party = o personagem + os demônios INVOCADOS (no máximo o limite da linhagem); os do estoque ficam de fora
  const { list, cut, idle } = partyDemons(c);
  list.filter(d => !has(d.id)).forEach(d => {
    const dc = demonCoef(d); cmbAdd({ kind: 'demon', ref: d.id, side: 'ally', esq: dc.esq, def: dc.def }); n++; });
  const why = [cut ? `${cut} invocado(s) acima do limite da linhagem ficaram de fora` : '', idle && !list.length ? 'nenhum demônio invocado (invoque na aba DEMÔNIOS)' : '']
    .filter(Boolean).join(' · ');
  toast(`${n ? `${n} aliado(s) entraram no combate.` : 'A party já está toda no combate.'}${why ? ' ' + why + '.' : ''}`, n ? 'ok' : 'info'); refresh(); pin();
};
ACT['cmb-quick'] = () => {
  const g = id => document.getElementById(id).value; const n = clamp(num(g('q-n'), 1), 1, 12);
  for (let i = 0; i < n; i++) cmbAdd({ kind: 'npc', side: 'foe', name: g('q-name') + (n > 1 ? ' ' + String.fromCharCode(65 + i) : ''), level: num(g('q-lv'), 1), hp: { cur: num(g('q-hp')), max: num(g('q-hp')) }, mp: { cur: 0, max: 0 }, esq: num(g('q-esq')), def: num(g('q-def')), attrs: blankAttrs(10), aff: blankAff(), skills: [] });
  refresh();
};
ACT['cmb-init'] = () => {
  const st = cmbState(); const parts = [];
  st.list.forEach(x => { if (cmbOwnerId(x, st)) return; const s = cmbStats(x); const g = diceGroup(`Iniciativa · ${cmbName(x)}`); const r = die(20); x.init = roundMT(r + s.init); g.total = x.init; x.initTie = s.init; parts.push(`${esc(s.name)} ${r}${sign(s.init)}=${fmt(x.init)}`); });
  st.list.sort((a, b) => num(b.init) - num(a.init) || num(b.initTie) - num(a.initTie)); st.turn = 0; st.round = 1; cmbFollow(st);
  const kids = st.list.filter(x => cmbOwnerId(x, st)).map(x => cmbName(x));
  logLine(`${L_ok('Iniciando')} combate. Iniciativa: ${parts.join(' · ')}${kids.length ? ` · ${esc(kids.join(', '))} agem logo depois do Devil Summoner` : ''}`);
  saveState(); refresh();
};
ACT['cmb-next'] = () => {
  const st = cmbState(); if (!st.list.length) return; omTurnEnd(st); // Mais Um! que sobrou se perde; bastão devolve a vez (maisum.js)
  st.turn += 1; if (st.turn >= st.list.length) { st.turn = 0; newRound(st); }
  const x = st.list[st.turn]; if (x && x.guard) { x.guard = false; logLine(`${L_nm(cmbName(x))} manteve a Guard até o próprio turno: a próxima ação não pode ser reagida (salvo TdC 2 maior).`); }
  saveState(); refresh();
};
ACT['cmb-round'] = () => { const st = cmbState(); st.turn = 0; newRound(st); saveState(); refresh(); };
function newRound(st) {
  st.round += 1;
  st.list.forEach(x => {
    // efeitos sem limite (Veneno, Adormecer, Possessão, Petrificação) ficam com rounds null e não acabam sozinhos
    const { kept, gone } = effectTick(x.effects); x.effects = kept;
    if (gone.length) logLine(`${L_nm(cmbName(x))} se livrou de ${gone.join(', ')} (limite de rodadas).`);
    const bg = buffTick(x); if (bg.length) logLine(`${L_nm(cmbName(x))}: ${bg.join(', ')} acabou (3 rodadas).`);
    if (x.kind === 'char') { const c = cmbSrc(x); if (c) lineageRound(c); }
  });
  logLine(`${L_c('Rodada ' + st.round)}.`);
}
// encerrar: com inimigos derrotados, primeiro a tela do EXP da luta (cmbexp.js)
function cmbEndNow() {
  S.combat.list.filter(x => x.kind === 'char').forEach(x => { const c = cmbSrc(x); if (c?.lin) { c.lin.atmaRounds = c.atmaForm ? 1 : 0; c.lin.atmaImmune = 0; } });
  S.combat = { round: 1, turn: 0, list: [], env: S.combat.env }; saveState(); logLine(`${L_c('Encerrando')} programa de combate.`); refresh();
}
const CMB_END_ASK = 'Encerrar o combate? Fichas e demônios mantêm o HP atual; inimigos rápidos saem da lista.';
ACT['cmb-end'] = () => cmbExpAsk() || askConfirm(CMB_END_ASK, 'ENCERRAR', cmbEndNow, false);
function cmbById(id) { return cmbState().list.find(x => x.id === id); }
ACT['cmb-fx-del'] = el => { const [id, j] = el.dataset.arg.split('|'); cmbById(id).effects.splice(+j, 1); saveState(); refresh(); };
ACT['cmb-fx-try'] = el => {
  const [id, j] = el.dataset.arg.split('|'); const x = cmbById(id); const e = x.effects[+j]; if (!e) return; const s = cmbStats(x);
  const aff = effectAffOf(effectDef(e.n), s.o) + (x.kind === 'char' ? vantEffBonus(s.o) : 0); // Conjurador Eficaz: +4
  cmbTagNames(); const out = rollEscape(e, s.attrs, cmbName(x), s.level, aff); if (out?.ok) x.effects.splice(+j, 1); saveState(); refresh();
};
// teste para se livrar: d50 + nível do alvo + afinidade dele no elemento + resistência (total) contra a dificuldade da rodada
function rollEscape(e, attrs, who, level = 0, aff = 0) {
  const def = effectDef(e.n);
  if (def?.noRoll) { toast(`${e.n}: ${def.note}`, 'bad'); return null; }
  const d0 = def || { res: 'VIT' }; const attr = effectResistVal(d0, attrs); const bonus = effectEscapeBonus(d0, attrs, level, aff);
  const diff = effectDiffNow(e.diff, e.age); const g = diceGroup(`${who} tenta sair de ${e.n}`); const r = d50(); const tot = r + bonus;
  const ok = tot >= diff; g.total = tot; g.note = `precisa ${diff} · ${ok ? 'LIVRE' : 'PRESO'}`;
  logLine(`${L_nm(who)} tenta sair de ${L_c(e.n)}: d50 ${L_n(r)}${num(level) ? ` + Nv ${num(level)}` : ''}${num(aff) ? ` ${sign(num(aff))} (afin. ${esc(d0.g || '')})` : ''} = ${tot} vs ${diff} → ${ok ? L_ok('livre') : L_no('preso')}.${def?.note && (ok || e.n === 'Paralisia') ? ' <span class="mut">' + esc(def.note) + '</span>' : ''}`);
  return { ok, r, tot, diff, attr, bonus };
}
ACT['cmb-more'] = el => {
  const x = cmbById(el.dataset.arg); const s = cmbStats(x);
  openModal(`<h2>${esc(s.name)}</h2><div data-scope="cmb:${esc(x.id)}">
    <div class="row"><label class="row"><input type="checkbox" data-bind="guard" ${x.guard ? 'checked' : ''}> Guard (−25% do próximo dano − mod VIT, mín. 1; evita o bônus de fraqueza)</label></div>
    <div class="row"><label class="row"><input type="checkbox" data-bind="prone" ${x.prone ? 'checked' : ''}>
      Caído no chão (−${PRONE_PEN} ESQ e −${PRONE_PEN} DEF; levantar custa metade do deslocamento). Não é o HP 0.</label></div>
    <h3 style="margin-top:8px">BUFFS / DEBUFFS</h3><div class="row">${BUFFS.map(b => `<label class="tiny">${b.n} <input type="number" class="w40" min="-2" max="2" data-bind="buffs.${b.k}" value="${num(x.buffs[b.k])}" title="${b.d}"></label>`).join('')}</div>
    <h3 style="margin-top:8px">ADICIONAR EFEITO</h3><div class="row"><select id="cx-fx">${dbEffects().map(e => opt(e.n, '', `${e.n} (${e.g})`)).join('')}</select>
      <label>lançador <select id="cx-from"><option value="">— digitar —</option>${cmbState().list.filter(t => t.id !== x.id).map(t => opt(t.id, '', cmbStats(t).name)).join('')}</select></label>
      <label>rodadas <input type="number" id="cx-r" value="3" min="1" max="9" class="w40" title="Ignorado em efeitos sem limite"></label><label>dificuldade p/ sair <input type="number" id="cx-d" value="25" class="w40" title="Usada se não houver lançador"></label>
      <button class="btn" data-act="cmb-fx-add" data-arg="${esc(x.id)}">ADICIONAR</button></div>
    <p class="tiny dim">Dificuldade = 25 + nível do lançador + afinidade dele no elemento do efeito + o maior atributo de "sair" dele − resistência do alvo (valores totais), mínimo 25; cai 6 por rodada. Veneno, Adormecer e Possessão não acabam sozinhos; Petrificação só sai com skill ou item.</p></div>
    <hr class="sep"><div class="row"><button class="btn red" data-act="cmb-remove" data-arg="${esc(x.id)}">TIRAR DO COMBATE</button><button class="btn ghost" data-act="modal-close">FECHAR</button></div>`, () => refresh());
};
ACT['cmb-fx-add'] = el => {
  const x = cmbById(el.dataset.arg); const n = document.getElementById('cx-fx').value; const def = effectDef(n);
  const from = cmbById(document.getElementById('cx-from')?.value || ''); const fs = from ? cmbStats(from) : null;
  const diff = fs ? effectExitDiff(def, fs.attrs, fs.level, effectAffOf(def, fs.o), effectResistVal(def, cmbStats(x).attrs)) : Math.max(EFFECT_MIN_DIFF, num(document.getElementById('cx-d').value, 25));
  x.effects.push(newEffect(n, diff, num(document.getElementById('cx-r').value, EFFECT_MAX_ROUNDS))); saveState(); closeModal();
};
// efeito novo com a definição da tabela deste COMP (regra em rules/effects.js; rounds null = sem limite)
const newEffect = (n, diff, rounds = EFFECT_MAX_ROUNDS) => effectMake(effectDef(n), n, diff, rounds);
ACT['cmb-remove'] = el => { const st = cmbState(); st.list = st.list.filter(x => x.id !== el.dataset.arg); st.turn = Math.min(st.turn, Math.max(0, st.list.length - 1)); saveState(); closeModal(); };

// HP±: dano ou cura direta com afinidade
ACT['cmb-hp'] = el => {
  const x = cmbById(el.dataset.arg); const s = cmbStats(x);
  openModal(`<h2>${esc(cmbName(x))} · HP ${fmt(num(s.hp.cur))}/${fmt(num(s.hp.max))}</h2>${restBtnsHTML('cmb', x.id)}
    <div class="row"><label class="f"><span>VALOR</span><input type="number" id="hx-v" value="10" min="0"></label>
      <label class="f"><span>ELEMENTO</span><select id="hx-el"><option value="">— sem afinidade —</option>${AFFS.map(a => opt(a, '')).join('')}</select></label></div>
    <div class="row" style="margin-top:8px"><button class="btn red" data-act="cmb-hp-ok" data-arg="${esc(x.id)}|dmg">DANO</button><button class="btn grn" data-act="cmb-hp-ok" data-arg="${esc(x.id)}|heal">CURA</button><button class="btn ghost" data-act="cmb-hp-ok" data-arg="${esc(x.id)}|mp">−MP</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['cmb-hp-ok'] = el => {
  const [id, mode] = el.dataset.arg.split('|'); const x = cmbById(id); const v = num(document.getElementById('hx-v').value); const elx = document.getElementById('hx-el').value;
  closeModal();
  if (mode === 'heal') healTarget(x, v); else if (mode === 'mp') { const s = cmbStats(x); s.mp.cur = num(s.mp.cur) - v; } else applyDamage(null, x, v, elx);
  saveState(); refresh();
};
function healTarget(x, v) {
  btFxHit(x.id, 'heal');
  const s = cmbStats(x); const before = num(s.hp.cur);
  // HP negativo: a cura leva no máximo a 0 e estabiliza (livro: Morte; rules/combat.js)
  const h = healFromDown(before, v, s.hp.max); s.hp.cur = h.hp; if (h.stable && s.o.death) s.o.death.stable = true;
  logLine(`${L_nm(cmbName(x))} ${L_ok('recupera')} ${L_n(fmt(s.hp.cur - before))} HP (${fmt(s.hp.cur)}/${fmt(s.hp.max)}).`
    + (h.stable ? ' Estava com HP negativo: a cura para no 0 e ele fica estabilizado.' : ''));
}
// redução fixa do alvo: RD (armadura, Resiliência, bônus; RD do demônio) + Aura de Batalha (rules/combat.js)
function cmbFlat(x) {
  const s = cmbStats(x); const o = s.o;
  const rd = rdNum(x.kind === 'char' ? derived(o).rd : (x.rd ?? o.rd));
  const aura = s.skills.some(k => k.name === 'Aura de Batalha') ? auraFlat(s.level) : 0;
  return { rd, aura, total: rd + aura };
}
// dano na ordem do livro (damageSteps, rules/combat.js): bônus em % somados (opts.pct do atacante + fraqueza + Rakunda),
// resistência, reduções em % (Rakukaja, Guard; máx. −75%), reduções fixas (máx. metade), mínimo 1.
// opts.flatShare: parte da redução fixa que cabe a este pedaço (dano de dois elementos divide a RD).
// Retorna {final, oneMore, blocked (anulou/absorveu/refletiu), killed (caiu agora)}
function applyDamage(attacker, x, raw, element, opts = {}) {
  const s = cmbStats(x); const notes = []; let oneMore = false; const guarded = opts.guard ?? !!x.guard;
  const rel = element ? (s.aff[element]?.rel || '') : '';
  btFxHit(x.id, ['Nul', 'Ref', 'Abs'].includes(rel) ? 'block' : DMG_PHYS.includes(element) ? 'phys' : 'mag', element); // animação (btanim.js)
  if (opts.crit) btFxTag(x.id, 'crit'); btFxTag(x.id, { Fraq: guarded ? 'guard' : 'weak', Nul: 'block', Abs: 'absorb', Ref: 'reflect' }[rel]);
  const weak = rel === 'Fraq' && !guarded;
  if (rel === 'Fraq') { if (guarded) notes.push('Guard: sem bônus de fraqueza'); else { oneMore = true; notes.push('FRAQUEZA +50%'); } }
  else if (rel === 'Res') notes.push('resiste ×0,5');
  else if (rel === 'Nul') { logLine(`${L_nm(cmbName(x))} ${L_c('anula')} ${esc(element)}.`); return { final: 0, blocked: true }; }
  else if (rel === 'Abs') { healTarget(x, roundMT(raw)); logLine(`${L_nm(cmbName(x))} ${L_c('absorve')} ${esc(element)}.`); return { final: 0, blocked: true }; }
  else if (rel === 'Ref') {
    logLine(`${L_nm(cmbName(x))} ${L_c('reflete')} ${esc(element)} como Almighty!`);
    if (attacker) applyDamage(null, attacker, raw, 'Almighty'); return { final: 0, blocked: true };
  }
  const raku = num(x.buffs?.raku) + (x.kind === 'char' ? num(s.o.buffs?.raku) : 0); const rk = rakuSplit(raku);
  if (raku) notes.push(`Raku ${sign(raku)}`);
  if (opts.half) notes.push('DEF no empate: 50%');
  const fl = cmbFlat(x); const guardVit = guarded ? Math.max(0, attrMod(s.attrs.VIT)) : 0;
  const flat = (fl.total + guardVit) * (opts.flatShare ?? 1);
  if (guarded) { x.guard = false; notes.push('Guard −25%' + (guardVit ? ` e −${fmt(guardVit)} (VIT)` : '')); btFxTag(x.id, 'guard'); }
  const red = rk.red + (guarded ? 0.25 : 0);
  const st = damageSteps({ raw, pct: num(opts.pct) + rk.pct, weak, res: rel === 'Res', red, half: !!opts.half, flat });
  if (st.bonus) notes.unshift(`bônus ${sign(Math.round(st.bonus * 100))}%`);
  if (st.flat) notes.push(`redução fixa −${fmt(roundMT(st.flat))}${fl.aura ? ' (com Aura de Batalha)' : ''}`);
  const dmg = Math.max(1, roundMT(st.dmg)); // dano causado nunca é menor que 1 (mesmo com fórmula negativa, Raku ou Guard)
  const before = num(s.hp.cur); s.hp.cur = Math.max(0, before - dmg); // no simulador o HP para em 0 (sem testes de morte)
  logLine(`${L_nm(cmbName(x))} recebe ${L_no(fmt(dmg))} de dano${element ? ' de ' + esc(element) : ''}${notes.length ? ' <span class="mut">(' + esc(notes.join(', ')) + ')</span>' : ''} → HP ${fmt(s.hp.cur)}.`);
  if (s.hp.cur <= 0 && before > 0) btFxTag(x.id, 'death');
  const killed = s.hp.cur <= 0 && before > 0; if (killed) logLine(`${L_nm(cmbName(x))} ${L_no('caiu')}.`);
  return { final: dmg, oneMore, killed };
}

// dano de mais de um elemento: cada parte (metade/metade) passa pela relação do alvo naquele elemento
const DAMAGE_ELS = [...AFF_GROUPS[0].list, ...AFF_GROUPS[1].list, 'Almighty'];
function applyDamageEls(attacker, x, total, els, opts = {}) {
  if (els.length < 2) return applyDamage(attacker, x, total, els[0] || '', opts);
  if (num(total) < els.length) return applyDamage(attacker, x, total, els[0], opts); // pouco dano: não dá para dividir
  logLine(`Dano dividido: ${damageSplit(total, els).map(p => `${fmt(p.v)} de ${esc(p.el)}`).join(' + ')}.`);
  const out = { final: 0, oneMore: false, blocked: false, killed: false };
  const part = { ...opts, guard: opts.guard ?? !!x.guard, flatShare: 1 / els.length }; // Guard e redução fixa valem para o golpe inteiro
  damageSplit(total, els).forEach(p => {
    const r = applyDamage(attacker, x, p.v, p.el, part); out.final += num(r.final); out.oneMore ||= !!r.oneMore; out.blocked ||= !!r.blocked; out.killed ||= !!r.killed;
  });
  return out;
}

// AÇÃO: atacante escolhe a skill (ou ataque básico), alvo escolhe ESQ/DEF, e o app resolve tudo
ACT['cmb-act'] = el => {
  const x = cmbById(el.dataset.arg); const s = cmbStats(x); const st = cmbState();
  const targets = st.list.filter(t => t.id !== x.id);
  UI.cact = { from: x.id };
  openModal(`<h2>AÇÃO DE ${esc(s.name)}</h2>
    <div class="grid g2" style="gap:8px">
      <label class="f"><span>HABILIDADE</span><select id="ca-sk">${basicOptions(x)}${s.skills.map((k, i) => opt(i, '', `${k.name} (${k.category}${k.mp ? ', MP ' + k.mp : ''})`)).join('')}</select></label>
      <label class="f"><span>ALVO</span><select id="ca-t">${targets.map(t => opt(t.id, '', cmbName(t))).join('')}</select></label>
      <label class="f"><span>ALVO SE DEFENDE COM</span><select id="ca-def"><option value="esq">Esquiva</option><option value="def">Defesa (com arma/armadura)</option><option value="body">Defesa com o corpo (máx. 50%)</option><option value="none">Não se defende</option></select></label>
      <label class="f"><span>BÔNUS DE ACERTO</span><input type="number" id="ca-b" value="0"></label>
      <label class="f"><span>TROCAR O DANO DO ATAQUE (opcional)</span><input type="text" id="ca-basic" value="" placeholder="usa o da ficha"></label>
      <label class="f"><span>RESIST. DO ALVO (EFEITOS, TOTAL)</span><input type="number" id="ca-res" value="0" title="0 = usa o atributo de resistência do efeito na ficha do alvo"></label></div>
    <p class="tiny dim">Acerto: 1d50 + modificador (FOR no corpo a corpo, TEC em armas e skills físicas, INT em magias). Efeitos de status não precisam acertar.</p>
    <div class="row" style="margin-top:8px"><button class="btn big grn" data-act="cmb-act-ok" ${targets.length ? '' : 'disabled'}>RESOLVER</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['cmb-act-ok'] = () => {
  const st = cmbState(); cmbTagNames(st); const x = cmbById(UI.cact.from); const s = cmbStats(x); omSpend(st, x);
  const g = id => document.getElementById(id).value;
  const t = cmbById(g('ca-t')); const ts = cmbStats(t); const defMode = g('ca-def'); const skI = +g('ca-sk'); const bonus = num(g('ca-b'));
  const basicF = g('ca-basic'), resT = num(g('ca-res'));
  closeModal();
  const sk = skI >= 0 ? s.skills[skI] : basicSkill(x, -1 - skI, basicF.trim()); // ataque básico registrado na ficha (cmbatk.js)
  btFxStart(x, t, sk); // marca atacante e alvo na tela
  if (sk.poder) { puRun(s.o, x, t, { def: defMode, bonus }); refresh(); return; } // Poder Único montado (poder.js)
  if (sk.category === 'Efeito') {
    // resistência do alvo: a digitada, ou o atributo de resistência do efeito na ficha do alvo; afinidade do alvo no elemento conta contra
    const o = s.o; const ef = effectDef(effectOfSkill(sk)?.n); const res = resT || (ef ? effectResistVal(ef, ts.attrs) : 0);
    const out = useSkill(o, sk, { target: { resist: res, aff: effectAffOf(ef, ts.o), less: cmbEffShield(t, ef?.n) } });
    btFxHit(t.id, out?.effect?.ok ? 'fx' : 'miss');
    if (out?.effect?.ok) { const name = ef?.n || effectOfSkill(sk)?.n || 'Efeito'; t.effects.push(newEffect(name, effectExitDiff(effectDef(name), s.attrs, s.level, effectAffOf(effectDef(name), o), res)));
      if (omEffectWeak(effectDef(name), t)) omGrant(st, x, t, sk, 0, 'alvo fraco ao efeito'); }
    saveState(); refresh(); return;
  }
  if (sk.category === 'Suporte' || sk.heal) {
    const o = s.o; const mp = skillCost(o, sk).mp; if (mp && num(o.mp.cur) < mp) { toast('MP insuficiente.', 'bad'); return; }
    o.mp.cur = num(o.mp.cur) - mp;
    if (sk.heal && sk.formula) { const r = rollDamage(o, sk.formula, sk.name, { heal: true }); healTarget(t, r.total); }
    else { const b = BUFFS.find(b => sk.name.startsWith(b.up) || sk.name.startsWith(b.down)); if (b) buffApply(t, b.k, sk.name.startsWith(b.up) ? 1 : -1, o); logLine(`${L_c(sk.name)} de ${L_nm(cmbName(x))} em ${L_nm(cmbName(t))}${b ? ` (${b.n} ${sign(t.buffs[b.k])})` : ''}.`); }
    saveState(); refresh(); return;
  }
  // custo
  const o = s.o; const { mp, hp: hpc } = skillCost(o, sk);
  if (mp && num(o.mp.cur) < mp) { toast('MP insuficiente.', 'bad'); return; }
  o.mp.cur = num(o.mp.cur) - mp; o.hp.cur = num(o.hp.cur) - hpc;
  // acerto
  const at = sk.basic ? sk.hit : hitAttrOf(sk) || 'TEC';
  const mod = attrMod(s.attrs[at]) + bonus + 4 * (num(x.buffs.suku) + (x.kind === 'char' ? num(o.buffs?.suku) : 0)); const eb = clBoostTake(x);
  const noMiss = /nunca pode errar|não precisa (de )?acerto|não precisa ser acertada/i.test(sk.desc || '');
  const r = noMiss ? null : rollTest(o, { label: `${sk.name} (${at})`, mod, extra: eb.adv ? 1 : 0 });
  const natCrit = !!r?.crit, fumble = !!r?.fumble;
  let hit = true, half = false;
  if (r && !natCrit) {
    if (fumble) hit = false;
    else if (defMode === 'esq') hit = r.total >= ts.esq;
    else if (defMode === 'def' || defMode === 'body') { if (r.total > ts.def) hit = true; else if (r.total === ts.def) half = true; else { hit = defMode === 'body'; half = defMode === 'body'; } }
  }
  if (!hit) btFxHit(t.id, 'miss');
  if (!hit) { logLine(`${L_nm(cmbName(t))} ${defMode === 'esq' ? 'esquivou' : 'bloqueou'} (${fmt(r.total)} vs ${defMode === 'esq' ? 'ESQ ' + fmt(ts.esq) : 'DEF ' + fmt(ts.def)}).${fumble ? ' Falha automática: o mestre decide a punição.' : ''}`); saveState(); refresh(); return; }
  if (!sk.formula && isInstakill(sk)) { cmbInstakill(x, t, sk); saveState(); refresh(); return; }
  if (!sk.formula) { logLine(`${L_c(sk.name)} acertou ${L_nm(cmbName(t))}.`); saveState(); refresh(); return; }
  const crit = natCrit || alwaysCrit(sk); // "sempre causa dano crítico": +50% e Mais Um!, mas sem devolver MP (maisum.js)
  const mult = (sk.category === 'Física' ? 1 + 0.25 * (num(x.buffs.taru) + num(o.buffs?.taru)) : sk.category === 'Mágica' ? 1 + 0.25 * (num(x.buffs.maka) + num(o.buffs?.maka)) : 1);
  const dmg = rollDamage(o, sk.formula, sk.name, { crit, mult, defer: true }); // os bônus somam no alvo com a fraqueza
  const res = applyDamageEls(x, t, dmg.total, sk.els || skillDamageEls(sk.element, sk.formula, DAMAGE_ELS), { half, crit, pct: dmg.pct + eb.pct });
  if (res.killed) clOnKill(x, t); // Atma: rodada sem custo; Gaze aberto nele: vira Demon Key
  omGrant(st, x, t, sk, mp, omWhy(x, res, crit)); // Mais Um!: crítico, fraqueza ou derrubada (maisum.js)
  if (res.blocked) cmbCancelRest(st, x); // anulou, refletiu ou absorveu
  saveState(); refresh();
};

// escudo do alvo contra efeitos (pontos no d100, somados, máx. 50): Guard 20, Máscara Infernal 20, Resistir <Efeito> 40
function cmbEffShield(t, efName) {
  const ts = cmbStats(t);
  return effectShield([t.guard ? EFFECT_SHIELD_GUARD : 0, ...passiveShield(ts.skills.map(k => k.name), efName)]);
}
// morte instantânea (Hama, Mudo, Mamudo…): d100 + SOR + afinidade − SOR do alvo − afinidade do alvo ≥ 101 − chance (Guard −10)
function cmbInstakill(x, t, sk) {
  const s = cmbStats(x), ts = cmbStats(t); const el = canonAff(sk.element) || sk.element; const chance = instakillChance(sk);
  const rel = ts.aff[el]?.rel || '';
  if (['Nul', 'Ref', 'Abs'].includes(rel)) { btFxHit(t.id, 'block'); logLine(`${L_nm(cmbName(t))} ${L_c('anula')} ${esc(sk.name)}.`);
    cmbCancelRest(cmbState(), x); return; }
  const mod = instakillMod({ sor: s.attrs.SOR, aff: num(s.aff[el]?.v), tsor: ts.attrs.SOR, taff: num(ts.aff[el]?.v), guard: !!t.guard });
  const need = instakillNeed(chance); const g = diceGroup(`${sk.name} · morte instantânea`); const r = die(100); const ok = r + mod >= need;
  g.total = r + mod; g.note = `precisa ${need} · ${ok ? 'MORTE' : 'RESISTIU'}`;
  const why = `precisa ${need}, chance ${chance}%${t.guard ? ', Guard −10' : ''}`;
  logLine(`${L_c(sk.name)} em ${L_nm(cmbName(t))}: d100 ${L_n(r)} ${sign(mod)} = <b>${r + mod}</b> (${why}).`);
  if (!ok) { btFxHit(t.id, 'miss'); logLine(`${L_nm(cmbName(t))} ${L_ok('resistiu')}.`); return; }
  btFxHit(t.id, 'fx'); const hs = ts.hp; const before = num(hs.cur); hs.cur = Math.min(before, 0);
  if (before > 0) { btFxTag(t.id, 'death'); logLine(`${L_nm(cmbName(t))} ${L_no('vai a 0 de HP')} (semimorte).`); }
}

// ── Devil Summoner (livro: Linhagens): os demônios invocados não rolam iniciativa e agem logo depois do turno dele ──
// id da entrada do summoner na luta, se x for um demônio dele (rules/combat.js: followOwners)
function cmbOwnerId(x, st = cmbState()) {
  if (x.kind !== 'demon') return null;
  const c = S.chars.find(o => (o.demons || []).some(d => d.id === x.ref)); if (!c || !linIs(c, LIN_DEVIL)) return null;
  return st.list.find(y => y.kind === 'char' && y.ref === c.id)?.id || null;
}
// reordena mantendo a vez de quem está agindo; o demônio mostra a iniciativa do dono
function cmbFollow(st) {
  const cur = st.list[st.turn]; st.list = followOwners(st.list, x => cmbOwnerId(x, st));
  st.list.forEach(x => { const o = cmbOwnerId(x, st); if (o) x.init = cmbById(o)?.init ?? x.init; });
  st.turn = Math.max(0, st.list.indexOf(cur)); saveState();
}
// Nulificar, refletir ou absorver (livro: Afinidades Elementais): o atacante perde as ações e reações que ainda tinha
// nesta rodada, inclusive a ação extra do Mais Um! e o bastão
function cmbCancelRest(st, x) {
  st.oneMore = null; x.noReact = st.round;
  logLine(`<span class="mut">${esc(cmbName(x))} perde as ações e reações que ainda tinha nesta rodada.</span>`);
}
