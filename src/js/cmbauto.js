// ═══ AUTO: cada combatente (personagem, demônio, NPC ou inimigo) escolhe sozinho o que fazer, um passo de cada vez na tela ═══
// 1) anuncia quem age, com o quê e em quem (o alvo fica marcado); 2) resolve pela mesma janela de ação do FIGHT (dados na bandeja);
// 3) espera os dados pararem e dá tempo de ler; 4) passa a vez. Clicar em PARAR encerra depois do passo atual.
// No topo da luta, durante o AUTO: PAUSAR/RETOMAR (para ler o registro com calma) e a velocidade 1x → 2x → 0,5x → 1x.
const AUTO = { on: false, say: '', paused: false, spd: 0 };
const AUTO_MS = { say: 1300, after: 1500, next: 600 };
const AUTO_SPEEDS = [{ k: 1, n: '1x' }, { k: 2, n: '2x' }, { k: 0.5, n: '0,5x' }];
const autoSpeed = () => AUTO_SPEEDS[AUTO.spd] || AUTO_SPEEDS[0];
// espera o tempo do passo (na velocidade escolhida) e, se estiver pausado, fica parado aqui até retomar ou parar
async function aiSleep(ms) {
  await new Promise(r => setTimeout(r, ms * (UI.autoFast ? 0.15 : 1) / autoSpeed().k));
  while (AUTO.on && AUTO.paused) await new Promise(r => setTimeout(r, 100));
}
const aiFoes = (st, x) => st.list.filter(y => y.side !== x.side && btAlive(y));
const aiPals = (st, x) => st.list.filter(y => y.side === x.side && btAlive(y));
const aiHpPct = y => { const h = cmbStats(y).hp; return num(h.cur) / Math.max(1, num(h.max)); };
const AI_USE = ['Física', 'Mágica', 'Efeito', 'Suporte'];
// relação do alvo no elemento: fraqueza vale mais, resistência menos; anular/absorver/refletir nunca
const AI_REL = { Fraq: 1.7, Res: 0.5, Nul: -1, Abs: -1, Ref: -1 };

