// ═══ Poder Único como macro: o jogador monta passos (dano, cura, buff, efeito, texto) e o poder vira uma habilidade da ficha ═══
// c.poder.macro = { on, mp, hp, hit ('' = nunca erra), cat ('Física'|'Mágica', para Taru/Maka), steps: [...] }
// cada passo roda em ordem; "se" encadeia: sempre, só se o acerto passou, ou só se o passo anterior funcionou.
// Vale para personagens e NPCs (NPC é uma ficha). No combate aparece no FIGHT como "★ nome"; fora dele, USAR rola tudo no registro.
const PU_TYPES = [['dano', 'DANO'], ['cura', 'CURA'], ['buff', 'BUFF/DEBUFF'], ['efeito', 'EFEITO'], ['texto', 'TEXTO']];
const PU_ALVO = [['alvo', 'O alvo'], ['eu', 'Em si mesmo'], ['inimigos', 'Todos os inimigos'], ['aliados', 'Todos os aliados']];
const PU_SE = [['sempre', 'sempre'], ['acerto', 'se acertou'], ['anterior', 'se o passo anterior funcionou']];
const PU_NEW = {
  dano: () => ({ t: 'dano', f: '2d8 + INT', el: '', alvo: 'alvo', se: 'acerto' }),
  cura: () => ({ t: 'cura', f: '2d8 + MAG', alvo: 'eu', se: 'sempre' }),
  buff: () => ({ t: 'buff', k: 'taru', d: 1, alvo: 'eu', se: 'sempre' }),
  efeito: () => ({ t: 'efeito', n: 'Veneno', chance: 40, alvo: 'alvo', se: 'acerto' }),
  texto: () => ({ t: 'texto', txt: '', se: 'sempre' })
};
function puMacro(o) {
  const p = o.poder || (o.poder = { name: '', cat: 'Ultimates', text: '' });
  if (!p.macro) p.macro = { on: false, mp: 0, hp: 0, hit: 'INT', cat: 'Mágica', steps: [] };
  return p.macro;
}
const puName = o => '★ ' + (o.poder?.name || 'Poder Único');
// habilidade "virtual" que entra na lista de skills do combate
const puSkill = o => (o?.poder?.macro?.on && o.poder.macro.steps?.length
  ? [{ name: puName(o), category: 'Poder', poder: true, mp: num(o.poder.macro.mp) || '', desc: o.poder.text || '' }] : []);
const puCan = o => { const m = puMacro(o); return num(o.mp?.cur) >= num(m.mp) && (!num(m.hp) || num(o.hp?.cur) > num(m.hp)); };
// média do dano dos passos (para o AUTO decidir)
const puAvg = o => puMacro(o).steps.filter(s => s.t === 'dano').reduce((a, s) => a + Math.max(0, aiAvg(s.f, o)), 0);

// texto curto de um passo ("2d8 + INT de Fogo no alvo, se acertou")
function puStepText(s) {
  const al = (PU_ALVO.find(a => a[0] === s.alvo) || PU_ALVO[0])[1].toLowerCase();
  const se = s.se && s.se !== 'sempre' ? `, ${PU_SE.find(a => a[0] === s.se)?.[1]}` : '';
  if (s.t === 'dano') return `Dano ${s.f}${s.el ? ' de ' + s.el : ''} · ${al}${se}`;
  if (s.t === 'cura') return `Cura ${s.f} · ${al}${se}`;
  if (s.t === 'buff') { const b = BUFFS.find(b => b.k === s.k); return `${b?.n || s.k} ${sign(num(s.d))} · ${al}${se}`; }
  if (s.t === 'efeito') return `${s.n} (chance ${num(s.chance, 40)}%) · ${al}${se}`;
  return `“${s.txt || '…'}”${se}`;
}
function puSheetHTML(c) {
  const m = puMacro(c);
  const list = m.steps.length ? `<ol class="pu-sum">${m.steps.map(s => `<li>${esc(puStepText(s))}</li>`).join('')}</ol>` : '';
  return `<div class="pu-box"><div class="row" style="gap:6px;flex-wrap:wrap"><b class="small">MACRO</b>
    <span class="tag ${m.on && m.steps.length ? 'gr' : 'dim'}">${m.on && m.steps.length ? 'habilidade ativa' : 'desligada'}</span>
    ${m.mp || m.hp ? `<span class="tag">${[m.mp ? 'MP ' + m.mp : '', m.hp ? 'HP ' + m.hp : ''].filter(Boolean).join(' · ')}</span>` : ''}
    <button class="btn" data-act="pu-edit">MONTAR</button>
    ${m.steps.length ? '<button class="btn grn" data-act="pu-use">USAR</button>' : ''}</div>${list}</div>`;
}

