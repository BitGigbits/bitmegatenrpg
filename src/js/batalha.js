// ═══ LUTAR no jeito dos MegaTen antigos: cenário, inimigos em sprite, comandos, mensagem, grupo e lua ═══
// fica em cima do painel de combate (combat.js), que continua embaixo com iniciativa, coeficientes e efeitos
// · só os inimigos aparecem no cenário; o mesmo tipo vira um sprite com uma "pessoinha" por criatura; NPC é sempre único
// · clicar no sprite (ou numa pessoinha, ou num painel do grupo) escolhe o alvo; o cenário muda por ambiente (S.combat.env)

const BT_ENVS = [['cidade', 'Cidade'], ['corredor', 'Masmorra'], ['catedral', 'Catedral'], ['floresta', 'Floresta'], ['metro', 'Metrô'],
  ['ruinas', 'Ruínas'], ['caverna', 'Caverna'], ['vazio', 'Vazio']];
const btEnv = st => (BT_ENVS.some(e => e[0] === st.env) || bgSceneStyle(st.env || '') ? st.env : 'cidade');
const btPerson = () => (typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.ui?.person) || '';
const btAlive = x => num(cmbStats(x).hp.cur) > 0;
const btBase = n => String(n || '').replace(/\s+[A-Z]$/, '');
// tipo do inimigo: NPC de ficha é sempre único; o resto agrupa pelo nome sem a letra do fim ("Pixie B" → "Pixie")
const btTypeOf = x => (x.kind === 'char' ? 'char:' + x.ref : 'n:' + fold(btBase(cmbStats(x).name)));
function btGroups(st) {
  const G = [];
  st.list.filter(x => x.side === 'foe').forEach(x => { const k = btTypeOf(x); let g = G.find(y => y.k === k); if (!g) G.push(g = { k, list: [] });
    g.list.push(x); });
  // posição fixa no cenário (a iniciativa reordena a lista, os sprites não pulam)
  return G.sort((a, b) => a.k.localeCompare(b.k));
}
function btTarget(st) { return st.list.find(x => x.id === UI.btT) || st.list.find(x => x.side === 'foe' && btAlive(x)) || null; }
const btCur = () => { const st = cmbState(); return st.list[st.turn] || null; };
// imagem da criatura/personagem na cena e nos painéis; o token só na faixa de iniciativa (sem token, a imagem)
const btImg = x => { const o = cmbStats(x).o; return x.kind === 'char' ? charPic(o) : demonImg(o) || o.token || ''; };
const btTok = x => { const o = cmbStats(x).o; return x.kind === 'char' ? charTok(o) : o.token || demonImg(o); };

