// ═══ CRIAR: criação de personagem passo a passo (capítulo "Criação de Personagem") ═══
// Cada passo só avança sem pendências, salvo se marcar que o mestre autorizou.

let WIZ = null;
const WIZ_STEPS = ['BÁSICO', 'ATRIBUTOS', 'ARQUÉTIPO', 'PERÍCIAS', 'AFINIDADES', 'HABILIDADES', 'REVISÃO'];
function wizNew() {
  const c = newChar(); c.name = '';
  WIZ = {
    step: 0, c, vals: [], dice: [], rerolled: false, assign: {}, points: blankAttrs(0), bonusIdx: 0, demi: blankAttrs(0), demiRolled: false,
    hpDice: null, mpDice: null, hpRerolled: false, override: {},
    aff: { prot: '', phys: null, count: null, countRolls: [], res: [], weak: [], posPick: [], posRoll: [], negPick: [], negRoll: [], done: {} }
  };
  S.wizard = WIZ; saveState();
}
function wizEnsure() {
  if (!WIZ) { WIZ = S.wizard || null; if (!WIZ) wizNew(); }
  WIZ.override = WIZ.override || {}; WIZ.c.pesquisa = WIZ.c.pesquisa || [];
  return WIZ;
}
// atributos: valor rolado atribuído + pontos livres (+5 aleatórios do Demi-Fiend), com ou sem o bônus do arquétipo
function wizAttrsBase() {
  const z = WIZ, out = {};
  ATTR_KEYS.forEach(k => { const i = z.assign[k]; out[k] = (i !== undefined ? num(z.vals[i]) : 0) + num(z.points[k]) + num(z.demi[k]); });
  return out;
}
function wizAttrs(bonusIdx) {
  const z = WIZ, A = archetypeOf(z.c), b = A.bonus[bonusIdx ?? z.bonusIdx] || {}; const base = wizAttrsBase(); const out = {};
  ATTR_KEYS.forEach(k => { out[k] = base[k] + num(b[k]); });
  return out;
}
SCREENS.create = {
  render() {
    const z = wizEnsure(); wizSyncHp();
    const firstBad = wizFirstBlocked();
    const steps = WIZ_STEPS.map((n, i) => `<button class="step ${i === z.step ? 'on' : i < z.step ? 'done' : ''}" data-act="wiz-step" data-arg="${i}" ${firstBad !== null && i > firstBad && i > z.step ? 'disabled title="Resolva as pendências dos passos anteriores"' : ''}>${i + 1}·${n}</button>`).join('');
    const body = [wizBasic, wizAttr, wizArch, wizPer, wizAff, wizSkills, wizReview][z.step]();
    const probs = z.step < WIZ_STEPS.length - 1 ? wizProblems(z.step) : [];
    const last = z.step === WIZ_STEPS.length - 1;
    return `<div class="steps">${steps}<span class="grow"></span>
      <button class="step" data-act="go" data-arg="gerador">🎲 GERADOR RÁPIDO</button><button class="step" data-act="wiz-reset">RECOMEÇAR</button></div>
      <div data-scope="wiz">${body}</div>
      ${probs.length ? wizBlockBox(z.step, probs) : ''}
      <div class="row sb wiznav"><button class="btn big ghost" data-act="wiz-prev" ${z.step === 0 ? 'disabled' : ''}>◀ VOLTAR</button>
        ${!last ? `<button class="btn big ${probs.length && !z.override[z.step] ? 'locked' : ''}" data-act="wiz-next">AVANÇAR ▶</button>` : `<button class="btn big grn" data-act="wiz-finish">REGISTRAR NO COMP</button>`}</div>`;
  }
};
function wizBlockBox(step, probs) {
  return `<div class="win slate blockbox"><h3 class="rd">PENDÊNCIAS DESTE PASSO</h3>${probs.map(p => `<p class="small">• ${esc(p)}</p>`).join('')}
    <label class="row okmaster"><input type="checkbox" ${WIZ.override[step] ? 'checked' : ''} data-act-change="wiz-override" data-arg="${step}"> O mestre autorizou seguir assim</label></div>`;
}
// primeiro passo com pendência não autorizada (os passos depois dele ficam travados)
function wizFirstBlocked() {
  for (let i = 0; i < WIZ_STEPS.length - 1; i++) if (wizProblems(i).length && !WIZ.override[i]) return i;
  return null;
}
ACT['wiz-override'] = el => { WIZ.override[+el.dataset.arg] = el.checked; saveState(); refresh(); };
ACT['wiz-step'] = el => {
  const to = +el.dataset.arg; const fb = wizFirstBlocked();
  if (to > WIZ.step && fb !== null && to > fb) { WIZ.step = fb; toast(wizProblems(fb)[0], 'bad'); }
  else WIZ.step = to;
  saveState(); refresh();
};
ACT['wiz-prev'] = () => { WIZ.step = Math.max(0, WIZ.step - 1); saveState(); refresh(); };
ACT['wiz-next'] = () => {
  const p = wizProblems(WIZ.step);
  if (p.length && !WIZ.override[WIZ.step]) { toast(p[0], 'bad'); refresh(); document.querySelector('.blockbox')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  WIZ.step = Math.min(WIZ_STEPS.length - 1, WIZ.step + 1); saveState(); refresh(); window.scrollTo({ top: 0 });
};
ACT['wiz-reset'] = () => askConfirm('Descartar a criação em andamento e começar de novo?', 'RECOMEÇAR', () => { wizNew(); refresh(); });

// 1 · Básico
function wizBasic() {
  const c = WIZ.c, L = lineageOf(c);
  return `<div class="grid g2"><div class="win rivet"><h2>PASSO 1 · INFORMAÇÕES BÁSICAS</h2>
      <div class="grid g2" style="gap:8px">
        <label class="f"><span>NOME</span><input type="text" data-bind="c.name" value="${esc(c.name)}" placeholder="Nome do personagem"></label>
        <label class="f"><span>JOGADOR</span><input type="text" data-bind="c.player" value="${esc(c.player)}"></label>
        <label class="f"><span>LINHAGEM</span><select data-bind="c.lineage">${LINEAGES.map(l => opt(l.n, c.lineage, l.n + (l.wip ? ' (em atualização)' : ''))).join('')}</select></label>
        <label class="f"><span>ARQUÉTIPO</span><select data-bind="c.archetype">${MT_BOOK.archetypes.map(a => opt(a.name, c.archetype)).join('')}</select></label>
        <label class="f"><span>LAW — CHAOS</span><select data-bind="c.alignLC">${ALIGN_LC.map(a => opt(a, c.alignLC)).join('')}</select></label>
        <label class="f"><span>LIGHT — DARK</span><select data-bind="c.alignLD">${ALIGN_LD.map(a => opt(a, c.alignLD)).join('')}</select></label>
        ${L.traits ? `<label class="f"><span>RAÇA THENIAN</span><select data-bind="c.thenRace">${L.races.map(r => opt(r, c.thenRace)).join('')}</select></label>` : ''}</div>
      <p class="dim small">Defina a linhagem e o arquétipo antes de pensar em atributos. A história pode ser escrita antes ou depois.</p></div>
    <div class="win"><h2><span class="dim tiny">LINHAGEM</span> ${esc(L.n.toUpperCase())}</h2>${ruleText(L.note)}
      <p class="small">Slots: ${L.slots.A} ativas · ${L.slots.P} passivas · ${L.slots.Au} automática(s) · PP base ${L.pp}${L.magn ? ` · MAGn ${L.magn[0]} (+${L.magn[1]}/nível)` : ''}</p>
      <h2 class="h2b"><span class="dim tiny">ARQUÉTIPO</span> ${esc(archetypeOf(c).name.toUpperCase())}</h2>${ruleText(archetypeOf(c).desc)}
      <p class="small">Defesa base <b class="ye">${archetypeOf(c).def}</b> · Esquiva base <b class="ye">${archetypeOf(c).esq}</b></p></div></div>`;
}

// tabela "como ficam os atributos": antes → depois e o modificador
function attrPreview(before, after, title = 'COMO FICAM OS ATRIBUTOS') {
  return `<div class="win rivet"><h2>${title}</h2><div class="tscroll"><table class="t attrprev"><thead><tr><th>ATRIBUTO</th><th class="num">VALOR</th><th class="num">MOD</th><th></th></tr></thead><tbody>
    ${ATTRS.map(a => { const b = before[a.k], v = after[a.k], up = v - b;
      return `<tr class="${up ? 'chg' : ''}"><td><b>${a.k}</b> <span class="dim">${a.n}</span></td>
        <td class="num">${up ? `<span class="mut">${b} →</span> ` : ''}<b class="ye">${v}</b>${up ? ` <span class="gr">(${sign(up)})</span>` : ''}</td>
        <td class="num">${up && attrMod(b) !== attrMod(v) ? `<span class="mut">${sign(attrMod(b))} →</span> ` : ''}<b class="${sgnCls(attrMod(v))}">${sign(attrMod(v))}</b></td>
        <td style="width:40%"><div class="pips"><b style="width:${clamp(v, 0, ATTR_MAX) / ATTR_MAX * 100}%"></b>${up ? `<i style="left:${clamp(b, 0, ATTR_MAX) / ATTR_MAX * 100}%;width:${up / ATTR_MAX * 100}%"></i>` : ''}</div></td></tr>`; }).join('')}
    </tbody></table></div></div>`;
}

// 2 · Atributos
function wizAttr() {
  const z = WIZ; const base = wizAttrsBase(); const used = Object.values(z.assign);
  const spent = ATTR_KEYS.reduce((s, k) => s + num(z.points[k]), 0);
  const vals = z.vals.length ? z.vals.map((v, i) => {
    const d = z.dice[i] || []; const sorted = d.slice().sort((a, b) => a - b); const keep = sorted.slice(2, 4);
    const keepIdx = d.map((x, j) => [x, j]).sort((a, b) => a[0] - b[0]).slice(2, 4).map(p => p[1]);
    return `<span class="valpick ${used.includes(i) ? 'used' : ''} ${UI.wizPick === i ? 'pick' : ''}" data-act="wiz-pickval" data-arg="${i}" role="button" tabindex="0" title="5d6: ${d.join(', ')} → ficam ${keep.join(' + ')}">
      <b>${v}</b><span class="vd">${d.map((x, j) => `<i class="${keepIdx.includes(j) ? 'k' : ''}">${x}</i>`).join('')}</span></span>`;
  }).join('') : '<span class="mut">Role para gerar os 8 valores.</span>';
  const L = lineageOf(z.c);
  const assignedK = ATTR_KEYS.filter(k => z.assign[k] !== undefined);
  return `<div class="grid g2"><div class="win rivet"><h2>PASSO 2 · ATRIBUTOS BÁSICOS</h2>
      <p class="small dim">Cada valor: 5d6, descarta os dois menores e o maior (ficam os dois do meio). Pode re-rolar tudo uma única vez e deve manter a nova rolagem.</p>
      <div class="vals">${vals}</div>
      <div class="row" style="margin-top:6px">${!z.vals.length ? `<button class="btn big" data-act="wiz-roll">ROLAR 8 VALORES (8 × 5d6)</button>` : !z.rerolled ? `<button class="btn ghost" data-act="wiz-reroll">RE-ROLAR (ÚNICA VEZ)</button>` : '<span class="tiny mut">Re-rolagem já usada.</span>'}
        ${z.vals.length ? `<button class="btn ghost" data-act="wiz-show-dice">VER OS DADOS DE NOVO</button>` : ''}</div>
      <p class="small">${UI.wizPick !== undefined && UI.wizPick !== null ? `<b class="ye">Valor ${z.vals[UI.wizPick]} selecionado:</b> agora toque no atributo.` : 'Toque num valor e depois no atributo para atribuir.'}</p>
      <h3 style="margin-top:10px">PONTOS LIVRES: <span class="${spent > 25 ? 'rd' : spent === 25 ? 'gr' : 'ye'}">${25 - spent}</span> de 25 (máx. 5 por atributo)</h3>
      ${L.extraAttr ? `<p class="small">Demi-Fiend: +${L.extraAttr} pontos aleatórios. ${z.demiRolled ? '<span class="gr">Sorteados.</span>' : `<button class="btn ylw" data-act="wiz-demi">SORTEAR +${L.extraAttr} (${L.extraAttr}d8)</button>`}</p>` : ''}
      <p class="tiny dim">O aumento do arquétipo é escolhido no próximo passo.</p></div>
    <div class="win rivet"><h2>DISTRIBUIÇÃO</h2><div class="tscroll"><table class="t"><thead><tr><th>ATR.</th><th class="num">ROLADO</th><th>+PONTOS</th><th class="num">TOTAL</th><th class="num">MOD</th></tr></thead><tbody>
      ${ATTRS.map(a => { const i = z.assign[a.k];
        return `<tr><td><button class="btn ${UI.wizPick !== undefined && UI.wizPick !== null ? 'ylw' : 'ghost'} attrbtn" data-act="wiz-assign" data-arg="${a.k}">${a.k}</button> <span class="tiny dim">${a.n}</span></td>
          <td class="num">${i !== undefined ? `<b>${z.vals[i]}</b>` : '—'}</td><td>${stepper(`<input type="number" class="w40" min="0" max="${Math.min(5, num(z.points[a.k]) + Math.max(0, 25 - spent))}" data-bind="points.${a.k}" value="${num(z.points[a.k])}" aria-label="pontos em ${a.k}">`, 'pontos em ' + a.k)}</td>
          <td class="num"><b class="ye">${base[a.k]}</b>${z.demi[a.k] ? ` <span class="pk" title="Demi-Fiend">(+${z.demi[a.k]})</span>` : ''}</td><td class="num"><b class="${sgnCls(attrMod(base[a.k]))}">${sign(attrMod(base[a.k]))}</b></td></tr>`; }).join('')}</tbody></table></div>
      ${assignedK.length < 8 ? `<p class="tiny or">${8 - assignedK.length} atributo(s) sem valor rolado.</p>` : ''}</div></div>`;
}
const roll5d6mid = i => {
  const g = diceGroup(`Valor ${i + 1} · 5d6 (ficam os 2 do meio)`);
  const d = rollDice(5, 6); const order = d.map((v, j) => [v, j]).sort((a, b) => a[0] - b[0]);
  const v = order[2][0] + order[3][0]; g.keep = [order[2][1], order[3][1]]; g.total = v;
  return { d, v };
};
ACT['wiz-roll'] = () => { const r = Array.from({ length: 8 }, (_, i) => roll5d6mid(i)); WIZ.vals = r.map(x => x.v); WIZ.dice = r.map(x => x.d); WIZ.assign = {}; UI.wizPick = null; logLine(`Valores de atributo: ${L_n(WIZ.vals.join(', '))}.`); saveState(); refresh(); };
ACT['wiz-reroll'] = () => WIZ.rerolled || !WIZ.vals.length ? toast('A re-rolagem já foi usada.', 'bad') : askConfirm('Re-rolar os 8 valores? Só dá para fazer isso uma vez e a nova rolagem fica valendo, mesmo se for pior.', 'RE-ROLAR', () => { if (WIZ.rerolled) return; runAct(() => { WIZ.rerolled = true; ACT['wiz-roll'](); }); }, false);
ACT['wiz-show-dice'] = () => {
  showDice(WIZ.dice.map((d, i) => { const order = d.map((v, j) => [v, j]).sort((a, b) => a[0] - b[0]); return { label: `Valor ${i + 1}`, dice: d.map(v => ({ s: 6, v })), keep: [order[2][1], order[3][1]], total: WIZ.vals[i] }; }), { slow: true });
};
ACT['wiz-pickval'] = el => { const i = +el.dataset.arg; UI.wizPick = UI.wizPick === i ? null : i; refresh(); };
ACT['wiz-assign'] = el => {
  const k = el.dataset.arg, z = WIZ;
  if (UI.wizPick === undefined || UI.wizPick === null) { delete z.assign[k]; saveState(); refresh(); return; }
  Object.keys(z.assign).forEach(x => { if (z.assign[x] === UI.wizPick) delete z.assign[x]; });
  z.assign[k] = UI.wizPick; UI.wizPick = null; saveState(); refresh();
};
ACT['wiz-demi'] = () => { const z = WIZ; const g = diceGroup('Demi-Fiend · +5 aleatórios (1d8 cada)'); rollDice(5, 8).forEach(i => { z.demi[ATTR_KEYS[i - 1]] += 1; }); g.note = ATTR_KEYS.filter(k => z.demi[k]).map(k => `+${z.demi[k]} ${k}`).join(', '); z.demiRolled = true; saveState(); refresh(); };

// 3 · Arquétipo: aumento de atributos, HP/MP, crescimento e vantagens
function wizArch() {
  const z = WIZ, c = z.c, A = archetypeOf(c), fin = wizAttrs(), base = wizAttrsBase();
  const peso = A.vantagens.filter(v => c.vantagens.includes(v.name)).reduce((s, v) => s + v.peso, 0);
  const diceTxt = (x, k) => x ? `${x.dice.map(v => `<span class="dmini">${v}</span>`).join('')}${x.flat ? ' + ' + x.flat : ''} ${x.bonus ? `+ ${x.bonus} <span class="dim">(mod ${k})</span>` : ''} = <b class="ye">${x.total}</b>` : '<span class="mut">—</span>';
  const bonusOpt = (b, i) => {
    const after = wizAttrs(i);
    const chg = Object.keys(b).map(k => `<span class="bchg"><b>${k}</b> ${base[k]}→<b class="ye">${after[k]}</b> <span class="dim">(${sign(attrMod(base[k]))}→</span><b class="${sgnCls(attrMod(after[k]))}">${sign(attrMod(after[k]))}</b><span class="dim">)</span></span>`).join('');
    return `<label class="bopt ${z.bonusIdx === i ? 'on' : ''}"><input type="radio" name="wbon" ${z.bonusIdx === i ? 'checked' : ''} data-act-change="wiz-bonus" data-arg="${i}">
      <span><b class="lg">${Object.entries(b).map(([k, v]) => `+${v} ${k}`).join(', ')}</b><br>${chg}</span></label>`;
  };
  return `<div class="grid g2"><div><div class="win rivet"><h2>PASSO 3 · ${esc(A.name.toUpperCase())}</h2>
      <h3>AUMENTO DE ATRIBUTOS</h3><p class="tiny dim">Cada opção mostra como os atributos e os modificadores ficam.</p>${A.bonus.map(bonusOpt).join('')}
      <h3>HP E MP INICIAIS</h3>${A.start.map((s, i) => `<label class="bopt ${c.start === i ? 'on' : ''}"><input type="radio" name="wst" ${c.start === i ? 'checked' : ''} ${z.hpDice ? 'disabled' : ''} data-act-change="wiz-start" data-arg="${i}"> ${esc(s.hp)} + VIT de HP · ${esc(s.mp)} + MAG de MP</label>`).join('')}
      <p class="tiny dim">O modificador só entra se for positivo (apenas no nível 1). Pode re-rolar uma única vez todos os 1.</p>
      <div class="row">${z.hpDice ? '<span class="tiny mut">HP e MP já rolados (a escolha ficou travada).</span>' : '<button class="btn" data-act="wiz-hp">ROLAR HP E MP</button>'}${z.hpDice && !z.hpRerolled && [...z.hpDice.dice, ...z.mpDice.dice].includes(1) ? `<button class="btn ylw" data-act="wiz-hp-ones">RE-ROLAR OS 1</button>` : ''}</div>
      <p>HP: ${diceTxt(z.hpDice, 'VIT')}<br>MP: ${diceTxt(z.mpDice, 'MAG')}</p>
      <h3>CRESCIMENTO POR NÍVEL</h3>${A.growth.map((g, i) => `<label class="bopt ${c.growth === i ? 'on' : ''}"><input type="radio" name="wgr" ${c.growth === i ? 'checked' : ''} data-act-change="wiz-growth" data-arg="${i}"> ${esc(g.hp)} + VIT de HP · ${esc(g.mp)} + MAG de MP</label>`).join('')}
      <p class="small">Defesa <b class="ye">${A.def + attrMod(fin.VIT)}</b> · Esquiva <b class="ye">${A.esq + attrMod(fin.AGI)}</b> (com os atributos finais)</p></div>
      ${attrPreview(base, fin, 'ATRIBUTOS COM O AUMENTO ESCOLHIDO')}</div>
    <div class="win rivet"><h2>VANTAGENS <span class="${peso > 2 ? 'rd' : peso === 2 ? 'gr' : 'ye'} tiny">peso ${peso}/2</span></h2>
      <p class="tiny dim">No nível 1: uma vantagem de Peso 2 ou duas de Peso 1.
        As que pedem escolha abrem uma janela ao marcar; o efeito entra ao registrar.</p>
      <div class="vlist">${A.vantagens.map(v => vantCardOf(c, v, 'wiz-vant', wizVantChoice(c, v.name))).join('')}</div></div></div>`;
}
ACT['wiz-bonus'] = el => { WIZ.bonusIdx = +el.dataset.arg; saveState(); refresh(); };
ACT['wiz-start'] = el => { if (WIZ.hpDice) { toast('HP e MP já foram rolados com a outra opção.', 'bad'); refresh(); return; } WIZ.c.start = +el.dataset.arg; WIZ.hpDice = WIZ.mpDice = null; WIZ.hpRerolled = false; saveState(); refresh(); };
ACT['wiz-growth'] = el => { WIZ.c.growth = +el.dataset.arg; saveState(); refresh(); };
// marcar: confere o peso e, se a vantagem pede escolha, abre a janela (só grava; aplica ao registrar)
ACT['wiz-vant'] = el => {
  const c = WIZ.c, n = el.dataset.arg; const v = vantDef(n);
  if (!el.checked) { c.vantagens = c.vantagens.filter(x => x !== n); if (c.vantFx) delete c.vantFx[n]; saveState(); refresh(); return; }
  if (v && !vantFits(c, v)) { toast(`Passa do peso: ${vantPeso(c)} + ${v.peso} > ${vantPesoMax(c)}.`, 'bad'); refresh(); return; }
  const done = ch => { if (!c.vantagens.includes(n)) c.vantagens.push(n); wizVantSet(c, n, ch); };
  if (vantNeedsChoice(n) && !VANT_FX[n].afterAff) vantChoose(c, n, done); else done(null);
};
const wizVantSet = (c, n, ch) => { c.vantFx = c.vantFx || {}; c.vantFx[n] = { ch: ch || {} }; saveState(); refresh(); };
function wizVantChoice(c, n) {
  if (!c.vantagens.includes(n) || !VANT_FX[n]) return '';
  if (VANT_FX[n].afterAff && vantPending(c, n)) return '<p class="small cy">A escolha desta vantagem é feita no passo 5 (afinidades), depois das rolagens.</p>';
  const btn = label => `<button class="btn ${label === 'ESCOLHER' ? 'ylw' : 'ghost'}" data-act="wiz-vant-choose" data-arg="${esc(n)}">${label}</button>`;
  if (vantPending(c, n)) return `<p class="small or">Falta a escolha. ${btn('ESCOLHER')}</p>`;
  return `<p class="small cy">✔ ${esc(vantChoiceText(c, n))} ${vantNeedsChoice(n) ? btn('TROCAR') : ''}</p>`;
}
ACT['wiz-vant-choose'] = el => { const c = WIZ.c, n = el.dataset.arg; vantChoose(c, n, ch => wizVantSet(c, n, ch)); };
// passo 5: vantagens cuja escolha depende das afinidades já roladas (Aproveitando Fraquezas)
function wizVantAffHTML(c) {
  const ready = WIZ.aff.negRoll.length > 0;
  return c.vantagens.filter(n => VANT_FX[n]?.afterAff).map(n => `<div class="win rivet"><h2>VANTAGEM · ${esc(n.toUpperCase())}</h2>
    <p class="small">${esc(VANT_FX[n].sum)}</p>${!vantPending(c, n) ? wizVantChoice(c, n)
    : `<button class="btn ylw" data-act="wiz-vant-choose" data-arg="${esc(n)}" ${ready ? '' : 'disabled'}>ESCOLHER</button>
      ${ready ? '' : ' <span class="tiny or">faça as rolagens acima primeiro</span>'}`}</div>`).join('');
}
// rola só os dados e a parte fixa da fórmula; o modificador positivo entra à parte
function rollStartPart(formula, attrVal, label) {
  const g = diceGroup(label); const t = parseFormula(formula); const dice = []; let flat = 0;
  t.forEach(x => { if (x.type === 'dice') dice.push(...rollDice(x.n, x.s)); else if (x.type === 'n') flat += x.v * x.sg; });
  const bonus = Math.max(0, attrMod(attrVal));
  const total = dice.reduce((a, b) => a + b, 0) + flat + bonus; g.total = total; g.note = `${flat ? '+' + flat + ' ' : ''}${bonus ? '+' + fmt(bonus) + ' de modificador' : 'modificador não soma (não é positivo)'}`;
  return { formula, dice, flat, bonus, total };
}
// o modificador entra pelos atributos finais: trocar o aumento depois de rolar atualiza o HP/MP
function wizSyncHp() {
  const z = WIZ; if (!z || !z.hpDice) return; const fin = wizAttrs();
  [[z.hpDice, fin.VIT], [z.mpDice, fin.MAG]].forEach(([x, v]) => { if (!x) return; x.bonus = Math.max(0, attrMod(v)); x.total = x.dice.reduce((a, b) => a + b, 0) + x.flat + x.bonus; });
}
ACT['wiz-hp'] = () => {
  if (WIZ.hpDice) { toast('HP e MP já foram rolados. Só dá para re-rolar os 1, uma vez.', 'bad'); return; }
  const z = WIZ, A = archetypeOf(z.c), st = A.start[z.c.start] || A.start[0], fin = wizAttrs();
  z.hpDice = rollStartPart(st.hp, fin.VIT, `HP inicial · ${st.hp} + VIT`); z.mpDice = rollStartPart(st.mp, fin.MAG, `MP inicial · ${st.mp} + MAG`); z.hpRerolled = false;
  logLine(`HP inicial ${L_n(z.hpDice.total)} (${z.hpDice.dice.join(',')}), MP inicial ${L_n(z.mpDice.total)} (${z.mpDice.dice.join(',')}).`); saveState(); refresh();
};
ACT['wiz-hp-ones'] = () => {
  const z = WIZ; if (!z.hpDice || z.hpRerolled) { toast('A re-rolagem dos 1 já foi usada.', 'bad'); return; }
  const re = (x, label) => {
    const sides = Math.max(...parseFormula(x.formula).filter(t => t.type === 'dice').map(t => t.s)); const g = diceGroup(label);
    x.dice = x.dice.map(v => (v === 1 ? die(sides) : v)); x.total = x.dice.reduce((a, b) => a + b, 0) + x.flat + x.bonus; g.total = x.total;
  };
  if (z.hpDice.dice.includes(1)) re(z.hpDice, 'HP · re-rolando os 1'); if (z.mpDice.dice.includes(1)) re(z.mpDice, 'MP · re-rolando os 1');
  z.hpRerolled = true; saveState(); refresh();
};

// 4 · Perícias e proficiências (as áreas de Pesquisa contam como perícias)
function wizPerLevels(c) { return [...PERICIAS.map(p => perLvl(c, p.n)), ...c.pesquisa.map(p => num(p.lv))].filter(Boolean).sort(); }
function wizPer() {
  const c = WIZ.c; const levels = wizPerLevels(c);
  const want = PERICIA_START.join(','); const ok = levels.join(',') === want;
  const wep = c.proficiencias.some(n => PROFICIENCIAS.find(p => p.n === n)?.w);
  return `<div class="grid g2"><div class="win rivet"><h2>PASSO 4 · PERÍCIAS</h2>
      <p class="small">Escolha 6: duas no nível 1, duas no 2 e duas no 3. <span class="${ok ? 'gr' : 'or'}">Atual: ${levels.join(', ') || 'nenhuma'}</span></p>
      <div class="grid g2 pergrid">${PERICIAS.map(p => `<label class="row sb"><span>${esc(p.n)} <span class="tiny dim">${p.a}</span>${p.trained ? ' <span class="tag mut" title="Só treinada">T</span>' : ''}</span>
        <select data-bind="c.pericias.${p.n}" data-num aria-label="${esc(p.n)}">${[0, 1, 2, 3].map(i => opt(i, perLvl(c, p.n), i ? 'Nv ' + i : '—')).join('')}</select></label>`).join('')}</div>
      ${pesquisaHTML(c, 'c.', null, 3)}</div>
    <div class="win rivet"><h2>PROFICIÊNCIAS <span class="${c.proficiencias.length === 5 && wep ? 'gr' : 'or'} tiny">${c.proficiencias.length}/5${wep ? '' : ' · falta uma de arma'}</span></h2>
      ${PROFICIENCIAS.map(p => `<label class="row" style="gap:6px"><input type="checkbox" ${c.proficiencias.includes(p.n) ? 'checked' : ''} data-act-change="wiz-prof" data-arg="${esc(p.n)}"> ${esc(p.n)}${p.w ? ' <span class="tiny or">arma</span>' : ''}</label>`).join('')}
      <label class="f" style="margin-top:6px"><span>IDIOMAS / VEÍCULOS</span><input type="text" data-bind="c.profNotes" value="${esc(c.profNotes)}"></label></div></div>`;
}
ACT['wiz-prof'] = el => { const c = WIZ.c, n = el.dataset.arg; c.proficiencias = el.checked ? [...new Set([...c.proficiencias, n])] : c.proficiencias.filter(x => x !== n); saveState(); refresh(); };

// 5 · Afinidades (relação elemental + afinidades positivas e negativas)
function wizAff() {
  const z = WIZ, a = z.aff, c = z.c;
  const pool = a.phys ? AFF_RESISTIBLE : AFF_RESISTIBLE.slice(3);
  const pick = (id, list, sel, max, filt = () => true) => list.filter(filt).map(n => `<label class="row affpick ${sel.includes(n) ? 'on' : ''}"><input type="checkbox" ${sel.includes(n) ? 'checked' : ''} data-act-change="wiz-aff-pick" data-arg="${id}|${esc(n)}" ${!sel.includes(n) && sel.length >= max ? 'disabled' : ''}>${affIcon(n, 'sm')} ${esc(affName(n))}</label>`).join('');
  const rolls = l => l.map(r => `<span class="rollchip"><span class="dmini">${r.roll}</span> ${affIcon(r.el, 'sm')} ${esc(affName(r.el))}${r.re ? ' <span class="mut">(re-rolado)</span>' : ''}</span>`).join(' ');
  return `<div class="grid g2"><div class="win rivet"><h2>PASSO 5 · RELAÇÃO ELEMENTAL</h2>
      <label class="f"><span>ELEMENTO PROTEGIDO (nunca vira fraqueza)</span><select data-bind="aff.prot"><option value="">— escolha —</option>${AFF_RESISTIBLE.map(n => opt(n, a.prot, affName(n))).join('')}</select></label>
      <p class="small">1 · Físicos entram? ${a.phys === null ? `<button class="btn" data-act="wiz-aff-phys">ROLAR d50</button>` : `<span class="dmini">${a.physRoll}</span> → <b class="${a.phys ? 'or' : 'gr'}">${a.phys ? 'sim (1d14)' : 'não (1d11)'}</b>`}</p>
      <p class="small">2 · Quantas relações? ${a.count === null ? `<button class="btn" data-act="wiz-aff-count" ${a.phys === null ? 'disabled' : ''}>ROLAR</button>` : `${a.countRolls.map(r => `<span class="dmini">${r}</span>`).join(' → ')} → <b class="ye">${a.count}</b>`}</p>
      <p class="small">3 · Resistências: ${a.res.length ? rolls(a.res) : `<button class="btn" data-act="wiz-aff-res" ${a.count === null || !a.prot ? 'disabled' : ''}>ROLAR ${a.count || ''}× 1d${pool.length}</button>${!a.prot ? ' <span class="tiny or">escolha o elemento protegido</span>' : ''}`}</p>
      <p class="small">4 · Fraquezas: ${a.weak.length ? rolls(a.weak) : `<button class="btn" data-act="wiz-aff-weak" ${!a.res.length ? 'disabled' : ''}>ROLAR ${a.count || ''}× 1d${pool.length}</button>`}</p>
      <p class="tiny dim">Elemento repetido evolui a resistência: Res → Nul → Ref → Abs (+1 de afinidade a cada passo). Fraqueza repetida soma −1 de novo. Se a fraqueza cair no elemento protegido ou numa resistência, rola de novo.</p>
      <button class="btn ghost" data-act="wiz-aff-clear">LIMPAR AFINIDADES</button></div>
    <div class="win rivet"><h2>AFINIDADES POSITIVAS E NEGATIVAS</h2>
      <h3>+2 EM 3 À ESCOLHA <span class="tiny dim">(no máx. 1 resistência; ficam travados)</span></h3><div class="grid g3 affpicks">${pick('pos', AFFS, a.posPick, 3)}</div>
      <p class="small">+1 em 4 aleatórios (4d18): ${a.posRoll.length ? rolls(a.posRoll) : `<button class="btn" data-act="wiz-aff-pos" ${a.posPick.length < 3 ? 'disabled' : ''}>ROLAR 4d18</button>`}</p>
      <h3 style="margin-top:8px">−2 EM 2 À ESCOLHA <span class="tiny dim">(máx. 1 fraqueza)</span></h3><div class="grid g3 affpicks">${pick('neg', AFFS, a.negPick, 2, n => !a.posPick.includes(n))}</div>
      <p class="small">−1 em 4 aleatórios (4d18, ignora os travados): ${a.negRoll.length ? rolls(a.negRoll) : `<button class="btn" data-act="wiz-aff-neg" ${a.negPick.length < 2 ? 'disabled' : ''}>ROLAR 4d18</button>`}</p></div></div>
    <div class="win"><h2>RESULTADO <span class="tiny dim">(pode ajustar à mão)</span></h2>${affGridHTML(c, '', { prefix: 'c.aff.' })}</div>
    ${wizVantAffHTML(c)}`;
}
function wizApplyAff() { affFromRolls(WIZ.aff, WIZ.c); }
// recalcula as afinidades a partir de tudo o que foi rolado/escolhido (criação e gerador)
function affFromRolls(a, c) {
  c.aff = blankAff();
  a.res.forEach(r => { const x = c.aff[r.el]; x.rel = REL_UP[x.rel === 'Fraq' ? '' : x.rel]; x.v += 1; });
  a.weak.forEach(r => { const x = c.aff[r.el]; if (x.rel !== 'Fraq') { x.rel = 'Fraq'; } x.v -= 1; });
  a.posPick.forEach(n => { c.aff[n].v += 2; }); a.posRoll.forEach(r => { c.aff[r.el].v += 1; });
  a.negPick.forEach(n => { c.aff[n].v -= 2; }); a.negRoll.forEach(r => { c.aff[r.el].v -= 1; });
  AFFS.forEach(n => { c.aff[n].v = clamp(c.aff[n].v, -10, 10); });
  c.protectedEl = a.prot;
}
ACT['wiz-aff-phys'] = () => { const a = WIZ.aff; const g = diceGroup('Físicos entram na rolagem? (≤ 10 = sim)'); a.physRoll = d50(); a.phys = a.physRoll <= 10; g.note = a.phys ? 'SIM: rola 1d14' : 'NÃO: rola 1d11'; saveState(); refresh(); };
ACT['wiz-aff-count'] = () => {
  const a = WIZ.aff; const g = diceGroup('Quantas relações? (< 25 = 2; depois < 6 = 3)'); const r1 = d50(); a.countRolls = [r1]; a.count = 1;
  if (r1 < 25) { a.count = 2; const r2 = d50(); a.countRolls.push(r2); if (r2 < 6) a.count = 3; }
  g.total = a.count; g.note = `${a.count} resistência(s) e ${a.count} fraqueza(s)`;
  saveState(); refresh();
};
ACT['wiz-aff-res'] = () => {
  const a = WIZ.aff; const pool = a.phys ? AFF_RESISTIBLE : AFF_RESISTIBLE.slice(3);
  a.res = Array.from({ length: a.count }, (_, i) => { const g = diceGroup(`Resistência ${i + 1} · 1d${pool.length}`); const r = die(pool.length); g.note = affName(pool[r - 1]); return { roll: r, el: pool[r - 1] }; });
  wizApplyAff(); saveState(); refresh();
};
ACT['wiz-aff-weak'] = () => {
  const a = WIZ.aff; const pool = a.phys ? AFF_RESISTIBLE : AFF_RESISTIBLE.slice(3); const bad = new Set([a.prot, ...a.res.map(r => r.el)]);
  a.weak = Array.from({ length: a.count }, (_, i) => {
    const g = diceGroup(`Fraqueza ${i + 1} · 1d${pool.length}`); let r, el, re = false, n = 0;
    do { r = die(pool.length); el = pool[r - 1]; if (bad.has(el)) re = true; } while (bad.has(el) && ++n < 50);
    g.note = affName(el) + (re ? ' (re-rolou: caiu no protegido ou numa resistência)' : ''); return { roll: r, el, re };
  });
  wizApplyAff(); saveState(); refresh();
};
ACT['wiz-aff-pick'] = el => {
  const [id, n] = el.dataset.arg.split('|'); const a = WIZ.aff; const list = id === 'pos' ? a.posPick : a.negPick;
  if (el.checked) {
    if (id === 'pos' && a.res.some(r => r.el === n) && a.posPick.filter(x => a.res.some(r => r.el === x)).length >= 1) { toast('No máximo 1 das 3 pode ser uma resistência.', 'bad'); el.checked = false; return; }
    const isWeak = x => a.weak.some(r => r.el === x);
    if (id === 'neg' && isWeak(n) && a.negPick.some(isWeak)) { toast('No máximo 1 das 2 pode ser uma fraqueza.', 'bad'); el.checked = false; return; }
    list.push(n);
  } else list.splice(list.indexOf(n), 1);
  wizApplyAff(); saveState(); refresh();
};
ACT['wiz-aff-pos'] = () => { const a = WIZ.aff; const g = diceGroup('+1 em 4 afinidades aleatórias (4d18)'); a.posRoll = rollDice(4, 18).map(r => ({ roll: r, el: AFFS[r - 1] })); g.note = a.posRoll.map(r => affName(r.el)).join(', '); wizApplyAff(); saveState(); refresh(); };
ACT['wiz-aff-neg'] = () => {
  const a = WIZ.aff; const g = diceGroup('−1 em 4 afinidades aleatórias (4d18, ignora os travados)');
  a.negRoll = Array.from({ length: 4 }, () => { let r, n = 0; do { r = die(18); } while (a.posPick.includes(AFFS[r - 1]) && ++n < 50); return { roll: r, el: AFFS[r - 1] }; });
  g.note = a.negRoll.map(r => affName(r.el)).join(', '); wizApplyAff(); saveState(); refresh();
};
ACT['wiz-aff-clear'] = () => { const p = WIZ.aff.prot; WIZ.aff = { prot: p, phys: null, count: null, countRolls: [], res: [], weak: [], posPick: [], posRoll: [], negPick: [], negRoll: [], done: {} }; wizApplyAff(); saveState(); refresh(); };

// 6 · Habilidades e Poder Único
function wizSkills() {
  const c = WIZ.c, L = lineageOf(c);
  const t1 = wizSkillPool(); const max = startSkillsOf(L), full = c.skills.length >= max;
  if (L.startMantra) return `<div class="grid g2"><div class="win rivet"><h2>PASSO 6 · MANTRA INICIAL</h2>${wizMantraHTML(c)}</div>
    ${wizPoderHTML(c, L)}</div>`;
  return `<div class="grid g2"><div class="win rivet"><h2>PASSO 6 · HABILIDADES <span class="tiny ${c.skills.length > max ? 'rd' : c.skills.length === max ? 'gr' : 'ye'}">${c.skills.length}/${max}</span></h2>
      <p class="small dim">Habilidades de sistema (Agi, Pancada...): a linhagem ${esc(L.n)} começa com ${max === 1 ? 'uma' : max}, combinada com o mestre.${L.startSkillNote ? ` <span class="or">${esc(L.n)}: ${esc(L.startSkillNote)}.</span>` : ''}</p>
      <div class="row"><input type="search" id="wsk" class="grow1" list="wsk-list" placeholder="Digite para buscar: nome, elemento ou categoria" autocomplete="off" ${full ? 'disabled' : ''}>
        <datalist id="wsk-list">${t1.map(s => `<option value="${esc(wizSkillLabel(s))}"></option>`).join('')}</datalist>
        <button class="btn" data-act="wiz-skill-add" ${full ? 'disabled title="Limite da linhagem atingido"' : ''}>ADICIONAR</button></div>
      ${c.skills.map((s, i) => `<div class="row sb wsk"><span>${affIcon(s.element, 'sm')} <b>${esc(s.name)}</b> <span class="tiny dim">${esc(s.element)}</span> ${tierTag(s)}</span><button class="btn ghost ico" data-act="wiz-skill-del" data-arg="${i}" aria-label="Remover">×</button></div>`).join('') || '<p class="mut">Nenhuma ainda.</p>'}
      <p class="tiny dim">Habilidades de linhagem e as do mestre podem ser adicionadas depois na ficha (aba SKILLS).</p></div>${wizPoderHTML(c, L)}</div>`;
}
function wizPoderHTML(c, L) {
  return `<div class="win rivet"><h2>PODER ÚNICO (HABILIDADE ORIGINAL)</h2>
      <label class="f"><span>NOME</span><input type="text" data-bind="c.poder.name" value="${esc(c.poder.name)}"></label>
      <label class="f"><span>CATEGORIA</span><select data-bind="c.poder.cat">${['Ultimates', 'Conjunto de Vantagens', 'Evolutivos', 'Complexos'].map(x => opt(x, c.poder.cat)).join('')}</select></label>
      <label class="f"><span>DESCRIÇÃO</span><textarea data-bind="c.poder.text" data-norender rows="5">${esc(c.poder.text)}</textarea></label>
      <p class="tiny dim">Ligado à trajetória, linhagem e corpo do personagem. Deve ser um complemento, não o foco${L.n === 'Devil Summoner' ? ' (o Devil Summoner deve ter um Poder Único mais desenvolvido)' : ''}.</p>
      <label class="f"><span>HISTÓRIA</span><textarea data-bind="c.story" data-norender rows="4">${esc(c.story)}</textarea></label></div>`;
}
// habilidades que podem ser escolhidas na criação (tier 1, sem automáticas e passivas)
const wizSkillPool = () => dbSkills().filter(s => (s.tier || 1) <= 1 && s.category !== 'Automática' && s.category !== 'Passiva');
const wizSkillLabel = s => `${s.name} · ${s.element} · ${s.category}${s.mp ? ' · MP ' + s.mp : ''}`;
ACT['wiz-skill-add'] = () => {
  const c = WIZ.c, max = startSkillsOf(lineageOf(c));
  if (c.skills.length >= max) { toast(`${lineageOf(c).n}: no máximo ${max} habilidade(s) de sistema na criação.`, 'bad'); return; }
  const q = String(document.getElementById('wsk').value || '').trim(); const pool = wizSkillPool();
  const s = pool.find(x => wizSkillLabel(x) === q) || pool.find(x => fold(x.name) === fold(q.split(' · ')[0]));
  if (!s) { toast('Escolha uma habilidade da lista (digite e toque numa sugestão).', 'bad'); return; }
  if (c.skills.some(x => x.name === s.name)) { toast('Essa habilidade já foi escolhida.', 'bad'); return; }
  c.skills.push({ ...deep(s), slot: slotOfSkill(s) }); saveState(); refresh();
};
ACT['wiz-skill-del'] = el => { WIZ.c.skills.splice(+el.dataset.arg, 1); saveState(); refresh(); };

// 7 · Revisão
function wizProblems(step) {
  const z = WIZ, c = z.c, p = [];
  if ((step === undefined || step === 0) && !String(c.name || '').trim()) p.push('Falta o nome do personagem.');
  if (step === undefined || step === 1) {
    if (!z.vals.length) p.push('Role os 8 valores de atributo.');
    else if (Object.keys(z.assign).length < 8) p.push('Atribua os 8 valores rolados aos atributos.');
    const spent = ATTR_KEYS.reduce((s, k) => s + num(z.points[k]), 0); if (spent !== 25) p.push(`Distribua os 25 pontos livres (usados: ${spent}).`);
    if (ATTR_KEYS.some(k => num(z.points[k]) > 5)) p.push('No máximo 5 pontos livres por atributo.');
    if (lineageOf(c).extraAttr && !z.demiRolled) p.push('Demi-Fiend: sorteie os 5 pontos extras.');
  }
  if (step === undefined || step === 2) {
    if (!z.hpDice) p.push('Role o HP e o MP iniciais.');
    const A = archetypeOf(c); const peso = A.vantagens.filter(v => c.vantagens.includes(v.name)).reduce((s, v) => s + v.peso, 0);
    if (peso !== 2) p.push(`Vantagens: o peso total deve ser 2 (está ${peso}).`);
    c.vantagens.filter(n => vantPending(c, n) && !VANT_FX[n].afterAff).forEach(n => p.push(`${n}: falta fazer a escolha da vantagem.`));
  }
  if (step === undefined || step === 3) {
    if (wizPerLevels(c).join(',') !== PERICIA_START.join(',')) p.push('Perícias: escolha duas no nível 1, duas no 2 e duas no 3 (áreas de Pesquisa contam).');
    if (c.proficiencias.length !== 5 || !c.proficiencias.some(n => PROFICIENCIAS.find(x => x.n === n)?.w)) p.push('Proficiências: 5, ao menos uma de arma.');
    if (c.pesquisa.some(x => x.area === 'Outro' && !String(x.name || '').trim())) p.push('Pesquisa "Outro": escreva qual é a área.');
  }
  if (step === undefined || step === 4) {
    if (!z.aff.prot) p.push('Escolha o elemento protegido.');
    if (!z.aff.res.length || !z.aff.weak.length) p.push('Faça as rolagens de resistência e fraqueza.');
    if (z.aff.posPick.length < 3 || !z.aff.posRoll.length) p.push('Afinidades positivas: escolha 3 (+2) e role os 4d18 (+1).');
    if (z.aff.negPick.length < 2 || !z.aff.negRoll.length) p.push('Afinidades negativas: escolha 2 (−2) e role os 4d18 (−1).');
    if (z.aff.negPick.filter(n => z.aff.weak.some(r => r.el === n)).length > 1) p.push('Das 2 afinidades com −2, no máximo 1 pode ser uma fraqueza.');
    c.vantagens.filter(n => vantPending(c, n) && VANT_FX[n].afterAff).forEach(n => p.push(`${n}: faça a escolha da vantagem (no fim deste passo).`));
  }
  if (step === undefined || step === 5) {
    const max = startSkillsOf(lineageOf(c));
    if (lineageOf(c).startMantra && !c.mantras.length) p.push('Escolha o mantra inicial (tier 1).');
    if (!c.skills.length && max) p.push('Escolha a habilidade inicial (combine com o mestre).');
    const sys = c.skills.filter(s => !/^Mantra /.test(s.from || '')).length;
    if (sys > max) p.push(`${lineageOf(c).n}: no máximo ${max} habilidade(s) de sistema na criação (estão ${sys}).`);
  }
  return p;
}
function wizReview() {
  const z = WIZ, c = z.c, fin = wizAttrs(), A = archetypeOf(c), L = lineageOf(c);
  const pend = WIZ_STEPS.slice(0, -1).map((n, i) => ({ n, i, p: wizProblems(i) })).filter(x => x.p.length);
  return `<div class="grid g2"><div class="win rivet"><h2>REVISÃO · ${esc(c.name || 'SEM NOME')}</h2>
      <p>${esc(c.lineage)} · ${esc(A.name)} · ${esc(c.alignLC)}/${esc(c.alignLD)}</p>
      <table class="t"><tbody>${ATTRS.map(a => `<tr><td>${a.n}</td><td class="num ye">${fin[a.k]}</td><td class="num ${sgnCls(attrMod(fin[a.k]))}">${sign(attrMod(fin[a.k]))}</td></tr>`).join('')}</tbody></table>
      <p>HP <b class="ye">${z.hpDice?.total ?? '?'}</b> · MP <b class="ye">${z.mpDice?.total ?? '?'}</b> · DEF ${A.def + attrMod(fin.VIT)} · ESQ ${A.esq + attrMod(fin.AGI)} · PP ${L.pp + attrMod(fin.MAG)}${L.magn ? ` · MAGn ${L.magn[0]}` : ''}</p></div>
    <div class="win rivet"><h2>PENDÊNCIAS</h2>${pend.length ? pend.map(x => `<p class="small"><b class="${z.override[x.i] ? 'ye' : 'rd'}">${x.i + 1}·${x.n}</b>${z.override[x.i] ? ' <span class="tag ye">AUTORIZADO PELO MESTRE</span>' : ''}<br>${x.p.map(esc).join('<br>')}</p>`).join('') : '<p class="gr">Tudo certo para registrar.</p>'}
      ${pend.some(x => !z.override[x.i]) ? '<p class="small or">Volte aos passos em vermelho ou marque lá que o mestre autorizou.</p>' : ''}</div></div>`;
}
ACT['wiz-finish'] = () => {
  const z = WIZ, c = z.c;
  const bad = WIZ_STEPS.slice(0, -1).map((_, i) => i).find(i => wizProblems(i).length && !z.override[i]);
  if (bad !== undefined) { z.step = bad; saveState(); refresh(); toast(`Passo ${bad + 1}: ${wizProblems(bad)[0]}`, 'bad'); return; }
  if (!String(c.name || '').trim()) c.name = 'Sem nome';
  c.attrs = wizAttrs(); c.bonusChoice = z.bonusIdx;
  wizSyncHp();
  c.hp = { cur: z.hpDice?.total || 1, max: z.hpDice?.total || 1 }; c.mp = { cur: z.mpDice?.total || 0, max: z.mpDice?.total || 0 };
  const mx = magnMaxOf(c); if (mx !== null) c.magn = { cur: mx, max: mx };
  if (lineageOf(c).res.some(r => r.k === 'SP')) c.res.SP = spMaxOf(c);
  if (lineageOf(c).res.some(r => r.k === 'EL')) c.res.EL = elMaxOf(c);
  // o que foi tirado na criação, para o validador conferir depois
  c.creation = { t: Date.now(), level: 1, attrs: { ...c.attrs }, vals: [...z.vals], dice: deep(z.dice), assign: { ...z.assign }, points: { ...z.points }, demi: { ...z.demi },
    bonusIdx: z.bonusIdx, rerolled: !!z.rerolled, hp: c.hp.max, mp: c.mp.max, hpDice: deep(z.hpDice), mpDice: deep(z.mpDice), lineage: c.lineage, archetype: c.archetype, override: { ...z.override } };
  normalizeChar(c);
  // efeitos das vantagens (escolhidas no passo 3) entram agora, com as afinidades e perícias já prontas
  const vfx = c.vantagens.map(n => { const t = vantApply(c, n); return t ? `${n}: ${t}` : ''; }).filter(Boolean);
  S.chars.push(c); S.activeId = c.id; S.wizard = null; WIZ = null; saveState(true);
  logLine(`${L_ok('Identificação concluída')}: ${L_nm(c.name)} registrado como ${L_c(c.lineage)}.${vfx.length ? ' Vantagens: ' + esc(vfx.join('; ')) + '.' : ''}`);
  toast('Personagem registrado no COMP!', 'ok'); UI.sub.status = 'resumo'; go('status');
};
