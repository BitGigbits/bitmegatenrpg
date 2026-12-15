// ═══ VANTAGENS: o que cada uma muda na ficha quando é adquirida ═══
// Cada vantagem do livro foi lida uma a uma. As que mudam a ficha (afinidade, resistência, bônus fixo, skills, perícias)
// ou pedem uma escolha do jogador estão em VANT_FX. As outras são regras de mesa: ficam só com o texto.
// A escolha fica gravada em c.vantFx[nome] = { ch: escolhas, undo: o que foi somado (para tirar a vantagem depois) }.
// Na criação a escolha é feita no passo 3 (ou 5, se depende das afinidades) e aplicada ao registrar.

const VANT_HERED = ['Agi', 'Zio', 'Garu', 'Bufu', 'Tera', 'Psi', 'Kouha', 'Eiha', 'Di'];
const VANT_WALLS = ['Parede Verde', 'Parede Azul', 'Parede Branca', 'Parede Vermelha', 'Parede Laranja', 'Parede Roxa',
  'Parede Negra', 'Parede Cinzenta'];
const affV = (c, n) => num(c.aff?.[n]?.v);
const vantMagicT1 = () => dbSkills().filter(s => s.category === 'Mágica' && (s.tier || 1) <= 1).map(s => s.name);
const VANT_FX = {
  'Resiliência I': {
    sum: 'Escolha o efeito de status que o personagem resiste. Redução de dano e cura +25% entram sozinhas pelo nível.',
    ask: [{ k: 'effect', type: 'list', label: 'EFEITO QUE RESISTE', opts: () => dbEffects().map(e => e.n) }],
    rd: lv => 1 + [2, 4, 6, 7, 9, 11, 14, 17, 20, 23, 26, 30].filter(x => lv >= x).length
  },
  'Resiliência II': {
    sum: 'Rola 2 resistências extras aleatórias (sem somar afinidade). Redução de dano e cura +25% entram sozinhas pelo nível.',
    roll: true, rd: lv => 2 + 2 * [3, 5, 7, 9, 11, 14, 17, 21, 24, 27].filter(x => lv >= x).length
  },
  'Julgamento': {
    sum: 'Escolha a tendência que recebe o dano adicional.',
    ask: [{ k: 'align', type: 'list', label: 'TENDÊNCIA', opts: () => ['Chaos', 'Law', 'Neutral'] }]
  },
  'Caçador de Linhagens': {
    sum: 'Escolha a linhagem caçada.',
    ask: [{ k: 'lineage', type: 'list', label: 'LINHAGEM', opts: () => LINEAGES.map(l => l.n) }]
  },
  'Sagacidade': { sum: '+1 de deslocamento permanente (o +2 de acerto vale em toda rolagem de acerto).', bonus: { move: 1 } },
  'Alerta': { sum: '+5 de Percepção Passiva.', bonus: { pp: 5 } },
  'Conjurador Eficaz': { sum: '+4 de resistência a efeitos (entra no teste para sair de efeitos).', effBonus: 4 },
  'Magia Hereditária': {
    sum: 'Escolha 2 magias: entram na ficha sem ocupar slot.',
    ask: [{ k: 'spells', type: 'multi', n: 2, label: 'DUAS MAGIAS', opts: () => VANT_HERED }]
  },
  'Barreiras Elementais': { sum: 'As 8 Paredes entram na ficha sem ocupar slot, com custo −2.', walls: true },
  'Escriba Mágico': {
    sum: 'Escolha as 3 magias que o personagem já conhece (não ficam escritas nem ocupam slot).',
    ask: [{ k: 'known', type: 'multi', n: 3, label: 'TRÊS MAGIAS CONHECIDAS', opts: vantMagicT1 }]
  },
  'Aproveitando Fraquezas': {
    sum: '+1 em 3 elementos com +0 ou −1; depois +1 em um elemento com +1 ou mais.', afterAff: true,
    ask: [{ k: 'low', type: 'multi', n: 3, label: '+1 EM 3 ELEMENTOS COM +0 OU −1', aff: true, opts: c => AFFS.filter(n => [0, -1].includes(affV(c, n))) },
      { k: 'high', type: 'list', label: '+1 EM UM ELEMENTO COM +1 OU MAIS (conta o +1 de cima)', aff: true, opts: c => AFFS.filter(n => affV(c, n) >= 0) }]
  },
  'Redirecionar': {
    sum: 'Escolha a resistência extra (sobe a relação e +1 de afinidade, como as resistências da criação).',
    ask: [{ k: 'el', type: 'list', label: 'RESISTÊNCIA EXTRA', opts: () => AFF_RESISTIBLE, aff: true }]
  },
  'Mestre das Perícias': {
    sum: '+6 pontos de perícia: escolha onde vai cada um.',
    ask: [{ k: 'per', type: 'points', n: 6, label: 'SEIS PONTOS DE PERÍCIA' }]
  },
  'Comerciante': { sum: 'Anote o tipo de comércio do personagem.', ask: [{ k: 'trade', type: 'text', label: 'TIPO DE COMÉRCIO' }] }
};
const vantDef = n => MT_BOOK.archetypes.flatMap(a => a.vantagens).find(v => v.name === n) || null;
const vantNeedsChoice = n => !!(VANT_FX[n]?.ask || VANT_FX[n]?.roll);
const vantState = (c, n) => (c.vantFx || {})[n] || null;
// a vantagem pede escolha e ela ainda não foi feita
const vantPending = (c, n) => vantNeedsChoice(n) && !Object.keys(vantState(c, n)?.ch || {}).length;
// redução de dano e bônus de efeito das vantagens (somados em rdText e no teste para sair)
const vantRd = c => (c.vantagens || []).reduce((s, n) => s + (VANT_FX[n]?.rd ? VANT_FX[n].rd(num(c.level, 1)) : 0), 0);
const vantEffBonus = c => (c.vantagens || []).reduce((s, n) => s + num(VANT_FX[n]?.effBonus), 0);
const vantResists = c => (c.vantagens || []).map(n => vantState(c, n)?.ch?.effect).filter(Boolean);