function btCount(g, tgt) {
  const p = btPerson();
  return `<div class="bt-count">${g.list.map(y => `<button class="bt-p ${btAlive(y) ? '' : 'dead'} ${y === tgt ? 'on' : ''}" data-act="bt-target"
    data-arg="${esc(y.id)}" title="${esc(cmbName(y))}" aria-label="Alvo: ${esc(cmbName(y))}">${p ? `<img src="${p}" alt="">` : '☗'}
      </button>`).join('')}</div>`;
}
function btFoe(g, i, n, tgt) {
  const x = g.list.includes(tgt) ? tgt : g.list.find(btAlive) || g.list[0]; const s = cmbStats(x); const img = btImg(x);
  const alive = g.list.filter(btAlive).length; const hp = num(s.hp.cur), mx = num(s.hp.max);
  const bar = isMaster() ? `<div class="bt-mhp" title="${fmt(hp)}/${fmt(mx)} HP (só o mestre vê)"><b style="width:${barPct(Math.max(0, hp), mx)}%">
    </b></div>` : '';
  return `<div class="bt-foe ${g.list.includes(tgt) ? 'on' : ''} ${alive ? '' : 'dead'}" style="left:${((i + 1) / (n + 1) * 100).toFixed(1)}%">
    ${btCount(g, tgt)}<button class="bt-spr" data-act="bt-target" data-arg="${esc(x.id)}" aria-label="Alvo: ${esc(s.name)}">
      ${img ? `<img src="${img}" alt="">` : `<span class="bt-sil">${esc(String(s.name || '?').charAt(0).toUpperCase())}</span>`}</button>
    <span class="bt-nm">${esc(g.list.length > 1 ? btBase(s.name) : s.name)}${g.list.length > 1 ? ` ×${alive}` : ''}</span>${bar}</div>`;
}
function btBar(k, cur, max) {
  return `<div class="bt-bar ${k}"><span class="lb">${k.toUpperCase()}</span><span class="tr"><b style="width:${barPct(Math.max(0, cur), max)}%"></b></span>
    <span class="v">${fmt(cur)}</span></div>`;
}
function btPanel(x, cur, tgt) {
  if (!x) return '<div class="bt-pan empty">VAZIO</div>';
  const s = cmbStats(x); const hp = num(s.hp.cur); const p = btPerson(); const img = btImg(x);
  return `<button class="bt-pan ${x === cur ? 'cur' : ''} ${x === tgt ? 'tgt' : ''} ${hp <= 0 ? 'down' : ''}" data-act="bt-target" data-arg="${esc(x.id)}">
    <span class="bt-pnm">${esc(s.name)}</span><span class="bt-pic">
    ${img ? `<img src="${img}" alt="">` : p ? `<img class="bt-pp" src="${p}" alt="">` : ''}</span>
    <span class="bt-bars">${btBar('hp', hp, num(s.hp.max))}${num(s.mp.max) ? btBar('mp', num(s.mp.cur), num(s.mp.max)) : ''}</span></button>`;
}
function btMessage(st, cur) {
  const last = S.log.slice(-2).map(l => `<div>${l.h}</div>`).join('');
  const who = cur ? `<div class="bt-turn">▶ Vez de <b>${esc(cmbStats(cur).name)}</b>${cur.side === 'foe' ? ' (inimigo: o mestre age)' : ''}</div>` : '';
  return `<div class="bt-msg" aria-live="polite">${who}${last || '<div class="mut">Nenhum inimigo à vista. Adicione no painel abaixo.</div>'}</div>`;
}
// aliados na ordem em que entraram no combate, não na da iniciativa
const btAllies = st => st.list.filter(x => x.side === 'ally').map((x, i) => [x, x.seq ?? 1e9 + i])
  .sort((p, q) => p[1] - q[1]).map(p => p[0]);
function battleView(st) {
  const cur = st.list[st.turn]; const tgt = btTarget(st); const G = btGroups(st); const env = btEnv(st);
  const [a, b] = moonLabel(moonPhase()); const allies = btAllies(st);
  const pans = Array.from({ length: Math.max(6, Math.ceil(allies.length / 3) * 3) }, (_, i) => btPanel(allies[i], cur, tgt)).join('');
  const cmd = [['bt-fight', 'FIGHT', 'Atacar ou usar habilidade'], ['bt-talk', 'TALK', 'Negociar (CAR contra CAR)'],
    ['bt-escape', 'ESCAPE', 'Tentar fugir (AGI)'], ['bt-auto', 'AUTO', 'Aliados atacam o alvo até a vez de um inimigo']];
  return `<div class="bt">
    <div class="bt-scene ${bgSceneStyle(env) ? 'env-custom' : 'env-' + env}"
      style="--n:${Math.max(1, G.length)};${esc(bgSceneStyle(env))}"><div class="bt-far"></div><div class="bt-wall l"></div>
      <div class="bt-wall r"></div><div class="bt-floor"></div>
      ${btInitStrip(st)}<div class="bt-moon" title="Fase real da lua hoje"><span>${a}<br>${b}</span><canvas id="bt-moon"></canvas></div>
      <label class="bt-env"><span class="sr">Ambiente</span>
        <select data-act-change="bt-env" aria-label="Ambiente">${BT_ENVS.map(([k, n]) => opt(k, env, n)).join('')}
          ${bgOptions(env)}</select></label>
      ${G.map((g, i) => btFoe(g, i, G.length, tgt)).join('')}
      <div class="bt-cmd">${cmd.map(([k, n, t]) => `<button class="bt-c" data-act="${k}" title="${t}"
        ${cur ? '' : 'disabled'}>${n}</button>`).join('')}</div></div>
    ${btMessage(st, cur)}
    <div class="bt-party">${pans}</div>
    ${tgt ? `<p class="tiny dim bt-tgt">Alvo: <b class="ye">${esc(cmbName(tgt))}
      </b> · toque num inimigo, numa pessoinha ou num painel para trocar.</p>` : ''}</div>`;
}
SCREENS.combat.after = () => { const cv = document.getElementById('bt-moon'); if (cv) drawMoon(cv, moonPhase()); btInitScroll(); cmbFilter(); };

