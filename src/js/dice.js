// ═══ Rolagens: testes de d50, acerto, efeitos (d100), dano e a tela DADOS ═══

function subjectName(o) { return o?.cmbNm || o?.name || 'Alguém'; } // cmbNm: nome numerado na luta (Kobold 2)
function critFromOf(o) { return o && o.bonus ? derived(o).critFrom : 50; }
// teste de d50: mod já somado; extra = rolagens extras (fica com a maior)
function rollTest(o, { label = 'Teste', mod = 0, extra = 0, diff = null, quiet = false } = {}) {
  const g = diceGroup(`${label}${o?.name ? ' · ' + subjectName(o) : ''}`);
  const ak = ATTR_RE.exec(label); if (ak) attrUse(o, ak[1] || ak[2]); // conta o uso do atributo (subida de nível inteligente)
  const { best, all } = rollBest(50, extra); const tot = roundMT(best + mod);
  const crit = best >= critFromOf(o), fumble = best === 1;
  let ok = diff === null ? null : (crit ? true : fumble ? false : tot >= diff);
  const res = { roll: best, all, mod, total: tot, crit, fumble, ok, diff };
  g.total = tot; if (all.length > 1) g.keep = [all.indexOf(best)];
  g.note = `${mod ? 'mod ' + sign(mod) : ''}${diff !== null ? ` · precisa ${diff}` : ''}${crit ? ' · CRÍTICO! Mais Um!' : fumble ? ' · FALHA AUTOMÁTICA' : ok === true ? ' · SUCESSO' : ok === false ? ' · FALHA' : ''}`.replace(/^ · /, '');
  UI.lastRoll = `/r ${extra ? `${extra + 1}d50kh1` : '1d50'}${mod ? (mod > 0 ? '+' : '') + mod : ''}`;
  if (!quiet) {
    const head = crit ? `<span class="crit">CRÍTICO</span>` : fumble ? L_no('FALHA AUTOMÁTICA') : ok === true ? L_ok('Sucesso') : ok === false ? L_no('Falha') : '';
    logLine(`${L_c(label)}${head ? ' ' + head : ''} · ${L_nm(subjectName(o))} rolou ${L_n(best)}${all.length > 1 ? ` [${all.join(',')}]` : ''}${mod ? ' ' + sign(mod) : ''} = <b>${fmt(tot)}</b>${diff !== null ? ` vs ${L_c(diff)}` : ''}.${crit ? ' <span class="crit">Mais Um!</span>' : ''}`);
  }
  return res;
}
// dano a partir de uma fórmula do livro. Os bônus em % SOMAM: crítico +50%, cada Taru/Maka +25% (mult = 1 + buffs).
// defer: só rola a fórmula; os bônus (r.pct) são aplicados no alvo junto com a fraqueza (applyDamage, rules/combat.js)
function rollDamage(o, formula, label = 'Dano', { crit = false, mult = 1, quiet = false, heal = false, free = false, defer = false } = {}) {
  const g = diceGroup(`${label} · ${formula}`);
  const buffs = mult - 1; const pct = buffs + (crit ? DMG_CRIT : 0);
  const r = evalFormula(formula, o, { mult: defer ? 1 : 1 + pct }); r.pct = pct;
  if (!free) formulaAttrs(formula).forEach(([k]) => attrUse(o, k, 0.5));
  if (!heal && !free && r.total < 1) { r.total = 1; r.text += ' (mínimo 1)'; } // dano causado nunca é menor que 1
  const why = [crit && 'crítico +50%', buffs && `buffs ${sign(Math.round(buffs * 100))}%`].filter(Boolean).join(', ');
  const pctTxt = pct ? ` ${defer ? 'bônus somados no alvo' : '×' + fmt(1 + pct)}: ${why}` : '';
  g.total = r.total; g.note = `${heal ? 'cura' : 'dano'}${pctTxt ? ' ·' + pctTxt : ''}`;
  if (!quiet) logLine(`${esc(label)} ${heal ? L_ok('cura') : L_no('dano')} ${L_n(r.total)} <span class="mut">(${esc(r.text)}${esc(pctTxt)})</span>${r.unknown.length ? ' <span class="or">termos ignorados: ' + esc(r.unknown.join(', ')) + '</span>' : ''}`);
  UI.lastRoll = `/r ${formula}`;
  if (!heal && o) (UI.lastDmg ||= {})[(o.id || '') + '|' + label] = r.total; // a queimadura puxa daqui
  return r;
}
// atributo de acerto de uma habilidade
function hitAttrOf(s) {
  if (/acerto com (FOR|força)|utiliza a força para acertar|acerto é com força/i.test(s.desc || '')) return 'FOR';
  if (/acerto é com TEC|utiliza a inteligência para acerto/i.test(s.desc || '')) return /TEC/.test(s.desc) ? 'TEC' : 'INT';
  if (s.category === 'Mágica') return 'INT';
  if (s.category === 'Física') return 'TEC';
  return null;
}
// custo do livro (costValue), multiplicador da afinidade (affCostMult) e arredondamento (costApply): rules/costs.js
// afinidade que vale para a skill: o elemento dela; skills de efeito usam o grupo (Nervos, Mente, Maldição)
function skillAffKey(s) { const e = canonAff(s.element); if (e) return e; return s.category === 'Efeito' ? effectGroupOf(s) : null; }
function skillCost(o, s) {
  const k = skillAffKey(s); const v = k ? num(o?.aff?.[k]?.v) : 0; const m = affCostMult(v);
  const mp0 = costValue(s.mp, num(o?.mp?.max)), hp0 = costValue(s.hp, num(o?.hp?.max));
  return { mp: costApply(mp0, m), hp: costApply(hp0, m), mp0, hp0, mult: m, aff: k, v };
}
// texto curto do custo já calculado ("MP 5", "HP 12%→…"), com o original no título
function skillCostLabel(o, s) {
  const c = skillCost(o, s); const parts = [c.mp ? `MP ${c.mp}` : '', c.hp ? `HP ${c.hp}` : ''].filter(Boolean).join(' · ');
  const why = c.mult !== 1 ? `Custo base ${[c.mp0 ? c.mp0 + ' MP' : '', c.hp0 ? c.hp0 + ' HP' : ''].filter(Boolean).join(' / ')} × ${fmt(Math.round(c.mult * 100))}% (afinidade ${affName(c.aff)} ${sign(c.v)})` : 'Custo base';
  return { text: parts || '—', why, changed: c.mult !== 1 };
}
// ataque com arma: acerto 1d50 + TEC (arma física) ou FOR (arma de punho/corpo), dano da fórmula da arma
function weaponHitAttr(e) { if (e.hit && ATTR_KEYS.includes(e.hit)) return e.hit; return /Punho/i.test(e.t || '') ? 'FOR' : 'TEC'; }
function useWeapon(c, e, { target = null } = {}) {
  const d = derived(c); const at = weaponHitAttr(e);
  logLine(`${L_ok('Ataque')} de ${L_nm(c.name)} com ${L_c(e.n)}.`);
  const hit = rollTest(c, { label: `Acerto · ${e.n} (${at})`, mod: d.mod[at] + d.hit, diff: target ? num(target.coef) : null });
  let dmg = null;
  if (e.dmg && hit.ok !== false && !hit.fumble) dmg = rollDamage(c, e.dmg, e.n, { crit: hit.crit, mult: 1 + 0.25 * num(c.buffs?.taru) });
  if (e.d) logLine(`<span class="mut">${esc(e.n)}: ${esc(e.d)}</span>`);
  return { hit, dmg };
}
// USAR: paga o custo (já com a afinidade), rola o acerto (se houver) e o dano/cura
function useSkill(o, s, { target = null } = {}) {
  const isChar = !!o.bonus; const d = isChar ? derived(o) : null;
  const { mp: mpCost, hp: hpCost } = skillCost(o, s);
  if (mpCost && num(o.mp.cur) < mpCost) { toast(`MP insuficiente para ${s.name} (${mpCost}).`, 'bad'); return null; }
  o.mp.cur = num(o.mp.cur) - mpCost; o.hp.cur = num(o.hp.cur) - hpCost;
  logLine(`${L_ok('Executando')} ${L_c(s.name)} de ${L_nm(subjectName(o))}${mpCost || hpCost ? ` <span class="mut">(−${[mpCost ? mpCost + ' MP' : '', hpCost ? hpCost + ' HP' : ''].filter(Boolean).join(', ')})</span>` : ''}.`);
  const out = { mpCost };
  if (s.category === 'Efeito') { out.effect = rollEffectFor(o, s, target); }
  else {
    const at = hitAttrOf(s);
    if (at && !/nunca pode errar|não precisa (de )?acerto|não precisa ser acertada/i.test(s.desc)) {
      const extraHit = num(s.desc.match(/\+(\d+) de acerto/)?.[1]) - num(s.desc.match(/(?:sacrifica|possui) -?(\d+) de acerto/i)?.[1]);
      const mod = attrMod((isChar ? d.attrs : o.attrs)[at]) + (isChar ? d.hit : 4 * num(o.buffs?.suku)) + extraHit;
      out.hit = rollTest(o, { label: `Acerto (${at})`, mod, diff: target ? num(target.coef) : null });
      const refund = out.hit.crit && mpCost && s.category === 'Mágica' && !alwaysCrit(s); // "sempre crítico" não devolve MP
      // a devolução é a do Mais Um! (25%, ou 50% com MAG 28 no personagem), uma vez só (maisum.js: omRateOf)
      const rate = omRateOf(isChar, (isChar ? d.attrs : o.attrs)?.MAG);
      if (refund) {
        const back = Math.floor(mpCost * rate); o.mp.cur += back;
        logLine(`<span class="crit">Mais Um!</span> ${L_nm(subjectName(o))} recupera ${back} MP (${rate * 100}% do custo).`);
      }
    }
    if (s.formula && (!out.hit || out.hit.ok !== false)) {
      const buffMult = s.category === 'Física' ? 1 + 0.25 * num(o.buffs?.taru) : s.category === 'Mágica' ? 1 + 0.25 * num(o.buffs?.maka) : 1;
      out.dmg = rollDamage(o, s.formula, s.name, { crit: !!out.hit?.crit || /sempre causa dano crítico/i.test(s.desc), mult: buffMult, heal: !!s.heal });
    }
    if (s.chance && !s.heal && s.category !== 'Suporte') {
      const ch = s.chance + 2 * num(o.aff?.[s.element]?.v); const g = diceGroup(`Efeito secundário · ${s.name}`); const r = die(100); g.note = `precisa ≤ ${ch}%`;
      logLine(`Efeito secundário de ${L_c(s.name)}: ${r <= ch ? L_ok('ativou') : L_no('não ativou')} (d100 ${r} ≤ ${ch}%).`);
    }
  }
  saveState(); return out;
}
// efeito de status: d100 + atributo total + afinidade − resistência total do alvo ≥ 101 − chance
function effectGroupOf(s) {
  const m = (s.effectRoll || '').match(/Afinidade:\s*([A-Za-zÀ-ú]+)/); if (m && canonAff(m[1])) return canonAff(m[1]);
  const fx = effectOfSkill(s); if (fx) return fx.g;
  if (/Efeito Mental/i.test(s.desc)) return 'Mente'; if (/Efeito de Nervos/i.test(s.desc)) return 'Nervos'; if (/Efeito de Maldição/i.test(s.desc)) return 'Maldição';
  return 'Mente';
}
// qual efeito de status uma habilidade causa (pelo nome do efeito na descrição; o mais longo primeiro)
function effectOfSkill(s) {
  const txt = normTxt(`${s.desc || ''} ${s.effectRoll || ''}`);
  return dbEffects().slice().sort((a, b) => b.n.length - a.n.length).find(e => txt.includes(normTxt(e.n))) ||
    dbEffects().find(e => txt.includes(normTxt(e.n).slice(0, 5))) || null;
}
function normTxt(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function rollEffectFor(o, s, target) {
  const hitAt = ((s.effectRoll || '').match(/Acerto:\s*([A-Za-zÀ-ú]+)/)?.[1] || 'Sorte');
  const key = { Sorte: 'SOR', Magia: 'MAG', Força: 'FOR', Inteligência: 'INT', Vitalidade: 'VIT' }[hitAt] || 'SOR';
  const g = effectGroupOf(s); const chance = num(s.chance, 40);
  return rollEffect(o, { attr: num((o.bonus ? derived(o).attrs : o.attrs)[key]), level: num(o.level, 1), aff: num(o.aff?.[g]?.v), resist: num(target?.resist), taff: num(target?.aff),
    less: num(target?.less), chance, label: `${s.name} (${key} + ${g})` });
}
// aplicar efeito: d100 + nível do lançador + atributo do efeito (total) + 2 × afinidade do lançador no elemento
//   − resistência do alvo (total) − 2 × afinidade do alvo no elemento; afeta se chegar a 101 − chance
// less: escudo do alvo (Guard, Máscara Infernal, Resistir…), em pontos, já limitado a 50 (effectShield, rules/combat.js)
function rollEffect(o, { attr = 0, level = 0, aff = 0, resist = 0, taff = 0, less = 0, chance = 40, label = 'Efeito' }) {
  const g = diceGroup(label); const r = die(100); const A = EFFECT_AFF_APPLY;
  const mod = num(level) + num(attr) + A * num(aff) - num(resist) - A * num(taff) - num(less);
  const tot = r + mod; const need = 101 - chance; const ok = tot >= need;
  g.total = tot; g.note = `precisa ${need} · ${ok ? 'AFETOU' : 'RESISTIDO'}`;
  const parts = [`d100 ${L_n(r)}`, level ? `+ Nv ${level}` : '', `+ ${attr}`, aff ? `${aff > 0 ? '+' : '−'} ${A * Math.abs(aff)} (afin. ${sign(aff)})` : '', resist ? `− ${resist}` : '', taff ? `${taff > 0 ? '−' : '+'} ${A * Math.abs(taff)} (afin. do alvo ${sign(taff)})` : '', less ? `− ${less} (proteção)` : ''].filter(Boolean).join(' ');
  logLine(`${esc(label)} ${ok ? L_ok('Afetou') : L_no('Resistido')} ${L_nm(subjectName(o))}: ${parts} = <b>${tot}</b> (precisa ${need}, chance ${chance}%).`);
  UI.lastRoll = `/r 1d100${mod >= 0 ? '+' : ''}${mod}`;
  return { r, tot, need, ok };
}

// ações da ficha
ACT['roll-attr'] = el => { const c = activeChar(); const k = el.dataset.arg; rollTest(c, { label: `Teste de ${k}`, mod: derived(c).mod[k] }); };
ACT['roll-per'] = el => {
  const c = activeChar(); const p = periciaList(c).find(x => x.n === el.dataset.arg); const d = derived(c);
  rollTest(c, { label: `Teste de ${p.n}`, mod: d.mod[p.a] + 2 * p.lv }); attrUse(c, p.a);
};
ACT['roll-init'] = () => {
  const c = activeChar(); const d = derived(c); const g = diceGroup(`Iniciativa · ${c.name}`); const r = die(20); const tot = roundMT(r + d.init); g.total = tot;
  logLine(`Iniciativa ${L_nm(c.name)} rolou ${L_n(r)} ${sign(d.init)} = <b>${fmt(tot)}</b>.`); UI.lastRoll = `/r 1d20${d.init ? '+' + d.init : ''}`;
};
// habilidade que o demônio ainda não aprendeu (nível abaixo do "aprende no Nv"): não usa
const lockMsg = (o, s) => {
  if (!skillLocked(o, s)) return false; toast(`${o.name} só aprende ${s.name} no Nv ${s.learn} (está no ${num(o.level, 1)}).`, 'bad'); return true;
};
ACT['skill-use'] = el => {
  const o = skillOwner(el); const s = o.skills[+el.dataset.arg]; if (lockMsg(o, s)) return; useSkill(o, s); refresh();
};
ACT['weapon-use'] = el => { const c = activeChar(); const e = c.equip[+el.dataset.arg]; if (e) useWeapon(c, e); refresh(); };
ACT['skill-dmg'] = el => {
  const o = skillOwner(el); const s = o.skills[+el.dataset.arg]; if (lockMsg(o, s)) return; rollDamage(o, s.formula, s.name, { heal: !!s.heal });
};

// ── tela DADOS ──
// rolagem extra: desvantagem, normal, vantagem (máx. 2 extras; rules/combat.js)
const DZ_EXTRA = [[-1, 'Desvantagem'], [0, 'Normal'], [1, 'Vantagem (+1)'], [2, 'Vantagem (+2)']];
SCREENS.dice = {
  render() {
    const c = activeChar(); const d = c ? derived(c) : null;
    const attrOpts = ['', ...ATTR_KEYS].map(k => opt(k, UI.dz?.attr ?? 'FOR', k || '— nenhum')).join('');
    const perOpts = ['', ...(c ? periciaList(c) : PERICIAS).map(p => p.n)].map(n => opt(n, UI.dz?.per ?? '', n || '— nenhuma')).join('');
    const free = [2, 4, 6, 8, 10, 12, 20, 50, 100].map(n => `<button class="btn" data-act="dz-free" data-arg="${n}">d${n}</button>`).join('');
    return `<div class="grid g2">
      <div class="win rivet"><h2>TESTE (1d50)</h2>
        <p class="small dim">${c ? `Usando ${esc(c.name)}: modificador do atributo + 2 × nível da perícia.` : 'Sem personagem: só o bônus manual.'}</p>
        <div class="row"><label class="f"><span>ATRIBUTO</span><select id="dz-attr">${attrOpts}</select></label>
          <label class="f"><span>PERÍCIA</span><select id="dz-per">${perOpts}</select></label>
          <label class="f"><span>BÔNUS</span><input type="number" id="dz-bonus" value="${UI.dz?.bonus ?? 0}"></label>
          <label class="f"><span>ROLAGEM EXTRA</span>
            <select id="dz-extra">${DZ_EXTRA.map(([v, n]) => opt(v, extraClamp(UI.dz?.extra ?? 0), n)).join('')}</select></label>
          <label class="f"><span>DIFICULDADE</span><input type="number" id="dz-diff" value="${UI.dz?.diff ?? ''}" placeholder="—"></label></div>
        <div class="row" style="margin-top:8px"><button class="btn big grn" data-act="dz-test">ROLAR 1d50</button></div>
        <p class="tiny dim">1 natural é falha automática com punição; ${d ? d.critFrom + (d.critFrom < 50 ? '–50' : '') : '50'} natural é sucesso automático (+50% de dano em combate e um Mais Um!). Empate com ESQ: a esquiva perde.</p></div>
${dzEffectHTML(c, d)}
      <div class="win rivet"><h2>DANO / FÓRMULA</h2>
        <p class="small dim">Aceita as fórmulas do livro: <span class="cy">5d6 + 1.5*MAG + Fogo</span>. Atributos viram o modificador e elementos viram a afinidade ${c ? 'de ' + esc(c.name) : ''}.</p>
        <div class="row"><input type="text" id="dz-f" class="full" value="${esc(UI.dz?.f ?? '1d10 + MAG + Fogo')}" aria-label="Fórmula"></div>
        <div class="row" style="margin-top:8px"><button class="btn big" data-act="dz-dmg">ROLAR</button><button class="btn" data-act="dz-dmg" data-arg="crit">CRÍTICO ×1,5</button>
          <button class="btn ghost" data-act="dz-dmg" data-arg="weak">FRAQUEZA ×1,5</button><button class="btn ghost" data-act="dz-dmg" data-arg="res">RESIST. ×0,5</button></div>
        <h3 style="margin-top:10px">NÍVEL DE DADO</h3>
        <div class="row"><select id="dz-lvl">${DICE_LEVELS.map(x => opt(x, '1d10')).join('')}</select>
          <label class="f"><span>SUBIR</span><input type="number" id="dz-lvlup" value="1" min="-5" max="10"></label><button class="btn ghost" data-act="dz-level">CALCULAR</button><span id="dz-lvl-out" class="ye"></span></div></div>
      <div class="win rivet"><h2>DADOS LIVRES</h2><div class="row">${free}</div>
        <div class="row" style="margin-top:8px"><input type="text" id="dz-expr" placeholder="ex.: 3d8+2" aria-label="Expressão"><button class="btn" data-act="dz-expr">ROLAR</button></div>
        <h3 style="margin-top:10px">ANIMAÇÃO DOS DADOS</h3>
        <div class="row" data-scope="state"><select data-bind="settings.dice" data-norender aria-label="Animação dos dados">${[['normal', 'Normal'], ['slow', 'Sempre devagar'], ['off', 'Desligada']].map(([v, n]) => opt(v, S.settings.dice, n)).join('')}</select><span class="tiny dim">Na criação de personagem os dados sempre aparecem devagar.</span></div>
        <h3 style="margin-top:10px">ROLL20</h3>
        <p class="small">Comando da última rolagem: <span class="cy" id="r20">${esc(UI.lastRoll || '—')}</span> <button class="btn ghost" data-act="dz-copy">COPIAR</button></p>
        <p class="tiny dim">Cole no chat do Roll20 para repetir a rolagem por lá.</p></div></div>`;
  }
};
function dzRead() {
  UI.dz = { attr: document.getElementById('dz-attr').value, per: document.getElementById('dz-per').value, bonus: num(document.getElementById('dz-bonus').value), extra: num(document.getElementById('dz-extra').value), diff: document.getElementById('dz-diff').value, f: document.getElementById('dz-f').value };
  return UI.dz;
}
ACT['dz-test'] = () => {
  const z = dzRead(); const c = activeChar(); let mod = z.bonus, label = 'Teste';
  if (c && z.attr) { mod += derived(c).mod[z.attr]; label += ' de ' + z.attr; }
  if (c && z.per) { mod += 2 * num(periciaList(c).find(p => p.n === z.per)?.lv); label += ' + ' + z.per; }
  rollTest(c, { label, mod, extra: z.extra, diff: z.diff === '' ? null : num(z.diff) }); refresh();
};
// efeito de status na tela DADOS: aplicar (d100) e se livrar (d50 + resistência contra a dificuldade da rodada)
function dzFx() {
  if (!UI.dzfx) UI.dzfx = { n: 'Veneno', aff: 0, res: 0, ch: 40, exit: 0, lv: 1, round: 1, tres: 10 };
  return UI.dzfx;
}
function dzFxDefaults(n) {
  const z = dzFx(); const e = effectDef(n) || dbEffects()[0]; const c = activeChar(); const d = c ? derived(c) : null;
  z.n = e.n;
  // atributos do personagem ativo como lançador e alvo; o mestre ajusta à mão
  const key = (e.hit.match(/[A-Z]{3}/) || ['SOR'])[0];
  z.attr = d ? attrExprSum(e.hit, d.attrs) : 10; z.attrK = key;
  z.aff = c ? num(c.aff?.[e.g]?.v) : 0;
  z.exit = d ? attrExprSum(e.exit, d.attrs) : 20; z.lv = c ? c.level : 1;
  z.tres = d ? effectResistVal(e, d.attrs) : 10; z.res = z.tres; z.tlv = z.lv; z.taff = z.aff;
}
function dzEffectHTML(c, d) {
  const z = dzFx(); if (z.attr === undefined) dzFxDefaults(z.n);
  const e = effectDef(z.n) || dbEffects()[0]; const lim = effectLimit(e);
  const base = Math.max(EFFECT_MIN_DIFF, num(z.exit) + num(z.lv) + num(z.aff)); const now = effectDiffNow(base, num(z.round, 1) - 1);
  const capped = lim && num(z.round, 1) > lim;
  return `<div class="win rivet"><h2>EFEITO DE STATUS</h2>
    <div class="row"><label class="f"><span>EFEITO</span><select id="ef-n" data-act-change="dz-fx-pick">${AFF_GROUPS[2].list.map(g => `<optgroup label="${esc(g)}">${dbEffects().filter(x => x.g === g).map(x => opt(x.n, z.n)).join('')}</optgroup>`).join('')}</select></label>
      <span class="fxinfo">${affIcon(e.g, 'sm')} <b class="pk">${esc(e.n)}</b> · acerto ${esc(e.hit)} · resiste ${esc(e.res)} · sair ${esc(e.exit)} · ${lim ? `até ${lim} rodadas` : '<b class="or">sem limite de rodadas</b>'}</span></div>
    <p class="tiny dim">${esc(e.d)}${e.note ? ` <b class="ye">${esc(e.note)}</b>` : ''}</p>
    <h3>1 · APLICAR (1d100)</h3>
    <p class="small dim">d100 + nível do lançador + atributo do efeito (total) + afinidade ${esc(e.g)} do lançador − resistência do alvo (total) − afinidade ${esc(e.g)} do alvo. Cada +1 de afinidade vale 2%. Afeta se chegar a 101 − chance.</p>
    <div class="row"><label class="f"><span>NÍVEL DO LANÇADOR</span><input type="number" id="ef-lv" min="1" value="${num(z.lv, 1)}"></label>
      <label class="f"><span>ATRIBUTO (TOTAL)</span><input type="number" id="ef-attr" value="${num(z.attr)}"></label>
      <label class="f"><span>AFIN. ${esc(e.g.toUpperCase())} DO LANÇADOR</span><input type="number" id="ef-aff" value="${num(z.aff)}"></label>
      <label class="f"><span>RESIST. DO ALVO</span><input type="number" id="ef-res" value="${num(z.res)}"></label>
      <label class="f"><span>AFIN. ${esc(e.g.toUpperCase())} DO ALVO</span><input type="number" id="ef-taff" value="${num(z.taff)}"></label>
      <label class="f"><span>CHANCE %</span><input type="number" id="ef-ch" value="${num(z.ch, 40)}"></label></div>
    <div class="row" style="margin-top:8px"><button class="btn big" data-act="dz-effect">ROLAR 1d100</button></div>
    <h3 style="margin-top:12px">2 · SE LIVRAR (1d50)</h3>
    ${e.noRoll ? `<p class="small or">${esc(e.note)}</p>` : `<p class="small dim">Dificuldade = nível do lançador + afinidade ${esc(e.g)} dele + ${esc(e.exit)} do lançador (total), mínimo ${EFFECT_MIN_DIFF}; cai ${EFFECT_EASE_PER_ROUND} por rodada. O alvo rola d50 + nível dele + afinidade ${esc(e.g)} dele + ${esc(e.res)} (total). O nível e a afinidade do lançador são os de cima.</p>
    <div class="row"><label class="f"><span>${esc(e.exit)} DO LANÇADOR</span><input type="number" id="ef-exit" value="${num(z.exit)}"></label>
      <label class="f"><span>RODADA NO EFEITO</span><input type="number" id="ef-round" min="1" max="99" value="${num(z.round, 1)}"></label>
      <label class="f"><span>NÍVEL DO ALVO</span><input type="number" id="ef-tlv" min="1" value="${num(z.tlv, 1)}"></label>
      <label class="f"><span>${esc(e.res)} DO ALVO</span><input type="number" id="ef-tres" value="${num(z.tres)}"></label></div>
    <p class="small">Dificuldade base <b class="ye">${base}</b> · nesta rodada <b class="ye">${now}</b>${capped ? ` · <b class="gr">passou de ${lim} rodadas: o efeito já acabou sozinho</b>` : ''}</p>
    <div class="row" style="margin-top:4px"><button class="btn big grn" data-act="dz-escape" ${capped ? 'disabled' : ''}>ROLAR 1d50 PARA SAIR</button>
      <button class="btn ghost" data-act="dz-fx-me" title="Recalcula os campos com o personagem ativo">USAR ${c ? esc(c.name.toUpperCase()) : 'PADRÃO'}</button></div>`}</div>`;
}
function dzFxRead() {
  const z = dzFx(); const g = id => document.getElementById(id);
  [['attr', 'ef-attr'], ['aff', 'ef-aff'], ['res', 'ef-res'], ['ch', 'ef-ch'], ['exit', 'ef-exit'], ['lv', 'ef-lv'], ['round', 'ef-round'], ['tres', 'ef-tres'], ['taff', 'ef-taff'], ['tlv', 'ef-tlv']].forEach(([k, id]) => { if (g(id)) z[k] = num(g(id).value); });
  z.round = clamp(num(z.round, 1), 1, 99); z.ch = clamp(z.ch, 0, 100); return z;
}
ACT['dz-fx-pick'] = el => { dzFxRead(); dzFxDefaults(el.value); refresh(); };
ACT['dz-fx-me'] = () => { const z = dzFxRead(); dzFxDefaults(z.n); refresh(); };
ACT['dz-effect'] = () => {
  dzRead(); const z = dzFxRead(); const e = effectDef(z.n);
  rollEffect(activeChar(), { attr: z.attr, level: z.lv, aff: z.aff, resist: z.res, taff: z.taff, chance: z.ch, label: `${e?.n || 'Efeito'} (${e?.g || ''})` }); refresh();
};
ACT['dz-escape'] = () => {
  dzRead(); const z = dzFxRead(); const e = effectDef(z.n); if (!e || e.noRoll) return;
  const diff = effectDiffNow(Math.max(EFFECT_MIN_DIFF, z.exit + z.lv + z.aff), z.round - 1);
  const bonus = num(z.tres) + num(z.tlv) + num(z.taff);
  const g = diceGroup(`Sair de ${e.n}`); const r = d50(); const tot = r + bonus; const ok = tot >= diff;
  g.total = tot; g.note = `precisa ${diff} · ${ok ? 'LIVRE' : 'PRESO'}`;
  logLine(`${L_nm(activeChar()?.name || 'Alvo')} tenta sair de ${L_c(e.n)} (rodada ${z.round}): d50 ${L_n(r)} + Nv ${num(z.tlv)}${num(z.taff) ? ` ${sign(num(z.taff))} (afin. ${esc(e.g)})` : ''} + ${esc(e.res)} ${z.tres} = <b>${tot}</b> vs ${diff} → ${ok ? L_ok('livre') : L_no('preso')}.${ok && e.note ? ' <span class="mut">' + esc(e.note) + '</span>' : ''}`);
  UI.lastRoll = `/r 1d50+${bonus}`;
  if (!ok) z.round = Math.min(99, z.round + 1); else z.round = 1;
  refresh();
};
ACT['dz-dmg'] = el => {
  const z = dzRead(); const m = { crit: 1, weak: 1.5, res: 0.5 }[el.dataset.arg] || 1;
  rollDamage(activeChar(), z.f, 'Fórmula', { crit: el.dataset.arg === 'crit', mult: el.dataset.arg === 'crit' ? 1 : m }); refresh();
};
ACT['dz-level'] = () => {
  const i = DICE_LEVELS.indexOf(document.getElementById('dz-lvl').value); const up = num(document.getElementById('dz-lvlup').value);
  document.getElementById('dz-lvl-out').textContent = '→ ' + DICE_LEVELS[clamp(i + up, 0, DICE_LEVELS.length - 1)];
};
ACT['dz-free'] = el => { const n = +el.dataset.arg; diceGroup('d' + n); const r = die(n); logLine(`d${n}: ${L_n(r)}${n === 50 && r === 50 ? ' <span class="crit">CRÍTICO</span>' : n === 50 && r === 1 ? ' ' + L_no('FALHA AUTOMÁTICA') : ''}`); UI.lastRoll = `/r 1d${n}`; refresh(); };
ACT['dz-expr'] = () => {
  const e = document.getElementById('dz-expr').value.trim(); if (!e) return; rollDamage(activeChar(), e, e, { free: true }); refresh();
};
ACT['dz-copy'] = () => { if (!UI.lastRoll) return; navigator.clipboard?.writeText(UI.lastRoll).then(() => toast('Copiado para o Roll20.', 'ok'), () => toast('Não consegui copiar: selecione o texto.', 'bad')); };
