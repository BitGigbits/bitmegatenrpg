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
  // vários do mesmo tipo dividem um sprite: a caveira de quem caiu vai na pessoinha dele, não no sprite
  return `<div class="bt-count">${g.list.map(y => `<span class="bt-pw">${g.list.length > 1 ? btDeathFor(y.id) : ''}<button
    class="bt-p ${btAlive(y) ? '' : 'dead'} ${y === tgt ? 'on' : ''}" data-act="bt-target"
    data-arg="${esc(y.id)}" title="${esc(cmbName(y))}" aria-label="Alvo: ${esc(cmbName(y))}">${p ? `<img src="${p}" alt="">` : '☗'}
      </button></span>`).join('')}</div>`;
}
function btFoe(g, i, n, tgt) {
  const x = g.list.includes(tgt) ? tgt : g.list.find(btAlive) || g.list[0]; const s = cmbStats(x); const img = btImg(x);
  const alive = g.list.filter(btAlive).length; const hp = num(s.hp.cur), mx = num(s.hp.max); const dl = btDelta(x, hp);
  const fx = btFxFor(g.list.map(y => y.id), g.list.length === 1);
  const bar = isMaster() ? `<div class="bt-mhp" title="${fmt(hp)}/${fmt(mx)} HP (só o mestre vê)"><b style="width:${barPct(Math.max(0, hp), mx)}%">
    </b></div>` : '';
  return `<div class="bt-foe ${g.list.includes(tgt) ? 'on' : ''} ${alive ? '' : 'dead'} ${dl.cls}${fx.cls}"
    style="left:${((i + 1) / (n + 1) * 100).toFixed(1)}%">
    ${btCount(g, tgt)}<button class="bt-spr" data-act="bt-target" data-arg="${esc(x.id)}" aria-label="Alvo: ${esc(s.name)}">
      ${img ? `<img src="${img}" alt="">` : `<span class="bt-sil">${esc(String(s.name || '?').charAt(0).toUpperCase())}</span>`}${dl.html}${fx.html}</button>
    <span class="bt-nm">${esc(g.list.length > 1 ? btBase(s.name) : s.name)}${g.list.length > 1 ? ` ×${alive}` : ''}</span>${bar}${fxIconsHTML(x)}</div>`;
}
// HP mudou desde a última tela: o painel/sprite treme (dano) ou brilha (cura) e o número sobe
function btDelta(x, hp) {
  const m = (UI.btHp ||= {}); const was = m[x.id]; m[x.id] = hp;
  if (was === undefined || was === hp) return { cls: '', html: '' };
  const d = hp - was; return { cls: d < 0 ? 'hit' : 'heal', html: `<span class="bt-pop ${d < 0 ? 'no' : 'ok'}">${d < 0 ? '' : '+'}${fmt(d)}</span>` };
}
function btBar(k, cur, max) {
  return `<div class="bt-bar ${k}"><span class="lb">${k.toUpperCase()}</span><span class="tr"><b style="width:${barPct(Math.max(0, cur), max)}%"></b></span>
    <span class="v">${fmt(cur)}</span></div>`;
}
function btPanel(x, cur, tgt) {
  if (!x) return '<div class="bt-pan empty">VAZIO</div>';
  const s = cmbStats(x); const hp = num(s.hp.cur); const p = btPerson(); const img = btImg(x); 
  const dl = btDelta(x, hp); const fx = btFxFor([x.id]);
  // imagem à esquerda; à direita o nome em cima das barras e os ícones de efeito/buff embaixo do MP
  return `<button class="bt-pan ${x === cur ? 'cur' : ''} ${x === tgt ? 'tgt' : ''} ${hp <= 0 ? 'down' : ''} ${dl.cls}${fx.cls}"
    data-act="bt-target" data-arg="${esc(x.id)}">
    <span class="bt-pic">${img ? `<img src="${img}" alt="">` : p ? `<img class="bt-pp" src="${p}" alt="">` : ''}${dl.html}${fx.html}</span>
    <span class="bt-side"><span class="bt-pnm">${esc(cmbName(x))}</span>
    <span class="bt-bars">${btBar('hp', hp, num(s.hp.max))}${num(s.mp.max) ? btBar('mp', num(s.mp.cur), num(s.mp.max)) : ''}</span>
    ${fxIconsHTML(x)}</span></button>`;
}
// linhas novas do registro aparecem uma de cada vez (atraso crescente), para dar tempo de entender o que houve
function btMessage(st, cur) {
  const tail = S.log.slice(-5); let k = 0; const seen = UI.btSeen ? tail.indexOf(UI.btSeen) : tail.length - 1;
  const memo = new Map();
  const last = tail.map((l, i) => (i > seen ? `<div class="nw" style="--d:${(k++) * 0.45}s">${logAvatar(l.h, memo)}${l.h}</div>`
    : `<div>${logAvatar(l.h, memo)}${l.h}</div>`)).join('');
  UI.btSeen = tail[tail.length - 1]; const say = typeof AUTO !== 'undefined' && AUTO.say ? `<div class="bt-say">${esc(AUTO.say)}</div>` : '';
  const who = cur ? `<div class="bt-turn">▶ Vez de <b>${esc(cmbName(cur))}</b>${cur.side === 'foe' ? ' (inimigo: o mestre age)' : ''}</div>` : '';
  return `<div class="bt-msg" aria-live="polite">${who}${say}${last || '<div class="mut">Nenhum inimigo à vista. Adicione no painel abaixo.</div>'}</div>`;
}
// aliados na ordem em que entraram no combate, não na da iniciativa
const btAllies = st => st.list.filter(x => x.side === 'ally').map((x, i) => [x, x.seq ?? 1e9 + i])
  .sort((p, q) => p[1] - q[1]).map(p => p[0]);