ACT['bt-target'] = el => { UI.btT = el.dataset.arg; refresh(); };
ACT['bt-env'] = el => { cmbState().env = el.value; saveState(); refresh(); };
// FIGHT: a janela de ação do combatente da vez, com o alvo escolhido
function btFight(c, t) {
  ACT['cmb-act']({ dataset: { arg: c.id } }); const sel = document.getElementById('ca-t');
  if (sel && t && t.id !== c.id) sel.value = t.id;
}
ACT['bt-fight'] = () => { const c = btCur(); if (c) btFight(c, btTarget(cmbState())); };
// TALK: teste de CAR contra o CAR do alvo; o que se diz pesa tanto quanto o dado (o mestre decide)
ACT['bt-talk'] = () => {
  const c = btCur(); const t = btTarget(cmbState()); if (!c || !t || t === c) { toast('Escolha com quem conversar.', 'info'); return; }
  const a = cmbStats(c), b = cmbStats(t);
  const r1 = rollTest(a.o, { label: `Negociação (CAR) com ${b.name}`, mod: attrMod(a.attrs.CAR) });
  const r2 = rollTest(b.o, { label: 'Negociação (CAR)', mod: attrMod(b.attrs.CAR) });
  const res = r1.total > r2.total ? 'o alvo escuta' : r1.total < r2.total ? 'o alvo não se convence' : 'empate';
  logLine(`${L_nm(a.name)} tenta conversar com ${L_nm(b.name)}: CAR ${fmt(r1.total)} contra ${fmt(r2.total)}, ${res}.
    O que é dito pesa tanto quanto o dado; falhar custa o turno.`);
  saveState(); refresh();
};
// ESCAPE: AGI contra a AGI do inimigo mais rápido de pé (sugestão para o mestre; quem foge ganha EXP reduzida)
ACT['bt-escape'] = () => {
  const st = cmbState(); const c = btCur(); if (!c) return; const a = cmbStats(c);
  const foes = st.list.filter(x => x.side !== c.side && btAlive(x)).sort((x, y) => attrMod(cmbStats(y).attrs.AGI) - attrMod(cmbStats(x).attrs.AGI));
  const r1 = rollTest(a.o, { label: 'Fuga (AGI)', mod: attrMod(a.attrs.AGI) });
  if (!foes.length) { logLine(`${L_nm(a.name)} foge: não há ninguém de pé para impedir.`); saveState(); refresh(); return; }
  const f = cmbStats(foes[0]); const r2 = rollTest(f.o, { label: 'Impedir a fuga (AGI)', mod: attrMod(f.attrs.AGI) });
  logLine(`${L_nm(a.name)} tenta fugir: AGI ${fmt(r1.total)} contra ${fmt(r2.total)} de ${L_nm(f.name)}, ${r1.total > r2.total ? 'escapa' : 'não consegue'}.
    O mestre confirma; fugir dá EXP reduzida.`);
  saveState(); refresh();
};
// AUTO: cada aliado da vez faz o ataque básico no alvo (ou no primeiro inimigo de pé) até chegar a vez de um inimigo
ACT['bt-auto'] = () => {
  const st = cmbState(); let n = 0;
  while (n < st.list.length) {
    const c = st.list[st.turn]; if (!c || c.side !== 'ally' || !btAlive(c)) break;
    const pick = btTarget(st); const t = pick && pick.side === 'foe' && btAlive(pick) ? pick : st.list.find(x => x.side === 'foe' && btAlive(x));
    if (!t) break; btFight(c, t); ACT['cmb-act-ok'](); ACT['cmb-next'](); n++;
  }
  if (!n) toast('AUTO: agora é a vez de um inimigo (ou não há alvo de pé). O mestre resolve.', 'info');
};
