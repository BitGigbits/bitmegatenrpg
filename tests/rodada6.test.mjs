// Rodada 6: LUTAR por padrão, sem ESCAPE, TALK (negociação), EXP da luta, buffs com duração e ícones, AUTO passo a passo,
// Poder Único montado como macro, backup automático e downloads fora da pasta do usuário.
//   node build.mjs && node tests/rodada6.test.mjs
import { openApp } from './lib/app.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DL = path.join(os.homedir(), 'Downloads');
const junk = () => (fs.existsSync(DL) ? fs.readdirSync(DL).filter(f => /\.(tmp|crdownload)$/i.test(f) || /^comp-megaten/i.test(f)).length : 0);
const junk0 = junk();

const app = await openApp('COMP · rodada 6');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
await ev(`(() => { window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Viajante'; c.level = 5; c.attrs.CAR = 14; c.attrs.INT = 14; c.hp.cur = c.hp.max = 80; c.mp.cur = c.mp.max = 40;
  S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);

// ═══ Simulador abre no LUTAR ═══
check('Simulador abre na aba LUTAR', await ev(`(() => { go('home'); go('sim'); return UI.sub.sim === 'lutar' && !!document.querySelector('.bt'); })()`));

const foe = (name, extra = '') => `cmbAdd({ kind: 'npc', side: 'foe', name: '${name}', level: 3, hp: { cur: 20, max: 20 }, mp: { cur: 10, max: 10 },
  esq: 10, def: 10, attrs: blankAttrs(10), aff: blankAff(), skills: [] ${extra} })`;
await ev(`(() => { S.combat = null; const c = activeChar(); cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  ${foe('Pixie', ", race: 'Fada', sub: 'Fada', magn: { cur: 30, max: 30 }")}; ${foe('Bandido')}; UI.sub.sim = 'lutar'; go('sim'); return true; })()`);

check('comandos: FIGHT, TALK, PODER e AUTO (sem ESCAPE)', await ev(`[...document.querySelectorAll('.bt-c')].map(b => b.textContent.trim()).join() === 'FIGHT,TALK,PODER,AUTO'`));
check('textos maiores: nome do aliado em cima das barras, imagem à esquerda', await ev(`(() => { const p = document.querySelector('.bt-pan:not(.empty)');
  const nm = p.querySelector('.bt-side > .bt-pnm'); const fs = parseFloat(getComputedStyle(nm).fontSize);
  return !!nm && fs >= 18 && p.firstElementChild.classList.contains('bt-pic') && nm.nextElementSibling.classList.contains('bt-bars'); })()`));

// ═══ TALK ═══
check('TALK: abre a negociação com o demônio e rola CAR', await ev(`(() => { const st = cmbState(); st.turn = 0; UI.btT = st.list.find(x => x.name === 'Pixie').id;
  ACT['bt-talk'](); const m = document.querySelector('.modal'); __q.push(30); document.querySelector('[data-act=talk-roll]').click();
  return !!m && /NEGOCIAÇÃO/.test(document.querySelector('.modal h2').textContent) && UI.talk.rolls.length === 1 && UI.talk.rolls[0].total === 30 + derived(activeChar()).mod.CAR; })()`));
check('TALK: sucesso → magnetita vai para a ficha e passa a vez', await ev(`(() => { const c = activeChar(); const m0 = c.magn.cur; const st = cmbState(); const t0 = st.turn;
  ACT['talk-res']({ dataset: { arg: 'ok' } }); ACT['talk-res']({ dataset: { arg: 'magn' } }); document.getElementById('talk-m').value = '25'; ACT['talk-give-magn']();
  return c.magn.cur === m0 + 25 && !document.querySelector('.modal') && st.turn !== t0; })()`));
check('TALK: item buscado, quantidade livre', await ev(`(() => { const c = activeChar(); const st = cmbState(); st.turn = 0; UI.btT = st.list.find(x => x.name === 'Pixie').id;
  ACT['bt-talk'](); ACT['talk-res']({ dataset: { arg: 'ok' } }); ACT['talk-res']({ dataset: { arg: 'item' } });
  ACT['talk-item']({ dataset: { arg: 'Pedra Mágica' } }); document.getElementById('talk-n').value = '7'; ACT['talk-give-item']();
  return c.inventory.some(i => i.n === 'Pedra Mágica' && i.qty >= 7); })()`));
check('TALK: contrato põe o demônio na ficha e tira da luta', await ev(`(() => { const c = activeChar(); const st = cmbState(); st.turn = 0; const n = c.demons.length;
  UI.btT = st.list.find(x => x.name === 'Pixie').id; sessionStorage.setItem('mt-master', S.settings.masterHash);
  ACT['bt-talk'](); ACT['talk-res']({ dataset: { arg: 'ok' } }); ACT['talk-res']({ dataset: { arg: 'pact' } }); ACT['talk-pact']();
  sessionStorage.removeItem('mt-master'); return c.demons.length === n + 1 && c.demons.at(-1).name === 'Pixie' && !st.list.some(x => x.name === 'Pixie'); })()`));
check('TALK com humano não abre', await ev(`(() => { UI.btT = cmbState().list.find(x => x.name === 'Bandido').id; ACT['bt-talk'](); return !document.querySelector('.modal'); })()`));

// ═══ buffs com duração e ícones ═══
check('buff dura 3 rodadas, com ícone e contador embaixo do MP', await ev(`(() => { const st = cmbState(); const a = st.list.find(x => x.kind === 'char');
  buffApply(a, 'taru', 1, null); refresh(); const ic = document.querySelector('.bt-pan:not(.empty) .bt-fx .fxi'); const badge = ic?.querySelector('i')?.textContent;
  newRound(st); newRound(st); const still = a.buffs.taru === 1; newRound(st);
  return !!ic?.querySelector('img') && badge === '3' && still && a.buffs.taru === 0; })()`));
check('efeito de status mostra ícone', await ev(`(() => { const a = cmbState().list.find(x => x.kind === 'char'); a.effects.push(newEffect('Veneno', 30)); refresh();
  const ok = !!document.querySelector('.bt-pan:not(.empty) .fxi.bad img'); a.effects = []; refresh(); return ok; })()`));

// ═══ Poder Único ═══
check('Poder Único: montar passos na ficha (dano + efeito encadeado)', await ev(`(() => { const c = activeChar(); c.poder.name = 'Lâmina Rubra';
  go('status', 'notes'); ACT['pu-edit'](); ACT['pu-add']({ dataset: { arg: 'dano' } }); ACT['pu-add']({ dataset: { arg: 'efeito' } });
  const set = (arg, v) => { const e = document.querySelector('[data-arg="' + arg + '"]'); if (e.type === 'checkbox') e.checked = v; else e.value = v; ACT['pu-set'](e); };
  set('-1|on', true); set('-1|mp', '5'); set('-1|hit', 'INT'); set('0|f', '2d6 + 4'); set('0|el', 'Fogo'); set('1|n', 'Queimadura'); set('1|chance', '100'); set('1|se', 'anterior');
  const m = c.poder.macro; closeModal();
  return m.on && m.mp === 5 && m.steps.length === 2 && m.steps[0].el === 'Fogo' && m.steps[1].se === 'anterior' && m.steps[1].chance === 100; })()`));
check('Poder Único aparece na ficha e como habilidade no FIGHT', await ev(`(() => { go('status', 'skills'); const inSheet = /Dano 2d6 \\+ 4 de Fogo/.test(document.getElementById('screen').textContent);
  UI.sub.sim = 'lutar'; go('sim'); const st = cmbState(); st.turn = st.list.findIndex(x => x.kind === 'char'); UI.btT = st.list.find(x => x.name === 'Bandido').id;
  ACT['bt-fight'](); const ok = [...document.querySelectorAll('#ca-sk option')].some(o => o.textContent.includes('★ Lâmina Rubra')); closeModal(); return inSheet && ok; })()`));
check('Poder Único no combate: gasta MP, acerta, causa dano de Fogo e o passo seguinte aplica o efeito', await ev(`(() => { const st = cmbState(); const c = activeChar();
  const x = st.list.find(y => y.kind === 'char'); const b = st.list.find(y => y.name === 'Bandido'); b.hp.cur = 20; b.effects = []; const mp = c.mp.cur;
  st.turn = st.list.indexOf(x); UI.btT = b.id; ACT['bt-fight'](); const sel = document.getElementById('ca-sk');
  sel.value = [...sel.options].find(o => o.textContent.includes('★')).value; document.getElementById('ca-def').value = 'esq';
  __q.length = 0; __q.push(40, 3, 3, 1); ACT['cmb-act-ok']();
  return c.mp.cur === mp - 5 && b.hp.cur === 10 && b.effects.some(e => e.n === 'Queimadura') && S.log.some(l => /Lâmina Rubra/.test(l.h)) && S.log.some(l => /dano de Fogo/.test(l.h)); })()`));
check('Poder Único: errou → passos dependentes não acontecem', await ev(`(() => { const st = cmbState(); const b = st.list.find(y => y.name === 'Bandido'); b.hp.cur = 20; b.effects = [];
  const c = activeChar(); c.mp.cur = 40; const x = st.list.find(y => y.kind === 'char'); st.turn = st.list.indexOf(x); UI.btT = b.id; ACT['bt-fight']();
  const sel = document.getElementById('ca-sk'); sel.value = [...sel.options].find(o => o.textContent.includes('★')).value; document.getElementById('ca-def').value = 'esq';
  __q.length = 0; __q.push(1); ACT['cmb-act-ok'](); return b.hp.cur === 20 && !b.effects.length && /errou/.test(S.log.at(-1).h); })()`));
check('Poder Único fora do combate (USAR) rola no registro', await ev(`(() => { const n = S.log.length; ACT['pu-use'](); return S.log.length > n && S.log.slice(n).some(l => /Poder Único/.test(l.h)); })()`));
check('AUTO conhece o Poder Único (escolhe quando é o melhor dano)', await ev(`(() => { const st = cmbState(); const x = st.list.find(y => y.kind === 'char'); activeChar().mp.cur = 40;
  activeChar().poder.macro.steps[0].f = '10d10 + 20'; const p = aiPlan(st, x); return !!p && p.sk.poder === true; })()`));
check('NPC (ficha do mestre) também tem Poder Único', await ev(`(() => { const n = newChar(); n.name = 'Vilão'; n.npc = true; S.chars.push(n);
  n.poder = { name: 'Sombra', cat: 'Ultimates', text: '', macro: { on: true, mp: 0, hp: 0, hit: '', cat: 'Mágica', steps: [{ t: 'dano', f: '5', el: 'Maldição', alvo: 'alvo', se: 'sempre' }] } };
  cmbAdd({ kind: 'char', ref: n.id, side: 'foe' }); const st = cmbState(); const v = st.list.at(-1); const a = st.list.find(y => y.kind === 'char' && y.side === 'ally');
  const hp = activeChar().hp.cur; puRun(n, v, a); return cmbStats(v).skills.some(k => k.poder) && activeChar().hp.cur < hp; })()`));

// ═══ EXP da luta ═══
check('EXP da luta: soma os derrotados, dificuldade e divide entre os personagens', await ev(`(() => { const st = cmbState(); const c = activeChar(); c.exp = 0;
  st.list.filter(x => x.side === 'foe').forEach(x => { cmbStats(x).hp.cur = 0; }); st.expDone = false;
  ACT['cmb-end'](); const m = document.querySelector('.modal'); const vals = Object.values(UI.cexp.vals); const base = vals.reduce((a, b) => a + b, 0);
  ACT['cexp-diff']({ value: 'dificil' }); ACT['cexp-ok']();
  return !!m && /EXP DA LUTA/.test(m.textContent) && base > 0 && c.exp > 0 && c.exp <= Math.round(base * 1.25) && !S.combat?.list?.length; })()`));

// ═══ backup automático ═══
check('backup automático do dia no IndexedDB', await ev(`(async () => { for (let i = 0; i < 30 && !BK.ready; i++) await new Promise(r => setTimeout(r, 100));
  BK.last = ''; saveState(true); await new Promise(r => setTimeout(r, 600)); const v = await bkGet(bkDay()); return !!v && JSON.parse(v.json).chars.some(c => c.name === 'Viajante'); })()`));
check('backup aparece na ficha com RESTAURAR', await ev(`(async () => { await bkReload(); go('home'); return !!document.querySelector('[data-act=bk-restore]'); })()`));
check('baixar backup não deixa arquivo na pasta Downloads do usuário', await ev(`(async () => { const n = __downloads.length; await ACT['bk-file']({ dataset: { arg: bkDay() } }); return __downloads.length === n + 1 && /comp-megaten-auto/.test(__downloads.at(-1)); })()`));
await sleep(1500);
check('Downloads do usuário sem .tmp/arquivos novos do teste', junk() <= junk0, { antes: junk0, depois: junk() });

check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