// média de uma fórmula: dados pela média, atributos pelo modificador, afinidade e nível pelo valor
function aiAvg(formula, o) {
  const val = t => (t.type === 'dice' ? t.n * (t.s + 1) / 2 * t.mult : t.type === 'n' ? t.v
    : t.type === 'attr' ? attrMod(o?.attrs?.[t.k]) * t.mult : t.type === 'aff' ? num(o?.aff?.[t.k]?.v) * t.mult
      : t.type === 'lvl' ? num(o?.level, 1) * t.mult : 0);
  return parseFormula(formula || '').reduce((a, t) => a + t.sg * val(t), 0);
}
function aiRel(sk, t) {
  const els = sk.els || skillDamageEls(sk.element, sk.formula, DAMAGE_ELS); if (!els.length) return 1;
  const aff = cmbStats(t).aff; const ms = els.map(e => AI_REL[aff[e]?.rel] ?? 1);
  return ms.some(m => m < 0) ? -1 : ms.reduce((p, q) => p + q, 0) / ms.length;
}
function aiCan(o, sk) {
  const c = skillCost(o, sk); return num(o.mp?.cur) >= c.mp && (!c.hp || num(o.hp?.cur) > c.hp);
}
// Kaja nos aliados que ainda não têm o máximo; Nda nos inimigos
function aiBuff(sk, pals, foes) {
  const b = BUFFS.find(b => sk.name.startsWith(b.up) || sk.name.startsWith(b.down)); if (!b) return [];
  const up = sk.name.startsWith(b.up);
  return (up ? pals : foes).filter(t => (up ? num(t.buffs?.[b.k]) < 2 : num(t.buffs?.[b.k]) > -2))
    .map(t => ({ t, score: 7 + (b.k === 'taru' || b.k === 'maka' ? 2 : 0) }));
}
function aiHits(st, x, i, sk) {
  const o = cmbStats(x).o; const mp = i >= 0 ? skillCost(o, sk).mp : 0;
  const mult = sk.category === 'Física' ? 1 + 0.25 * num(x.buffs?.taru) : 1 + 0.25 * num(x.buffs?.maka);
  const avg = Math.max(1, aiAvg(sk.formula, o) * mult);
  return aiFoes(st, x).map(t => {
    const m = aiRel(sk, t); if (m < 0) return null;
    const d = avg * m, hp = Math.max(1, num(cmbStats(t).hp.cur));
    // dano útil (não conta o que passa do HP), bônus por derrubar e por acertar fraqueza; MP gasto pesa um pouco
    // fraqueza vale mais quando ainda dá Mais Um! (uma vez por inimigo por rodada)
    return { i, t, sk, score: Math.min(d, hp) + (d >= hp ? 15 : 0) + (m > 1 ? (omUsed(st, t) ? 4 : 14) : 0) - mp * 0.15 };
  }).filter(Boolean);
}
// todas as opções com nota: ataque básico, skills de dano, cura, Kaja/Nda e efeitos
function aiOptions(st, x) {
  const s = cmbStats(x), o = s.o, pals = aiPals(st, x), foes = aiFoes(st, x), out = [];
  [...basicAttacks(x).map((a, k) => [-1 - k, basicSkill(x, k)]), ...s.skills.map((k, i) => [i, k])].forEach(([i, sk]) => {
    if (sk.poder) { const v = puAvg(o); if (v > 0 && puCan(o)) foes.forEach(t => out.push({ i, t, sk, score: v * 1.1 })); return; }
    if (i >= 0 && (sk.dormant || !AI_USE.includes(sk.category) || !aiCan(o, sk))) return;
    if (sk.heal) { pals.forEach(t => { const p = aiHpPct(t); if (p < 0.5) out.push({ i, t, sk, score: (1 - p) * 60 }); }); return; }
    if (sk.category === 'Suporte') { aiBuff(sk, pals, foes).forEach(z => out.push({ i, sk, ...z })); return; }
    if (sk.category === 'Efeito') { foes.forEach(t => { if (!t.effects?.length) out.push({ i, t, sk, score: 9 }); }); return; }
    if (sk.formula) out.push(...aiHits(st, x, i, sk));
  });
  return out;
}
// a melhor nota, com um pouco de sorte para não ficar previsível
function aiPlan(st, x) {
  const opts = aiOptions(st, x); if (!opts.length) return null;
  opts.forEach(z => { z.r = z.score * (0.85 + Math.random() * 0.3); });
  return opts.sort((a, b) => b.r - a.r)[0];
}
const aiDef = t => { const s = cmbStats(t); return s.esq >= s.def ? 'esq' : 'def'; };
// resolve pela janela de ação do FIGHT (mesmas regras); o próprio combatente não está na lista de alvos, então entra na hora
function aiDo(x, z) {
  btFight(x, z.t); const sel = document.getElementById('ca-t');
  if (sel && ![...sel.options].some(op => op.value === z.t.id)) sel.add(new Option(cmbName(z.t), z.t.id));
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
  set('ca-t', z.t.id); set('ca-sk', z.i); set('ca-def', aiDef(z.t)); ACT['cmb-act-ok']();
}
function autoSay(t) { AUTO.say = t; refresh(); }
async function aiDiceWait() {
  for (let i = 0; i < 80 && document.querySelector('#dicetray .dslot.rolling'); i++) await aiSleep(100);
}
// fim: um dos lados sem ninguém de pé
function autoOver(st) {
  const up = side => st.list.some(y => y.side === side && btAlive(y));
  if (!up('foe')) return 'Todos os inimigos caíram.';
  if (!up('ally')) return 'O grupo inteiro caiu.';
  return '';
}
// um turno: anuncia, age, espera os dados, passa a vez
async function autoStep(st, x) {
  if (!btAlive(x)) { autoSay(`${cmbName(x)} está caído e passa a vez.`); await aiSleep(AUTO_MS.next); runAct(ACT['cmb-next']); return; }
  const z = aiPlan(st, x);
  if (!z) { autoSay(`${cmbName(x)} não tem o que fazer e passa a vez.`); await aiSleep(AUTO_MS.say); runAct(ACT['cmb-next']); return; }
  UI.btT = z.t.id; btFxStart(x, z.t, z.sk); autoSay(`${cmbName(x)} usa ${z.sk.name} em ${cmbName(z.t)}…`);
  await aiSleep(AUTO_MS.say); if (!AUTO.on) return;
  runAct(() => aiDo(x, z)); await aiDiceWait(); await aiSleep(AUTO_MS.after);
  if (!AUTO.on) return;
  await autoOneMore(st);
  if (!AUTO.on) return;
  runAct(ACT['cmb-next']); await aiSleep(AUTO_MS.next);
}
// Mais Um!: usa a ação extra; passa o bastão quando um aliado tem uma jogada bem melhor (ex.: acertar a fraqueza que ainda dá Mais Um!)
function aiOneMore(st) {
  const h = omHolder(st); if (!h || !btAlive(h) || autoOver(st)) return null;
  const mine = aiPlan(st, h); let best = { who: h, z: mine };
  if (st.oneMore.pass) return best.z ? best : null;
  aiPals(st, h).filter(y => y !== h).forEach(y => {
    const z = aiPlan(st, y); if (z && z.score > (best.z?.score || 0) * 1.3 + 3) best = { who: y, z };
  });
  return best.z ? best : null;
}
async function autoOneMore(st) {
  for (let n = 0; n < 8 && AUTO.on; n++) {
    const p = aiOneMore(st); if (!p) return;
    if (p.who !== omHolder(st)) {
      autoSay(`${cmbName(omHolder(st))} passa o bastão para ${cmbName(p.who)}!`); runAct(() => ACT['om-pass']({ dataset: { arg: p.who.id } }));
      await aiSleep(AUTO_MS.say);
    }
    UI.btT = p.z.t.id; btFxStart(p.who, p.z.t, p.z.sk); autoSay(`MAIS UM! ${cmbName(p.who)} usa ${p.z.sk.name} em ${cmbName(p.z.t)}…`);
    await aiSleep(AUTO_MS.say); if (!AUTO.on) return;
    runAct(() => aiDo(p.who, p.z)); await aiDiceWait(); await aiSleep(AUTO_MS.after);
  }
}
async function autoRun() {
  AUTO.on = true; let n = 0;
  try {
    while (AUTO.on && n++ < 300 && document.querySelector('.bt')) {
      const st = cmbState(); const x = st.list[st.turn]; if (!x) break;
      const end = autoOver(st); if (end) { toast(`AUTO: ${end}`, 'info'); break; }
      await autoStep(st, x);
    }
  } catch (e) { console.error(e); toast('AUTO parou: ' + e.message, 'bad'); }
  AUTO.on = false; AUTO.paused = false; AUTO.say = ''; refresh();
}
// botões pequenos do topo da luta (só com o AUTO ligado)
function autoBarHTML() {
  if (!AUTO.on) return '';
  const sp = autoSpeed(), next = AUTO_SPEEDS[(AUTO.spd + 1) % AUTO_SPEEDS.length];
  return `<div class="bt-autobar" role="group" aria-label="Controles do AUTO">
    <button class="btn ${AUTO.paused ? 'grn' : 'ylw'}" data-act="bt-auto-pause">${AUTO.paused ? '▶ RETOMAR' : '❚❚ PAUSAR'}</button>
    <button class="btn" data-act="bt-auto-speed" title="Velocidade do AUTO (próxima: ${next.n})">VELOCIDADE ${sp.n}</button>
    ${AUTO.paused ? '<span class="tiny or">PAUSADO: leia o registro com calma.</span>' : ''}</div>`;
}
ACT['bt-auto-pause'] = () => { if (!AUTO.on) return; AUTO.paused = !AUTO.paused; refresh(); };
ACT['bt-auto-speed'] = () => { AUTO.spd = (AUTO.spd + 1) % AUTO_SPEEDS.length; refresh(); };
ACT['bt-auto'] = () => {
  if (AUTO.on) { AUTO.on = false; AUTO.paused = false; toast('AUTO para depois deste passo.', 'info'); return; }
  if (!cmbState().list.length) return;
  autoRun();
};