// ── editor ──
const puSel = (arg, list, v) => `<select data-act-change="pu-set" data-arg="${arg}">${list.map(([k, n]) => opt(k, String(v ?? ''), n)).join('')}</select>`;
const puIn = (arg, v, type = 'text', w = '') => `<input type="${type}" data-act-change="pu-set" data-arg="${arg}" value="${esc(String(v ?? ''))}"
  ${w ? ` style="width:${w}"` : ''}>`;
function puFields(s, i) {
  const f = k => `${i}|${k}`; const els = [['', '(o da fórmula)'], ...DAMAGE_ELS.map(e => [e, e])];
  const alvo = `<label class="f"><span>ONDE</span>${puSel(f('alvo'), PU_ALVO, s.alvo)}</label>`;
  if (s.t === 'dano') return `<label class="f"><span>FÓRMULA</span>${puIn(f('f'), s.f)}</label>
    <label class="f"><span>ELEMENTO</span>${puSel(f('el'), els, s.el)}</label>${alvo}`;
  if (s.t === 'cura') return `<label class="f"><span>FÓRMULA</span>${puIn(f('f'), s.f)}</label>${alvo}`;
  if (s.t === 'buff') {
    return `<label class="f"><span>QUAL</span>${puSel(f('k'), BUFFS.map(b => [b.k, `${b.n} (${b.d})`]), s.k)}</label>
    <label class="f"><span>QUANTO</span>${puSel(f('d'), [['1', '+1'], ['2', '+2'], ['-1', '−1'], ['-2', '−2']], s.d)}</label>${alvo}`;
  }
  if (s.t === 'efeito') {
    return `<label class="f"><span>EFEITO</span>${puSel(f('n'), dbEffects().map(e => [e.n, e.n]), s.n)}</label>
    <label class="f"><span>CHANCE %</span>${puIn(f('chance'), s.chance, 'number')}</label>${alvo}`;
  }
  return `<label class="f" style="grid-column:1/-1"><span>O QUE ACONTECE (vai para o registro)</span>${puIn(f('txt'), s.txt)}</label>`;
}
function puStepRow(s, i, n) {
  const se = i ? `<label class="f"><span>QUANDO</span>${puSel(`${i}|se`, PU_SE, s.se)}</label>`
    : `<label class="f"><span>QUANDO</span>${puSel(`${i}|se`, PU_SE.slice(0, 2), s.se)}</label>`;
  return `<div class="pu-step"><div class="pu-head"><b>${i + 1}. ${(PU_TYPES.find(t => t[0] === s.t) || ['', s.t])[1]}</b>
    <span class="row" style="gap:4px"><button class="btn ghost" data-act="pu-mv" data-arg="${i}|-1" ${i ? '' : 'disabled'} aria-label="Subir">↑</button>
    <button class="btn ghost" data-act="pu-mv" data-arg="${i}|1" ${i < n - 1 ? '' : 'disabled'} aria-label="Descer">↓</button>
    <button class="btn ghost rd" data-act="pu-del" data-arg="${i}" aria-label="Apagar passo">✕</button></span></div>
    <div class="grid g4" style="gap:6px">${puFields(s, i)}${se}</div></div>`;
}
function puEditor() {
  const c = activeChar(); if (!c) return; const m = puMacro(c);
  openModal(`<h2>PODER ÚNICO · ${esc(c.poder.name || 'sem nome')}</h2>
    <p class="tiny dim">Monte o poder como uma sequência de passos. Fórmulas aceitam dados e atributos (ex.: <b>3d8 + 2×INT + Fogo</b>).
      O acerto é rolado uma vez; cada passo pode depender dele ou do passo anterior. O mestre decide se o poder vale assim.</p>
    <label class="row" style="gap:8px;margin:6px 0"><input type="checkbox" data-act-change="pu-set" data-arg="-1|on" ${m.on ? 'checked' : ''}>
      <span>Usar como habilidade (aparece no FIGHT e no AUTO)</span></label>
    <div class="grid g4" style="gap:6px"><label class="f"><span>CUSTO MP</span>${puIn('-1|mp', m.mp, 'number')}</label>
      <label class="f"><span>CUSTO HP</span>${puIn('-1|hp', m.hp, 'number')}</label>
      <label class="f"><span>ACERTO COM</span>${puSel('-1|hit', [['', 'nunca erra'], ['FOR', 'FOR'], ['TEC', 'TEC'], ['INT', 'INT']], m.hit)}</label>
      <label class="f"><span>TIPO (Taru/Maka)</span>${puSel('-1|cat', [['Física', 'Física'], ['Mágica', 'Mágica']], m.cat)}</label></div>
    <div class="pu-steps">${m.steps.map((s, i) => puStepRow(s, i, m.steps.length)).join('') || '<p class="small dim">Nenhum passo ainda.</p>'}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">
      ${PU_TYPES.map(([k, n]) => `<button class="btn" data-act="pu-add" data-arg="${k}">+ ${n}</button>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn big grn" data-act="pu-use" ${m.steps.length ? '' : 'disabled'}>TESTAR (USAR)</button>
      <button class="btn ghost" data-act="modal-close">FECHAR</button></div>`, () => refresh());
}
ACT['pu-edit'] = () => puEditor();
ACT['pu-add'] = el => { puMacro(activeChar()).steps.push(PU_NEW[el.dataset.arg]()); saveState(); puEditor(); };
ACT['pu-del'] = el => { puMacro(activeChar()).steps.splice(+el.dataset.arg, 1); saveState(); puEditor(); };
ACT['pu-mv'] = el => {
  const [i, d] = el.dataset.arg.split('|').map(Number); const L = puMacro(activeChar()).steps; const j = i + d;
  if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; saveState(); puEditor();
};
ACT['pu-set'] = el => {
  const [i, k] = el.dataset.arg.split('|'); const m = puMacro(activeChar());
  const v = el.type === 'checkbox' ? el.checked : el.type === 'number' || k === 'd' ? num(el.value) : el.value;
  if (+i < 0) m[k] = v; else if (m.steps[+i]) m.steps[+i][k] = v;
  saveState(); // sem redesenhar: o foco continua no campo
};

// ── execução ──
function puTargets(alvo, x, t) {
  if (!x) return [];
  const st = cmbState(); const up = y => num(cmbStats(y).hp.cur) > 0;
  if (alvo === 'eu') return [x];
  if (alvo === 'inimigos') return st.list.filter(y => y.side !== x.side && up(y));
  if (alvo === 'aliados') return st.list.filter(y => y.side === x.side && up(y));
  return t ? [t] : [];
}
// acerto único do poder, com a defesa escolhida pelo alvo (mesma conta do FIGHT)
function puHit(o, x, t, m, def, bonus) {
  if (!m.hit) return { ok: true };
  const s = x ? cmbStats(x) : null; const ts = t ? cmbStats(t) : null;
  const mod = attrMod((s ? s.attrs : (o.bonus ? derived(o).attrs : o.attrs))[m.hit]) + num(bonus) + 4 * num(x?.buffs?.suku);
  const r = rollTest(o, { label: `${puName(o)} (${m.hit})`, mod });
  if (!ts || r.crit) return { ok: !r.fumble, crit: r.crit };
  if (r.fumble) return { ok: false };
  if (def === 'none') return { ok: true };
  if (def === 'esq') return { ok: r.total >= ts.esq, r };
  if (r.total > ts.def) return { ok: true };
  if (r.total === ts.def || def === 'body') return { ok: true, half: true };
  return { ok: false, r };
}
function puStep(s, ctx) {
  const { o, x, t, m, hit } = ctx; const tg = puTargets(s.alvo, x, t);
  if (s.t === 'texto') { logLine(`${L_c(puName(o))}: <i>${esc(s.txt || '')}</i>`); return true; }
  if (s.t === 'dano' || s.t === 'cura') {
    const heal = s.t === 'cura'; const buff = m.cat === 'Física' ? num(x?.buffs?.taru) : num(x?.buffs?.maka);
    const r = rollDamage(o, s.f, puName(o), { heal, crit: !heal && !!hit.crit, mult: heal ? 1 : 1 + 0.25 * buff, defer: !heal && !!x });
    if (heal) tg.forEach(y => healTarget(y, r.total));
    const els = s.el ? [s.el] : skillDamageEls('', s.f, DAMAGE_ELS);
    if (!heal) tg.forEach(y => { const res = applyDamageEls(x, y, r.total, els, { half: hit.half && y === t, crit: !!hit.crit, pct: x ? r.pct : 0 });
      if (y === t && !ctx.res) ctx.res = res; }); // o primeiro dano no alvo decide o Mais Um!
    return r.total > 0;
  }
  if (s.t === 'buff' && !tg.length) { logLine(`${L_c(puName(o))}: ${esc(puStepText(s))}.`); return true; }
  if (s.t === 'buff') {
    tg.forEach(y => { buffApply(y, s.k, num(s.d, 1), o); logLine(`${L_c(puName(o))}: ${L_nm(cmbName(y))} ${s.k} ${sign(num(y.buffs?.[s.k]))}.`); });
    return !!tg.length;
  }
  return puEffect(s, ctx, tg);
}
function puEffect(s, { o, x }, tg) {
  const ef = effectDef(s.n); if (!ef) { logLine(`${L_c(puName(o))}: efeito ${esc(s.n)} não existe.`); return false; }
  const attrs = x ? cmbStats(x).attrs : (o.bonus ? derived(o).attrs : o.attrs); const aff = effectAffOf(ef, o);
  const list = tg.length ? tg : [null]; let any = false;
  list.forEach(y => {
    const ys = y ? cmbStats(y) : null;
    const r = rollEffect(o, { attr: num(attrs[ef.hit]), level: num(o.level, 1), aff, resist: ys ? effectResistVal(ef, ys.attrs) : 0,
      taff: ys ? effectAffOf(ef, ys.o) : 0, less: y ? cmbEffShield(y, ef.n) : 0, chance: num(s.chance, 40), label: `${puName(o)} · ${ef.n}` });
    if (y) btFxHit(y.id, r.ok ? 'fx' : 'miss');
    if (r.ok && y) { y.effects.push(newEffect(ef.n, effectExitDiff(ef, attrs, num(o.level, 1), aff, ys ? effectResistVal(ef, ys.attrs) : 0))); }
    any = any || r.ok;
  });
  return any;
}
// x/t: entradas do combate (ou null fora dele); paga o custo, rola o acerto e roda os passos em ordem
function puRun(o, x = null, t = null, { def = 'esq', bonus = 0 } = {}) {
  const m = puMacro(o); if (!m.steps.length) return false;
  if (!puCan(o)) { toast(`MP/HP insuficiente para ${puName(o)}.`, 'bad'); return false; }
  o.mp.cur = num(o.mp.cur) - num(m.mp); o.hp.cur = num(o.hp.cur) - num(m.hp);
  logLine(`${L_ok('Poder Único')} ${L_c(puName(o))} de ${L_nm(x ? cmbName(x) : o.name)}${t ? ` em ${L_nm(cmbName(t))}` : ''}.`);
  const hit = m.steps.some(s => s.se === 'acerto') ? puHit(o, x, t, m, def, bonus) : { ok: true };
  if (!hit.ok) logLine(`${L_c(puName(o))} ${L_no('errou')}: os passos que dependem do acerto não acontecem.`);
  let prev = true; const ctx = { o, x, t, m, hit, res: null };
  m.steps.forEach(s => {
    const go = s.se === 'acerto' ? hit.ok : s.se === 'anterior' ? prev : true;
    prev = go ? !!puStep(s, ctx) : false;
  });
  if (x && t && ctx.res) omGrant(cmbState(), x, t, { category: m.cat }, num(m.mp), omWhy(x, ctx.res, !!hit.crit)); // Mais Um! (maisum.js)
  saveState(); return true;
}
ACT['pu-use'] = () => { const c = activeChar(); if (!c) return; if (document.querySelector('.modal')) closeModal(); puRun(c); refresh(); };