// peso das vantagens do próprio arquétipo e o máximo (2; +2 por vantagem extra liberada no nível 10 e 20)
function vantPeso(c) { const A = archetypeOf(c); return A.vantagens.filter(v => c.vantagens.includes(v.name)).reduce((s, v) => s + num(v.peso), 0); }
const vantPesoMax = c => 2 + 2 * vantSlotsAt(num(c.level, 1));
function vantFits(c, v) {
  if (c.vantagens.includes(v.name) || !archetypeOf(c).vantagens.some(x => x.name === v.name)) return true;
  return vantPeso(c) + num(v.peso) <= vantPesoMax(c);
}

// ── aplicar e desfazer ──
function vantApply(c, n) {
  const fx = VANT_FX[n]; if (!fx) return '';
  c.vantFx = c.vantFx || {}; const st = c.vantFx[n] = c.vantFx[n] || {}; if (st.undo) return ''; const ch = st.ch || {};
  const u = { aff: [], bonus: {}, skills: [], per: [] }; const out = [];
  const affUp = (el, rel, dv) => {
    const x = c.aff[el]; if (!x) return; u.aff.push({ el, rel: x.rel, v: x.v });
    if (rel) x.rel = REL_UP[x.rel === 'Fraq' ? '' : x.rel]; x.v = clamp(x.v + dv, -AFF_MAX, AFF_MAX);
  };
  Object.entries(fx.bonus || {}).forEach(([k, v]) => { c.bonus[k] = num(c.bonus[k]) + v; u.bonus[k] = v; out.push(`${k} +${v}`); });
  if (n === 'Aproveitando Fraquezas') {
    const els = [...(ch.low || []), ch.high].filter(Boolean); els.forEach(el => affUp(el, false, 1)); out.push(`afinidade +1 em ${els.join(', ')}`);
  }
  if (n === 'Redirecionar' && ch.el) { affUp(ch.el, true, 1); out.push(`resistência a ${ch.el}`); }
  if (n === 'Resiliência II') { (ch.rolled || []).forEach(el => affUp(el, true, 0)); out.push(`resistências: ${(ch.rolled || []).join(', ')}`); }
  const give = (name, patch) => {
    const s = dbSkills().find(x => x.name === name); if (!s || c.skills.some(x => x.name === name)) return;
    c.skills.push({ ...deep(s), slot: slotOfSkill(s), vant: n, from: n, ...patch(s) }); u.skills.push(name);
  };
  if (n === 'Magia Hereditária') (ch.spells || []).forEach(x => give(x, () => ({})));
  if (fx.walls) VANT_WALLS.forEach(x => give(x, s => ({ mp: String(Math.max(0, costValue(s.mp, 0) - 2)) })));
  if (u.skills.length) out.push(`skills sem slot: ${u.skills.join(', ')}`);
  if (n === 'Mestre das Perícias') (ch.per || []).filter(Boolean).forEach(p => { if (vantPerAdd(c, p, 1)) u.per.push(p); });
  if (u.per.length) out.push(`perícias +${u.per.join(', +')}`);
  st.undo = u; return out.join('; ');
}
// +1/−1 numa perícia (ou área de Pesquisa), dentro de 0..PERICIA_MAX; devolve se mudou
function vantPerAdd(c, name, dv) {
  const p = periciaList(c).find(x => x.n === name); if (!p) return false;
  const q = p.pesq !== undefined ? c.pesquisa[p.pesq] : null; const was = q ? num(q.lv) : perLvl(c, name);
  const v = clamp(was + dv, 0, PERICIA_MAX); if (v === was) return false;
  if (q) q.lv = v; else c.pericias[name] = v; return true;
}
function vantUndo(c, n) {
  const st = vantState(c, n); const u = st?.undo; if (u) {
    u.aff.slice().reverse().forEach(a => { if (c.aff[a.el]) { c.aff[a.el].rel = a.rel; c.aff[a.el].v = a.v; } });
    Object.entries(u.bonus).forEach(([k, v]) => { c.bonus[k] = num(c.bonus[k]) - v; });
    c.skills = c.skills.filter(s => !(s.vant === n && u.skills.includes(s.name)));
    u.per.forEach(p => vantPerAdd(c, p, -1));
  }
  if (c.vantFx) delete c.vantFx[n];
}
// tirar a vantagem desfaz o que ela somou
function vantRemove(c, n) { vantUndo(c, n); c.vantagens = c.vantagens.filter(x => x !== n); }

