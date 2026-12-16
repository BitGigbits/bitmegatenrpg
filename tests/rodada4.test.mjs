// Rodada 4: exportar/importar ficha por código, NPCs do mestre, fusão tripla/Mitama e a tabela de consulta, Primeira Sessão,
// rodapé do celular, rádio e a tela de LUTAR no estilo dos MegaTen antigos.
//   node build.mjs && node tests/rodada4.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · rodada 4');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
const master = on => ev(`(() => { ${on ? "sessionStorage.setItem('mt-master', S.settings.masterHash)" : "sessionStorage.removeItem('mt-master')"}; refresh(); return true; })()`);
await ev(`(() => { window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);

await ev(`(() => { const c = newChar(); c.name = 'Viajante'; c.lineage = 'Devil Summoner'; c.archetype = MT_BOOK.archetypes[0].name; c.level = 10;
  c.portrait = 'data:image/png;base64,AAAA'; S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);

// ═══ exportar / importar ═══
check('código da ficha: ida e volta (com e sem imagens)', await ev(`(async () => { const c = activeChar();
  const a = await charCode(c, false), b = await charCode(c, true); const ja = await codeToData(a), jb = await codeToData(b);
  return /^MTC[01]:/.test(a) && ja.char.name === 'Viajante' && !ja.char.portrait && jb.char.portrait === c.portrait && b.length > a.length; })()`));
check('importar pelo código cria ficha nova (outra identidade)', await ev(`(async () => { const c = activeChar(); const n = S.chars.length;
  ACT['char-in'](); document.getElementById('ci-in').value = await charCode(c, false); await ACT['char-in-ok']();
  const last = S.chars[S.chars.length - 1]; return S.chars.length === n + 1 && last.name === 'Viajante' && last.id !== c.id; })()`));
check('código inválido não importa', await ev(`(async () => { const n = S.chars.length; ACT['char-in']();
  document.getElementById('ci-in').value = 'MTC9:lixo'; await ACT['char-in-ok'](); closeModal(); return S.chars.length === n; })()`));
check('JSON colado também importa', await ev(`(async () => { const n = S.chars.length; ACT['char-in']();
  document.getElementById('ci-in').value = JSON.stringify({ app: 'megaten-comp', char: { name: 'Colado' } }); await ACT['char-in-ok']();
  return S.chars.length === n + 1 && S.chars[n].name === 'Colado'; })()`));

// ═══ NPCs ═══
await master(true);
check('mestre move uma ficha para NPCs: some da lista de personagens e do seletor', await ev(`(() => { const c = S.chars.find(x => x.name === 'Colado');
  go('gm', 'npc'); document.getElementById('npc-move').value = c.id; ACT['npc-set'](); S.activeId = S.chars[0].id; go('home');
  const inList = [...document.querySelectorAll('#screen .sel-item')].some(e => e.textContent.includes('Colado'));
  const inSel = [...document.querySelectorAll('.charsel option')].some(o => o.textContent.includes('Colado'));
  go('gm', 'npc'); const inGm = document.getElementById('screen').textContent.includes('Colado');
  return c.npc && !inList && !inSel && inGm && npcChars().includes(c); })()`));
check('NPC entra no combate como inimigo e volta a personagem', await ev(`(() => { const c = npcChars()[0]; S.combat = null;
  ACT['npc-fight']({ dataset: { arg: c.id } }); const ok = cmbState().list.some(x => x.ref === c.id && x.side === 'foe');
  ACT['npc-unset']({ dataset: { arg: c.id } }); return ok && !c.npc && playerChars().includes(c); })()`));
await master(false);
check('jogador não mexe nos NPCs', await ev(`(() => { const c = S.chars[0]; const n = c.npc; document.body.insertAdjacentHTML('beforeend', '<select id="npc-move"><option value="' + c.id + '" selected></option></select>');
  ACT['npc-set'](); document.getElementById('npc-move').remove(); return c.npc === n; })()`));

// ═══ fusão: tripla livre, Mitama, quíntupla e tabela de consulta ═══
await ev(`(() => { sessionStorage.setItem('mt-master', S.settings.masterHash); ACT['gf-test-add'](); sessionStorage.removeItem('mt-master'); return true; })()`);
check('tripla livre na Catedral: tendência somada → sub-raça da tabela tripla', await ev(`(() => { const c = activeChar(); c.level = 99;
  const L = S.compendium.filter(d => !FUSE_NO.includes(d.sub)).slice(0, 3).map(d => ({ src: 'comp', d })); const P = fusePlan(L, c, { free: true });
  const [ld, lc] = tripleAlign(L); return P.kind === 'triple' && P.raceRes === fuseTripleOf(ld, lc) && (P.err ? /compêndio/.test(P.err) : P.result.sub === P.raceRes); })()`));
check('quatro sem receita não funde; até 5 ingredientes na Catedral', await ev(`(() => { const c = activeChar(); UI.fu = null; sessionStorage.setItem('mt-master', S.settings.masterHash);
  const L = S.compendium.filter(d => !FUSE_NO.includes(d.sub)).slice(0, 6); L.forEach(d => ACT['fu-add']({ dataset: { arg: 'comp|' + d.id } }));
  const n = fuseState().ings.length; const P = fusePlan(L.slice(0, 4).map(d => ({ src: 'comp', d })), c); sessionStorage.removeItem('mt-master');
  return n === 5 && /receita especial/.test(P.err); })()`));
check('mestre edita a tabela tripla; jogador não', await ev(`(() => { sessionStorage.setItem('mt-master', S.settings.masterHash);
  ACT['gf-tri']({ dataset: { arg: 'Neutral|Neutral' }, value: 'Fairy' }); const a = fuseTripleOf('Neutral', 'Neutral'); sessionStorage.removeItem('mt-master');
  ACT['gf-tri']({ dataset: { arg: 'Neutral|Neutral' }, value: 'Beast' }); const b = fuseTripleOf('Neutral', 'Neutral');
  sessionStorage.setItem('mt-master', S.settings.masterHash); ACT['gf-tri-reset'](); sessionStorage.removeItem('mt-master');
  return a === 'Fairy' && b === 'Fairy' && fuseTripleOf('Neutral', 'Neutral') === 'Deity'; })()`));
check('tabela de consulta no fim da Catedral: triângulo, +1/−1, Mitama e tripla', await ev(`(() => { UI.fu = null; UI.sub.demons = 'fuse'; go('demons');
  const d = document.querySelector('.cathedral > details.fchart-box'); if (!d) return false; const tri = d.querySelector('.fchart.tri');
  const rows = tri.querySelectorAll('tbody tr'); const last = rows[rows.length - 1];
  return rows.length === FUSE_SUBS.length && last.querySelectorAll('td.up, td.dn').length === 4 && rows[0].querySelectorAll('td.up, td.dn').length === 4
    && d.textContent.includes('Nigi') && d.textContent.includes('Tyrant'); })()`));
check('mestre grava receita de 5 ingredientes', await ev(`(() => { sessionStorage.setItem('mt-master', S.settings.masterHash); go('gm', 'fuse');
  const sel = document.querySelectorAll('[data-act-change=gf-rec-in]').length; const N = S.compendium.slice(0, 5).map(d => d.name);
  UI.gfr = { ingr: N, result: S.compendium[6].name }; const n = (S.db.fusion?.recipes || []).length; ACT['gf-rec-add']();
  const ok = S.db.fusion.recipes.length === n + 1 && S.db.fusion.recipes[n].ingr.length === 5; S.db.fusion.recipes.pop(); sessionStorage.removeItem('mt-master');
  return sel === 5 && ok; })()`));

// ═══ Primeira Sessão ═══
check('Primeira Sessão: abre pelo menu, passos com IR LÁ e LIVRO, marca feito', await ev(`(() => { go('home');
  document.querySelector('#screen [data-act=go][data-arg=inicio]').click(); const s = document.getElementById('screen');
  const steps = s.querySelectorAll('.ps-step').length; const done0 = s.querySelectorAll('.ps-step.done').length;
  ACT['ps-check']({ dataset: { arg: 'dice' }, checked: true }); const done1 = document.querySelectorAll('#screen .ps-step.done').length;
  document.querySelector('#screen [data-act=ps-book][data-arg="Sistema de Combate:"]').click(); const ch = bookChapters()[UI.bookCh].title;
  return steps === FIRST_PLAYER.length + FIRST_MASTER.length && done1 === done0 + 1 && UI.screen === 'book' && ch === 'Sistema de Combate:'; })()`));

// ═══ rodapé do celular ═══
check('rodapé: HP/MP do ativo e atalhos; esconde e mostra num toque', await ev(`(() => { S.settings.footHide = false; go('home'); const f = document.getElementById('mfoot');
  const a = !!f.querySelector('.gb.hp') && f.querySelectorAll('[data-act=foot-go]').length === 4; f.querySelector('[data-act=foot-toggle]').click();
  const b = !!f.querySelector('.mfoot-show') && S.settings.footHide && !document.body.classList.contains('mfoot-on');
  f.querySelector('[data-act=foot-toggle]').click(); f.querySelector('[data-act=foot-go][data-arg="sim|lutar"]').click();
  return a && b && !S.settings.footHide && UI.screen === 'sim' && UI.sub.sim === 'lutar'; })()`));

// ═══ rádio ═══
check('rádio: links do Drive e do Dropbox viram link direto', await ev(`radioUrl('https://drive.google.com/file/d/AbC_12-x/view?usp=sharing') === 'https://drive.google.com/uc?export=download&id=AbC_12-x'
  && radioUrl('https://www.dropbox.com/s/xyz/musica.mp3?dl=0') === 'https://www.dropbox.com/s/xyz/musica.mp3?raw=1' && radioUrl(' https://x.com/a.mp3 ') === 'https://x.com/a.mp3'`));
check('rádio: só o mestre põe músicas e a música de cada aba', await ev(`(() => { go('gm', 'radio'); const add = () => { const f = document.getElementById('gr-new-url');
    if (!f) { document.body.insertAdjacentHTML('beforeend', '<input id="gr-new-name" value="Tema"><input id="gr-new-url" value="https://x.test/tema.mp3">'); } ACT['gr-add'](); };
  add(); document.getElementById('gr-new-name')?.remove(); document.getElementById('gr-new-url')?.remove(); return !(S.db.radio?.tracks || []).length; })()`));
await master(true);
check('mestre adiciona músicas e liga uma à Catedral', await ev(`(() => { go('gm', 'radio'); const put = (n, u) => { document.getElementById('gr-new-name').value = n;
    document.getElementById('gr-new-url').value = u; ACT['gr-add'](); };
  put('Rádio 1', 'https://x.test/1.mp3'); put('Catedral', 'https://x.test/cat.mp3'); put('', 'sem-link');
  const L = S.db.radio.tracks; ACT['gr-tab']({ dataset: { arg: 'demons|fuse' }, value: L[1].id });
  return L.length === 2 && S.db.radio.tabs['demons|fuse'] === L[1].id && document.querySelectorAll('#screen [data-act-change=gr-tab]').length === RADIO_TABS.length; })()`));
await master(false);
check('site abre sem música; entrar na Catedral toca a música dela; sair volta ao silêncio', await ev(`(() => { window.__played = [];
  HTMLMediaElement.prototype.play = function () { __played.push(this.src); this.dispatchEvent(new Event('play')); return Promise.resolve(); };
  HTMLMediaElement.prototype.pause = function () { this.dispatchEvent(new Event('pause')); };
  go('home'); const silent = !__played.length; UI.sub.demons = 'fuse'; go('demons'); const inCat = RADIO.playing && /cat\\.mp3$/.test(__played.at(-1)) && RADIO.audio.loop;
  go('home'); return silent && inCat && !RADIO.playing; })()`));
check('painel da rádio: tocar, próxima, mudo e volume (salvos neste aparelho)', await ev(`(() => { ACT['radio-open'](); const p = document.getElementById('radio');
  p.querySelector('[data-act=radio-toggle]').click(); const a = RADIO.playing && /1\\.mp3$/.test(__played.at(-1));
  ACT['radio-next'](); const b = /cat\\.mp3$/.test(__played.at(-1)) && !RADIO.audio.loop;
  ACT['radio-mute'](); const c = RADIO.audio.muted && S.settings.radio.mute; ACT['radio-mute']();
  ACT['radio-vol']({ value: '20' }); const d = Math.abs(RADIO.audio.volume - 0.2) < 1e-9;
  document.querySelector('#radio [data-act=radio-toggle]').click(); ACT['radio-close']();
  return a && b && c && d && !RADIO.playing && !document.getElementById('radio'); })()`));
check('volume base da música (mestre) multiplica o volume do jogador, sem mexer na barra dele', await ev(`(() => {
  const L = S.db.radio.tracks; ACT['gr-vol']({ dataset: { arg: '0' }, value: '40' }); const playerOnly = L[0].vol === undefined;
  sessionStorage.setItem('mt-master', S.settings.masterHash); go('gm', 'radio'); const slider = document.querySelector('#screen [data-act-input=gr-vol][data-arg="0"]');
  slider.value = '40'; ACT['gr-vol'](slider); sessionStorage.removeItem('mt-master');
  radioSet().vol = 0.5; ACT['radio-pick']({ dataset: { arg: L[0].id } }); const v1 = RADIO.audio.volume;
  ACT['radio-pick']({ dataset: { arg: L[1].id } }); const v2 = RADIO.audio.volume; ACT['radio-toggle']();
  return playerOnly && L[0].vol === 40 && Math.abs(v1 - 0.2) < 1e-9 && Math.abs(v2 - 0.5) < 1e-9 && radioSet().vol === 0.5
    && document.getElementById('gr-vol-0')?.textContent === '40%'; })()`));
check('quem desliga a música das abas não ouve a da Catedral', await ev(`(() => { radioSet().noTabs = true; const n = __played.length; UI.sub.demons = 'fuse'; go('demons');
  const ok = __played.length === n; radioSet().noTabs = false; go('home'); return ok; })()`));

// ═══ LUTAR no estilo antigo ═══
await ev(`(() => { const c = activeChar(); const P = Object.values(MT_ASSETS.portraits); S.combat = null;
  cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  const q = name => cmbAdd({ kind: 'npc', side: 'foe', name, level: 3, hp: { cur: 20, max: 20 }, mp: { cur: 0, max: 0 }, esq: 25, def: 22, attrs: blankAttrs(10), aff: blankAff(), skills: [], img: P[0] });
  ['A', 'B', 'C'].forEach(l => q('Zumbi ' + l)); q('Kobold'); UI.btT = null; UI.sub.sim = 'lutar'; go('sim'); return true; })()`);
check('cenário: só inimigos, um sprite por tipo e uma pessoinha por criatura', await ev(`(() => { const sc = document.querySelector('.bt-scene');
  const foes = sc.querySelectorAll('.bt-foe'); const z = [...foes].find(f => f.textContent.includes('Zumbi'));
  return foes.length === 2 && z.querySelectorAll('.bt-p').length === 3 && ![...foes].some(f => f.textContent.includes('Viajante'))
    && document.querySelectorAll('.bt-party .bt-pan:not(.empty)').length === 1 && !!sc.querySelector('.bt-p img'); })()`));
check('NPC de ficha é sempre único (mesmo com o nome igual)', await ev(`(() => { const n = S.chars.find(x => x.name === 'Colado'); n.name = 'Kobold';
  cmbAdd({ kind: 'char', ref: n.id, side: 'foe' }); refresh(); const k = document.querySelectorAll('.bt-scene .bt-foe').length;
  cmbState().list.pop(); n.name = 'Colado'; refresh(); return k === 3; })()`));
check('clicar escolhe o alvo; a pessoinha escolhe a criatura exata', await ev(`(() => { const st = cmbState(); const zb = st.list.find(x => x.name === 'Zumbi B');
  document.querySelector('.bt-p[data-arg="' + zb.id + '"]').click(); const a = btTarget(st) === zb && document.querySelector('.bt-p.on')?.dataset.arg === zb.id;
  const kb = st.list.find(x => x.name === 'Kobold'); document.querySelector('.bt-spr[data-arg="' + kb.id + '"]').click();
  return a && btTarget(st) === kb && document.querySelector('.bt-foe.on').textContent.includes('Kobold'); })()`));
check('ambiente troca o cenário e fica salvo no combate', await ev(`(() => { ACT['bt-env']({ value: 'catedral' });
  return cmbState().env === 'catedral' && document.querySelector('.bt-scene').classList.contains('env-catedral'); })()`));
check('lua, comandos e mensagem na tela', await ev(`(() => { const b = document.querySelector('.bt'); const cmds = [...b.querySelectorAll('.bt-c')].map(x => x.textContent);
  const cv = document.getElementById('bt-moon'); return cmds.join() === 'FIGHT,TALK,PODER,AUTO' && cv.width === 13 && b.querySelector('.bt-moon').textContent.includes('LUA')
    && !!b.querySelector('.bt-msg'); })()`));
check('FIGHT abre a ação do combatente da vez já com o alvo escolhido', await ev(`(() => { const st = cmbState(); st.turn = 0; const kb = st.list.find(x => x.name === 'Kobold');
  UI.btT = kb.id; ACT['bt-fight'](); const ok = document.getElementById('ca-t')?.value === kb.id; closeModal(); return ok; })()`));
check('TALK com quem não é demônio só avisa (não abre a negociação)', await ev(`(() => { const st = cmbState(); st.turn = 0;
  UI.btT = st.list.find(x => x.name === 'Kobold').id; ACT['bt-talk'](); return !document.querySelector('.modal'); })()`));
check('AUTO: aliados e inimigos agem sozinhos, passo a passo, e PARAR encerra', await ev(`(async () => { const st = cmbState(); st.turn = 0;
  __q.length = 0; __q.push(50); UI.autoFast = true; const c = activeChar(); c.hp.cur = c.hp.max = 300;
  const foes = st.list.filter(x => x.side === 'foe'); const hp0 = foes.reduce((a, x) => a + x.hp.cur, 0); const n0 = S.log.length;
  ACT['bt-auto'](); await new Promise(r => setTimeout(r, 120)); const said = !!document.querySelector('.bt-say');
  const stop = [...document.querySelectorAll('.bt-c')].find(b => b.textContent === 'PARAR'); const fightOff = document.querySelector('[data-act=bt-fight]').disabled;
  for (let i = 0; i < 80 && st.round < 2 && AUTO.on; i++) await new Promise(r => setTimeout(r, 100));
  ACT['bt-auto'](); for (let i = 0; i < 40 && AUTO.on; i++) await new Promise(r => setTimeout(r, 100)); UI.autoFast = false;
  const hp1 = foes.reduce((a, x) => a + x.hp.cur, 0); const foeActed = S.log.slice(n0).some(l => /Zumbi|Kobold/.test(l.h)) && S.log.slice(n0).some(l => l.h.includes('Viajante') && (l.h.includes('recebe') || l.h.includes('esquivou')));
  return said && !!stop && fightOff && hp1 < hp0 && foeActed && !AUTO.on && !document.querySelector('.modal'); })()`));
check('dano salta na tela: o alvo treme e o número aparece', await ev(`(() => { const st = cmbState(); const k = st.list.find(x => x.name === 'Kobold');
  refresh(); k.hp.cur -= 3; refresh(); const ok = !!document.querySelector('.bt-foe.hit .bt-pop.no'); refresh(); return ok; })()`));
check('linhas novas do registro aparecem aos poucos', await ev(`(() => { logLine('linha A'); logLine('linha B'); refresh();
  const nw = [...document.querySelectorAll('.bt-msg .nw')]; return nw.length >= 1 && nw.at(-1).style.getPropertyValue('--d') !== ''; })()`));
check('celular: cenário e grupo cabem na tela', await ev(`(() => { const b = document.querySelector('.bt').getBoundingClientRect();
  const s = document.querySelector('.bt-scene').getBoundingClientRect(); return s.right <= b.right + 1 && s.left >= b.left - 1; })()`));

check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