function battleView(st) {
  const cur = st.list[st.turn]; const tgt = btTarget(st); const G = btGroups(st); const env = btEnv(st);
  const [a, b] = moonLabel(moonPhase()); const allies = btAllies(st);
  const pans = Array.from({ length: Math.max(6, Math.ceil(allies.length / 3) * 3) }, (_, i) => btPanel(allies[i], cur, tgt)).join('');
  const cmd = [['bt-fight', 'FIGHT', 'Atacar ou usar habilidade'], ['bt-talk', 'TALK', 'Negociar com um demônio'],
    ['bt-lin', 'PODER', 'Linhagem (Atma, Él, Gazer) e invocar/retornar demônios do COMP'],
    ['bt-auto', 'AUTO', 'Todos agem sozinhos, um passo de cada vez, até você parar']];
  const auto = typeof AUTO !== 'undefined' && AUTO.on;
  return `<div class="bt">${auto ? autoBarHTML() : ''}
    <div class="bt-scene ${bgSceneStyle(env) ? 'env-custom' : 'env-' + env}"
      style="--n:${Math.max(1, G.length)};${esc(bgSceneStyle(env))}"><div class="bt-far"></div><div class="bt-wall l"></div>
      <div class="bt-wall r"></div><div class="bt-floor"></div>
      ${btInitStrip(st)}${btFxBanner()}<div class="bt-moon" title="Fase real da lua hoje"><span>${a}<br>${b}</span><canvas id="bt-moon"></canvas></div>
      <label class="bt-env"><span class="sr">Ambiente</span>
        <select data-act-change="bt-env" aria-label="Ambiente">${BT_ENVS.map(([k, n]) => opt(k, env, n)).join('')}
          ${bgOptions(env)}</select></label>
      ${G.map((g, i) => btFoe(g, i, G.length, tgt)).join('')}
      <div class="bt-cmd">${cmd.map(([k, n, t]) => `<button class="bt-c" data-act="${k}" title="${t}"
        ${cur && (!auto || k === 'bt-auto') && (k !== 'bt-lin' || clCan(cur)) ? '' : 'disabled'}
        >${auto && k === 'bt-auto' ? 'PARAR' : n}</button>`).join('')}</div></div>
    <div class="bt-dicedock" id="bt-dicedock"></div>${btMessage(st, cur)}${omBarHTML(st)}
    <div class="bt-party">${pans}</div>
    ${tgt ? `<p class="tiny dim bt-tgt">Alvo: <b class="ye">${esc(cmbName(tgt))}
      </b> · toque num inimigo, numa pessoinha ou num painel para trocar.</p>` : ''}</div>`;
}
SCREENS.combat.after = () => { btFxDone(); const cv = document.getElementById('bt-moon'); if (cv) drawMoon(cv, moonPhase()); btInitScroll(); cmbFilter(); };

ACT['bt-target'] = el => { UI.btT = el.dataset.arg; refresh(); };
ACT['bt-env'] = el => { cmbState().env = el.value; saveState(); refresh(); };
// FIGHT: a janela de ação do combatente da vez, com o alvo escolhido
function btFight(c, t) {
  ACT['cmb-act']({ dataset: { arg: c.id } }); const sel = document.getElementById('ca-t');
  if (sel && t && t.id !== c.id) sel.value = t.id;
}
ACT['bt-fight'] = () => { const c = btCur(); if (c) btFight(c, btTarget(cmbState())); };
