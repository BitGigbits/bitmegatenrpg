// ═══ Modos do COMP: SESSÃO (jogar), PREPARO (montar) e CONSULTA (ler) ═══
// Cada modo mostra só os programas daquele momento da mesa. Na SESSÃO a ficha fica em modo de jogo: o que é montagem
// (atributos, máximos, bônus, perícias, afinidades, equipamento, textos do perfil) vira texto; o que muda jogando
// (HP/MP atuais, EXP, Macca, MAGn, recursos da linhagem, buffs, anotações) continua editável, e rolagens/descanso/efeitos seguem.

const MODES = [
  ['sessao', 'SESSÃO', 'Jogar: ficha em modo de jogo, combate, dados e demônios'],
  ['preparo', 'PREPARO', 'Montar: criar e editar fichas, fusão, área do mestre e backup'],
  ['consulta', 'CONSULTA', 'Ler: habilidades, livro de regras e compêndio']
];
// programa = 'tela' ou 'tela|sub-aba'
const MODE_NAV = {
  sessao: [['status', 'FICHA'], ['sim', 'SIMULADOR'], ['demons', 'GRIMÓRIO']],
  preparo: [['home', 'GRUPO'], ['create', 'CRIAR PERS.'], ['status', 'FICHA'], ['demons', 'GRIMÓRIO'], ['gm', 'ÁREA DO MESTRE']],
  consulta: [['skills', 'SKILLS'], ['book', 'LIVRO'], ['demons|comp', 'COMPÊNDIO']]
};
const navScreen = k => k.split('|')[0];
const modeHas = (m, screen) => (MODE_NAV[m] || []).some(([k]) => navScreen(k) === screen);
function curMode() { const m = S.settings.mode; return MODE_NAV[m] ? m : (activeChar() ? 'sessao' : 'preparo'); }
// a tela atual manda: se ela não existe no modo escolhido, o COMP passa para o primeiro modo que a tem
// (telas fora dos modos, como o guia e o gerador, mantêm o modo)
function syncMode() {
  const m = curMode();
  if (!modeHas(m, UI.screen)) { const o = MODES.find(([id]) => modeHas(id, UI.screen)); if (o) S.settings.mode = o[0]; }
  if (!MODE_NAV[S.settings.mode]) S.settings.mode = m;
  MODES.forEach(([id]) => document.body.classList.toggle('mode-' + id, id === S.settings.mode));
  return S.settings.mode;
}
function modeNavHTML() {
  const m = syncMode();
  const modes = MODES.map(([id, n, t]) => `<button class="mode ${id === m ? 'on' : ''}" data-act="mode" data-arg="${id}" title="${t}"
    aria-pressed="${id === m}">${n}</button>`).join('');
  const progs = MODE_NAV[m].map(([k, n]) => {
    const [scr, sub] = k.split('|'); const on = UI.screen === scr && (!sub || m === 'consulta' || UI.sub[scr] === sub);
    return `<button class="cmd ${on ? 'on' : ''}" data-act="go" data-arg="${k}">${n}${scr === 'gm' && !isMaster() ? ' 🔒' : ''}</button>`;
  }).join('');
  return `<div class="modes" role="group" aria-label="Modo do COMP">${modes}</div><div class="progs">${progs}</div>
    <button class="cmd srch" data-act="busca" title="Buscar skills, demônios, itens, efeitos e regras (Ctrl+K ou /)">🔍 BUSCAR <kbd>Ctrl K</kbd></button>`;
}
// trocar de modo: se a tela atual também existe no outro modo (a FICHA, por exemplo), fica nela
ACT.mode = el => {
  const id = el.dataset.arg; if (!MODE_NAV[id]) return;
  S.settings.mode = id; saveState();
  // na CONSULTA o Grimório é só o compêndio: entrar nela estando nos demônios do usuário leva para a aba do compêndio
  const here = MODE_NAV[id].find(([k]) => navScreen(k) === UI.screen);
  if (here) { const sub = here[0].split('|')[1]; if (sub) go(UI.screen, sub); else renderAll(); return; }
  const [scr, sub] = MODE_NAV[id][0][0].split('|'); go(scr, sub);
};

// ── SESSÃO: ficha (e demônios do usuário) em modo de jogo ──
const SESSION_BINDS = /^(hp\.cur|mp\.cur|exp|macca|magn\.cur|res\.|buffs\.|notes$)/;
// botões de montagem que somem no modo de jogo (no PREPARO continuam todos)
const BUILD_ACTS = new Set(['vit-edit', 'eq-add', 'eq-del', 'pesq-add', 'pesq-del', 'skill-browse', 'skill-custom', 'skill-del', 'dtrait-add', 'dtrait-del',
  'key-blank', 'key-del', 'key-dupe', 'mantra-del', 'pu-add', 'pu-del', 'pu-edit', 'pu-mv', 'vant-choose', 'dm-del', 'dm-to-comp', 'dm-skill-browse',
  'dm-skill-custom', 'dm-trait-add', 'dm-trait-del', 'img-del', 'img-url', 'img-white']);
function sessionLocked() {
  return curMode() === 'sessao' && (UI.screen === 'status' || (UI.screen === 'demons' && (UI.sub.demons || 'stock') === 'stock'));
}
function sessionLock() {
  if (!sessionLocked()) return;
  const scr = document.getElementById('screen');
  scr.querySelectorAll('[data-bind]').forEach(el => {
    const sc = el.closest('[data-scope]')?.dataset.scope || 'char';
    if (!/^(char$|demon:)/.test(sc) || SESSION_BINDS.test(el.dataset.bind)) return;
    el.disabled = true; el.classList.add('lockd');
    if (/^bonus\./.test(el.dataset.bind) && !num(el.value)) el.parentElement.classList.add('lockhide');
  });
  scr.querySelectorAll('[data-act]').forEach(b => { if (BUILD_ACTS.has(b.dataset.act)) b.classList.add('lockhide'); });
  scr.querySelectorAll('.stepper').forEach(s => { if (s.querySelector('.lockd')) s.classList.add('locked'); });
  scr.querySelectorAll('input[type=file]').forEach(f => { (f.closest('label') || f).classList.add('lockhide'); });
  const why = '<span class="desktop-only">: HP/MP, EXP, Macca, efeitos, buffs e rolagens continuam livres</span>';
  scr.insertAdjacentHTML('afterbegin', `<div class="sesbar"><span><b>MODO SESSÃO</b> · montagem travada${why}.</span>
    <button class="btn ghost" data-act="mode" data-arg="preparo">✎ Editar no PREPARO</button></div>`);
}