// ── janela de escolha: onDone(ch) recebe as escolhas já conferidas ──
function vantChoose(c, n, onDone) {
  const fx = VANT_FX[n]; const v = vantDef(n); const ch = deep(vantState(c, n)?.ch || {});
  // o sorteio fica guardado: cancelar e abrir de novo não sorteia outra vez
  if (fx.roll && !ch.rolled) { c.vantRolls = c.vantRolls || {}; ch.rolled = c.vantRolls[n] = c.vantRolls[n] || vantRollRes(); }
  UI.vch = { c, n, ch, onDone };
  const rolled = fx.roll ? ch.rolled.map(el => `${affIcon(el, 'sm')} <b>${esc(affName(el))}</b>`).join(', ') : '';
  openModal(`<h2>${esc(v?.icon || '◆')} ${esc(n.toUpperCase())}</h2><p class="small">${esc(fx.sum)}</p>
    ${(fx.ask || []).map(q => vantField(c, q, ch)).join('')}
    ${fx.roll ? `<p class="small">Resistências sorteadas (2 × 1d${AFF_RESISTIBLE.length}): ${rolled}</p>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn big grn" data-act="vch-ok">CONFIRMAR</button>
      <button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`,
  () => { saveState(); refresh(); });
}
function vantField(c, q, ch) {
  const opts = q.opts ? q.opts(c) : []; const lab = o => (q.aff ? `${affName(o)} (${sign(affV(c, o))})` : o);
  const head = `<span>${esc(q.label)}</span>`;
  if (q.type === 'text') return `<label class="f">${head}<input type="text" data-vch="${q.k}" value="${esc(ch[q.k] || '')}"></label>`;
  if (q.type === 'list') {
    return `<label class="f">${head}<select data-vch="${q.k}"><option value="">— escolha —</option>
      ${opts.map(o => opt(o, ch[q.k] || '', lab(o))).join('')}</select></label>`;
  }
  if (q.type === 'multi') {
    const sel = ch[q.k] || [];
    const box = o => `<label class="row affpick"><input type="checkbox" data-vch-multi="${q.k}" value="${esc(o)}" ${sel.includes(o) ? 'checked' : ''}>
      ${q.aff ? affIcon(o, 'sm') + ' ' : ''}${esc(lab(o))}</label>`;
    return `<h3>${esc(q.label)} <span class="tiny dim">(${q.n})</span></h3><div class="grid g3 affpicks">${opts.map(box).join('')}</div>`;
  }
  const per = periciaList(c); const cur = ch[q.k] || [];
  const pick = i => `<select data-vch-pt="${q.k}" aria-label="Ponto ${i + 1}"><option value="">—</option>
    ${per.map(p => opt(p.n, cur[i] || '', `${p.n} (Nv ${p.lv})`)).join('')}</select>`;
  return `<h3>${esc(q.label)}</h3><div class="row">${Array.from({ length: q.n }, (_, i) => pick(i)).join('')}</div>`;
}
// Resiliência II: 2 resistências diferentes, sorteadas entre os elementos resistíveis
function vantRollRes() {
  const N = AFF_RESISTIBLE.length; const g = diceGroup(`Resiliência II · 2 resistências (1d${N})`); const out = [];
  while (out.length < 2) { const el = AFF_RESISTIBLE[die(N) - 1]; if (!out.includes(el)) out.push(el); }
  g.note = out.join(', '); return out;
}
// lê o formulário e confere as regras da vantagem
function vantReadForm() {
  const z = UI.vch; const asks = VANT_FX[z.n].ask || []; const ch = z.ch; const root = document.getElementById('modal-root');
  const all = sel => [...root.querySelectorAll(sel)];
  all('[data-vch]').forEach(el => { ch[el.dataset.vch] = el.value.trim(); });
  asks.filter(q => q.type === 'multi').forEach(q => { ch[q.k] = all(`[data-vch-multi="${q.k}"]:checked`).map(el => el.value); });
  asks.filter(q => q.type === 'points').forEach(q => { ch[q.k] = all(`[data-vch-pt="${q.k}"]`).map(el => el.value); });
  const errs = [];
  asks.forEach(q => {
    if ((q.type === 'list' || q.type === 'text') && !ch[q.k]) errs.push(`Falta: ${q.label.toLowerCase()}.`);
    if (q.type === 'multi' && ch[q.k].length !== q.n) errs.push(`Marque ${q.n} em "${q.label.toLowerCase()}" (marcou ${ch[q.k].length}).`);
    if (q.type === 'points' && ch[q.k].filter(Boolean).length !== q.n) errs.push(`Distribua os ${q.n} pontos de perícia.`);
  });
  if (z.n === 'Aproveitando Fraquezas' && ch.high && affV(z.c, ch.high) + ((ch.low || []).includes(ch.high) ? 1 : 0) < 1) {
    errs.push('O último +1 precisa ir num elemento com +1 ou mais.');
  }
  if (z.n === 'Mestre das Perícias') {
    const cnt = {}; (ch.per || []).filter(Boolean).forEach(p => { cnt[p] = (cnt[p] || 0) + 1; });
    Object.entries(cnt).forEach(([p, k]) => {
      const lv = periciaList(z.c).find(x => x.n === p)?.lv || 0; if (lv + k > PERICIA_MAX) errs.push(`${p}: passaria do nível ${PERICIA_MAX}.`);
    });
  }
  return errs;
}
ACT['vch-ok'] = () => {
  const z = UI.vch; if (!z) return; const errs = vantReadForm();
  if (errs.length) { toast(errs[0], 'bad'); return; }
  UI.vch = null; closeModal(); z.onDone(z.ch);
};
// grava a escolha e aplica o efeito na ficha (refazer a escolha desfaz a anterior)
function vantSetChoice(c, n, ch) {
  vantUndo(c, n); if (!c.vantagens.includes(n)) c.vantagens.push(n);
  c.vantFx = c.vantFx || {}; c.vantFx[n] = { ch: ch || {} }; const what = vantApply(c, n);
  if (what) logLine(`${L_nm(c.name)} · ${L_c(n)}: ${esc(what)}.`); saveState(); refresh();
}
// adquirir na ficha (aba PERFIL): escolhe e aplica na hora
function vantAcquire(c, n) { if (vantNeedsChoice(n)) vantChoose(c, n, ch => vantSetChoice(c, n, ch)); else vantSetChoice(c, n, null); }
// escolher (ou refazer) a escolha de uma vantagem que já está na ficha
function vantChooseApply(c, n) { vantChoose(c, n, ch => vantSetChoice(c, n, ch)); }
ACT['vant-choose'] = el => { const c = activeChar(); if (c) vantChooseApply(c, el.dataset.arg); };
// cartão da ficha: mostra o que foi escolhido, ou o botão para escolher
function vantChoiceHTML(c, n) {
  if (!VANT_FX[n] || !c.vantagens.includes(n)) return '';
  const btn = label => `<button class="btn ${label === 'ESCOLHER' ? 'ylw' : 'ghost'}" data-act="vant-choose" data-arg="${esc(n)}">${label}</button>`;
  if (vantPending(c, n)) return `<p class="small or">Falta a escolha desta vantagem. ${btn('ESCOLHER')}</p>`;
  return `<p class="small cy">✔ ${esc(vantChoiceText(c, n))} ${vantNeedsChoice(n) ? btn('TROCAR') : ''}</p>`;
}
const vantChoiceText = (c, n) => {
  const parts = Object.values(vantState(c, n)?.ch || {}).map(v => (Array.isArray(v) ? v.filter(Boolean).join(', ') : v)).filter(Boolean);
  return parts.join(' · ') || VANT_FX[n].sum;
};
