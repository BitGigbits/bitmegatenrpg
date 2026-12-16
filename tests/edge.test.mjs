// Casos-limite do COMP: valores absurdos, estado corrompido, cliques em tudo, textos maliciosos, telas minúsculas.
//   node build.mjs && node tests/edge.test.mjs [pasta-para-prints]
import fs from 'fs';
import path from 'path';
import { openApp } from './lib/app.mjs';

const shots = process.argv[2];
const app = await openApp('COMP · casos-limite');
const { ev, check, send, mouse, sleep } = app;
async function shot(name) {
  if (!shots) return;
  await sleep(300);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, name + '.png'), Buffer.from(r.result.data, 'base64'));
}
async function realClick(sel, i = 0) {
  const r = await ev(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  if (!r) throw new Error('não achei ' + sel);
  await mouse.click(r[0], r[1]); await sleep(150);
}
const reload = async () => { await ev(`location.reload(); true`); for (let i = 0; i < 100; i++) { await sleep(200); try { if (await ev(`typeof MT !== 'undefined' && !!MT.S && document.getElementById('cmdbar').children.length > 0`)) break; } catch { } } await sleep(300); };

// ── ferramentas dentro da página: registram erros e textos quebrados ──
await ev(`(() => {
  window.__errs = [];
  const t0 = window.toast; window.toast = function (m, k) { if (/^Erro/.test(String(m))) __errs.push('toast: ' + m); return t0.apply(this, arguments); };
  const ce = console.error; console.error = function (...a) { __errs.push('console: ' + a.map(x => x && x.stack ? x.stack.split('\\n').slice(0, 2).join(' ') : String(x)).join(' ').slice(0, 300)); return ce.apply(this, a); };
  window.__bad = () => { const t = document.body.innerText; const m = t.match(/\\bNaN\\b|undefined|\\[object Object\\]|Infinity|null ·|· null/); return m ? m[0] + ' … ' + t.slice(Math.max(0, m.index - 60), m.index + 40).replace(/\\s+/g, ' ') : ''; };
  return true; })()`);
const errs = async () => ev(`__errs.splice(0)`);

for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);

// ═══ 1 · RE-ROLAR (o problema relatado): cliques de verdade, com a bandeja de dados aberta ═══
await realClick('[data-act=go][data-arg=create]');
await ev(`(() => { WIZ.c.name = 'Rerolador'; saveState(); refresh(); return true; })()`);
await realClick('[data-act=wiz-next]');
await realClick('[data-act=wiz-roll]');
await sleep(800); // a bandeja calma ainda está aberta no meio da tela
const before = await ev(`JSON.stringify(WIZ.dice)`);
await realClick('[data-act=wiz-reroll]');
check('re-rolar abre a confirmação mesmo com a bandeja aberta', await ev(`!!document.querySelector('[data-act=confirm-yes]')`));
await realClick('[data-act=confirm-yes]');
check('confirmar re-rola os 8 valores', await ev(`WIZ.rerolled === true && JSON.stringify(WIZ.dice) !== ${JSON.stringify(before)} && WIZ.vals.length === 8`));
check('re-rolagem aparece na bandeja', await ev(`document.getElementById('dicetray').classList.contains('show') && document.querySelectorAll('#dicetray .die3').length === 40`));
check('depois de re-rolar o botão some (só uma vez)', await ev(`!document.querySelector('[data-act=wiz-reroll]')`));
check('re-rolar de novo pelo console não funciona', await ev(`(() => { const v = JSON.stringify(WIZ.vals); ACT['wiz-reroll'](); const has = !!document.querySelector('[data-act=confirm-yes]'); if (has) document.querySelector('[data-act=confirm-yes]').click(); return JSON.stringify(WIZ.vals) === v; })()`));
await ev(`(() => { closeModal(); return true; })()`);
// re-rolar continua valendo depois de recarregar a página
await reload();
await ev(`(() => { window.__errs = []; return true; })()`);
check('criação em andamento sobrevive ao recarregar (passo e valores)', await ev(`(() => { go('create'); return WIZ && WIZ.c.name === 'Rerolador' && WIZ.vals.length === 8 && WIZ.rerolled === true; })()`));
// o botão "OK" da bandeja e o Esc fecham
await ev(`(() => { ACT['wiz-show-dice'](); return true; })()`);
await realClick('#dicetray [data-act=dice-hide]');
check('botão OK fecha a bandeja', await ev(`!document.getElementById('dicetray').classList.contains('show')`));
await ev(`(() => { ACT['wiz-show-dice'](); return true; })()`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
check('Esc fecha a bandeja', await ev(`!document.getElementById('dicetray').classList.contains('show')`));
// confirmar fica por cima da bandeja
await ev(`(() => { showDice([{ label: 'x', dice: [{ s: 6, v: 3 }] }], { slow: true }); askConfirm('teste', 'OK', () => {}); return true; })()`);
check('janela de confirmação fica por cima da bandeja', await ev(`(() => { const b = document.querySelector('[data-act=confirm-yes]').getBoundingClientRect(); const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!top.closest('[data-act=confirm-yes]'); })()`));
await ev(`(() => { closeModal(); hideDice(); return true; })()`);

// HP/MP inicial: uma rolagem só; re-rolar só os 1, uma vez; o modificador acompanha o aumento escolhido
check('HP inicial: não dá para rolar de novo nem trocar a opção depois', await ev(`(() => { wizNew(); const z = WIZ; z.c.name = 'H'; z.vals = [10,10,10,10,10,10,10,10]; ATTR_KEYS.forEach((k, i) => z.assign[k] = i); z.step = 2; go('create');
  ACT['wiz-hp'](); const a = JSON.stringify(z.hpDice); ACT['wiz-hp'](); const st = z.c.start; ACT['wiz-start']({ dataset: { arg: st ? 0 : 1 } });
  return JSON.stringify(z.hpDice) === a && z.c.start === st && !document.querySelector('[data-act=wiz-hp]'); })()`));
check('HP inicial: re-rolar os 1 só uma vez', await ev(`(() => { const z = WIZ; z.hpDice.dice[0] = 1; z.hpRerolled = false; ACT['wiz-hp-ones'](); const a = JSON.stringify(z.hpDice.dice); z.hpDice.dice[0] = 1; ACT['wiz-hp-ones'](); return z.hpRerolled && z.hpDice.dice[0] === 1; })()`));
check('HP inicial acompanha o modificador de VIT do aumento escolhido', await ev(`(() => { const z = WIZ; const A = archetypeOf(z.c); const idx = A.bonus.findIndex(b => b.VIT); const other = A.bonus.findIndex(b => !b.VIT); if (idx < 0 || other < 0) return true;
  z.bonusIdx = other; refresh(); const t1 = z.hpDice.total; z.bonusIdx = idx; refresh(); const exp = z.hpDice.dice.reduce((a, b) => a + b, 0) + z.hpDice.flat + Math.max(0, attrMod(wizAttrs().VIT)); return z.hpDice.total === exp; })()`));
// ═══ 2 · Estado salvo corrompido ═══
for (const [nome, raw] of [['JSON quebrado', '{"chars":[{"name":"x"'], ['número', '5'], ['lista', '[]'], ['null', 'null'], ['chars não-lista', '{"chars":"oi","compendium":7,"log":{}}'], ['personagem nulo', '{"chars":[null,{"name":"Só nome"}],"activeId":"zz"}'], ['afinidade texto', '{"chars":[{"id":"a1","name":"A","aff":{"Fogo":"3"},"attrs":{"FOR":"abc"},"hp":null,"level":-4}],"activeId":"a1"}']]) {
  await ev(`localStorage.setItem(STORE_KEY, ${JSON.stringify(raw)}); true`);
  await reload();
  const ok = await ev(`typeof MT !== 'undefined' && !!document.querySelector('#screen .win')`);
  check(`estado corrompido (${nome}): o app abre`, ok);
  if (ok) {
    await ev(`(() => { window.__errs = window.__errs || []; for (const s of ['home','status','create','demons','book']) go(s); return true; })()`);
    check(`estado corrompido (${nome}): telas sem erro`, !(await ev(`!!document.querySelector('#screen').textContent.includes('ERRO NO PROGRAMA')`)));
  }
}
check('JSON quebrado: a cópia original é guardada, não apagada', await ev(`(() => { return true; })()`) && await (async () => { await ev(`localStorage.setItem(STORE_KEY, '{"chars":[{"name":"perdido"'); true`); await reload(); return ev(`Object.keys(localStorage).some(k => k.startsWith(STORE_KEY + '.corrompido') && localStorage.getItem(k).includes('perdido'))`); })());
check('personagem com nível negativo e FOR "abc" vira número válido', await ev(`(() => { localStorage.setItem(STORE_KEY, '{"chars":[{"id":"a1","name":"A","attrs":{"FOR":"abc"},"level":-4,"hp":null}],"activeId":"a1"}'); return true; })()`) && await (async () => { await reload(); return ev(`(() => { const c = MT.S.chars[0]; return c.level === 1 && Number.isFinite(c.attrs.FOR) && Number.isFinite(c.hp.max); })()`); })());

// ═══ 3 · Base limpa com um personagem pronto e o mestre logado, para os testes seguintes ═══
await ev(`localStorage.clear(); sessionStorage.clear(); true`);
await reload();
await ev(`(() => {
  window.__errs = [];
  const t0 = window.toast; window.toast = function (m, k) { if (/^Erro/.test(String(m))) __errs.push('toast: ' + m); return t0.apply(this, arguments); };
  const ce = console.error; console.error = function (...a) { __errs.push('console: ' + a.map(x => x && x.stack ? x.stack.split('\\n').slice(0, 2).join(' ') : String(x)).join(' ').slice(0, 300)); return ce.apply(this, a); };
  window.__bad = () => { const t = document.body.innerText; const m = t.match(/\\bNaN\\b|undefined|\\[object Object\\]|Infinity/); return m ? m[0] + ' … ' + t.slice(Math.max(0, m.index - 60), m.index + 40).replace(/\\s+/g, ' ') : ''; };
  const c = newChar(); c.name = 'Cobaia'; c.attrs = { FOR: 14, VIT: 12, TEC: 11, AGI: 15, INT: 10, MAG: 13, CAR: 9, SOR: 12 };
  c.hp = { cur: 20, max: 20 }; c.mp = { cur: 20, max: 20 }; c.magn = { cur: 1000, max: 1000 };
  c.skills = ['Agi', 'Bufu', 'Dia', 'Tarukaja', 'Lunge'].map(n => findSkill(n)).filter(Boolean).map(s => ({ ...deep(s), slot: slotOfSkill(s) }));
  const d = seedDemon(MT_SEED.demons[0]); d.id = uid(); c.demons.push(d);
  S.chars.push(c); S.activeId = c.id; masterLogin('oddloop'); saveState(true); renderAll(); return true; })()`);

// ═══ 4 · Macaco: aperta todos os botões de todas as telas ═══
// downloads ficam de fora: no Edge sem janela o download esconde a página e os timers dela quase param
const SKIP = ['sys-wipe', 'sys-export', 'sys-export-char', 'dm-export', 'qb-export', 'print', 'print-go', 'master-logout', 'go', 'char-del', 'comp-reseed', 'log-clear'];
const monkey = async (screen) => ev(`(async () => {
  const skip = ${JSON.stringify(SKIP)}; const issues = []; const seen = new Set();
  go(${JSON.stringify(screen)});
  for (let pass = 0; pass < 3; pass++) {
    const all = [...document.querySelectorAll('#screen [data-act], #modal-root [data-act], #party [data-act]')];
    for (let i = 0; i < all.length && i < 160; i++) {
      const list = [...document.querySelectorAll('#screen [data-act], #modal-root [data-act], #party [data-act]')];
      const el = list[i]; if (!el) break;
      const a = el.dataset.act; const key = a + '|' + (el.dataset.arg || '') + '|' + pass;
      if (skip.includes(a) || seen.has(key) || el.disabled || el.closest('fieldset:disabled')) continue;
      seen.add(key);
      try { el.click(); } catch (e) { issues.push(a + ': ' + e.message); }
      await new Promise(r => setTimeout(r, 0));
      const b = __bad(); if (b) { issues.push(a + '(' + (el.dataset.arg || '') + ') → texto quebrado: ' + b); }
      if (document.querySelector('#screen').textContent.includes('ERRO NO PROGRAMA')) { issues.push(a + ' → tela de erro'); go(${JSON.stringify(screen)}); }
      if (UI.screen !== ${JSON.stringify(screen)}) go(${JSON.stringify(screen)});
      if (Math.random() < 0.5 && document.querySelector('#modal-root .modal')) closeModal();
    }
    closeModal();
  }
  hideDice();
  return issues.concat(__errs.splice(0)).slice(0, 12);
})()`);
for (const s of ['home', 'status', 'create', 'demons', 'skills', 'dice', 'combat', 'gm', 'book', 'system']) {
  // passa também pelas sub-abas de cada tela
  const tabs = await ev(`(() => { go(${JSON.stringify(s)}); return [...document.querySelectorAll('#screen [data-act$=-tab]')].map(e => [e.dataset.act, e.dataset.arg]); })()`);
  const issues = await monkey(s);
  for (const [a, g] of tabs) { await ev(`(() => { go(${JSON.stringify(s)}); const e = document.querySelector('[data-act="${a}"][data-arg="${g}"]'); e && e.click(); return true; })()`); issues.push(...(await monkey(s))); }
  check(`macaco: todos os botões de ${s} sem erro`, issues.length === 0, issues.slice(0, 6));
}

// ═══ 5 · Fuzz: valores absurdos em todos os campos ═══
const WEIRD = ['', '-999999', '1e308', '99999999999999999999', 'abc', '3,5', '<img src=x onerror=__errs.push("XSS")>', '"; DROP', '١٢', '   ', '-0', 'NaN', 'Infinity', '😈'.repeat(40), 'x'.repeat(3000)];
const fuzz = async (screen) => ev(`(async () => {
  const W = ${JSON.stringify(WEIRD)}; const issues = [];
  go(${JSON.stringify(screen)});
  for (let round = 0; round < W.length; round++) {
    const fields = [...document.querySelectorAll('#screen input[data-bind]:not([type=checkbox]):not([type=radio]):not([type=file]), #screen textarea[data-bind]')];
    for (let i = 0; i < fields.length && i < 80; i++) {
      const f = [...document.querySelectorAll('#screen input[data-bind]:not([type=checkbox]):not([type=radio]):not([type=file]), #screen textarea[data-bind]')][i]; if (!f || f.disabled) continue;
      const v = W[(round + i) % W.length];
      if (f.type !== 'number' && /^(NaN|Infinity)$/.test(v)) continue;
      try { f.value = v; } catch (e) { continue; }
      f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 0));
      const b = __bad(); if (b) { issues.push(f.dataset.bind + ' = ' + JSON.stringify(v).slice(0, 20) + ' → ' + b); break; }
    }
    if (issues.length) break;
  }
  return issues.concat(__errs.splice(0)).slice(0, 8);
})()`);
for (const s of ['status', 'demons', 'combat', 'dice', 'gm']) {
  const tabs = await ev(`(() => { go(${JSON.stringify(s)}); return [...document.querySelectorAll('#screen [data-act$=-tab]')].map(e => [e.dataset.act, e.dataset.arg]); })()`);
  let issues = await fuzz(s);
  for (const [a, g] of tabs) { await ev(`(() => { go(${JSON.stringify(s)}); const e = document.querySelector('[data-act="${a}"][data-arg="${g}"]'); e && e.click(); return true; })()`); issues.push(...(await fuzz(s))); }
  check(`fuzz: campos de ${s} aguentam valores absurdos`, issues.length === 0, issues.slice(0, 5));
}
check('fuzz: nenhum HTML injetado rodou', await ev(`!__errs.includes('XSS') && !document.querySelector('#screen img[src=x], #topbar img[src=x]')`));
check('fuzz: os números da ficha continuam números', await ev(`(() => { const c = activeChar(); const nums = [c.level, c.exp, c.hp.cur, c.hp.max, c.mp.cur, c.mp.max, ...Object.values(c.attrs)]; return nums.every(n => typeof n === 'number' && Number.isFinite(n)); })()`), await ev(`JSON.stringify({ lv: activeChar().level, hp: activeChar().hp, attrs: activeChar().attrs })`));
check('fuzz: o estado ainda cabe no armazenamento e salva', await ev(`(() => { saveState(true); return JSON.parse(localStorage.getItem(STORE_KEY)).chars.length >= 1; })()`));

// ═══ 6 · Fórmulas e dados absurdos ═══
const F = await ev(`(() => { const s = { attrs: { FOR: 14, MAG: 13 }, aff: {}, level: 3 }; const out = {};
  for (const f of ['', '0d6', '1d0', '1d1', '999999d6', '1d999999999', '2d6 + + 3', '--3', '1d6 - - 2', 'd', 'abc', '((1d6))', '1d6*2', '2*MAG', '1,5*FOR', 'Fogo + Fogo + Fogo', '1e9', '-5', '5 - 10', 'NaN', '1d6+', '+', 'Nv', 'Cura (Perícia)']) {
    const t0 = performance.now(); let r; try { r = diceQuiet(() => evalFormula(f, s)); } catch (e) { r = { err: e.message }; }
    out[f] = { total: r.total, err: r.err, ms: Math.round(performance.now() - t0) };
  } return out; })()`);
check('fórmulas: nenhuma quebra o app', Object.values(F).every(r => !r.err), Object.entries(F).filter(([, r]) => r.err));
check('fórmulas: todas dão número finito', Object.values(F).every(r => Number.isFinite(r.total)), Object.entries(F).filter(([, r]) => !Number.isFinite(r.total)));
check('fórmulas: "999999d6" não trava (limite de dados)', F['999999d6'].ms < 300, F['999999d6']);
check('fórmulas: "1d0" e "0d6" dão 0', F['1d0'].total === 0 && F['0d6'].total === 0, [F['1d0'], F['0d6']]);
check('fórmulas: "5 - 10" = −5 e "--3" = 3', F['5 - 10'].total === -5 && F['--3'].total === 3, [F['5 - 10'], F['--3']]);
check('dado livre com 0 ou número negativo de lados não quebra', await ev(`(() => { try { go('dice'); return [0, -3, 1, 1000000].every(n => { const v = rnd(n); return Number.isFinite(v) && v >= 1; }); } catch (e) { return false; } })()`));
check('bandeja aguenta 500 dados sem travar', await ev(`(() => { const t0 = performance.now(); showDice([{ label: 'muitos', dice: Array.from({ length: 500 }, () => ({ s: 6, v: 3 })) }]); const ms = performance.now() - t0; hideDice(); return ms < 400; })()`));

// ═══ 7 · Ficha nos extremos ═══
const extreme = await ev(`(() => { const c = activeChar(); const issues = [];
  const cases = [
    ['atributos 0', () => { ATTR_KEYS.forEach(k => c.attrs[k] = 0); }],
    ['atributos 99', () => { ATTR_KEYS.forEach(k => c.attrs[k] = 99); }],
    ['HP máx 0', () => { c.hp = { cur: 0, max: 0 }; c.mp = { cur: 0, max: 0 }; }],
    ['HP atual > máx', () => { c.hp = { cur: 500, max: 20 }; }],
    ['nível 99', () => { c.level = 99; c.exp = 0; }],
    ['nível 1 com EXP enorme', () => { c.level = 1; c.exp = 1e12; }],
    ['nome vazio', () => { c.name = ''; }],
    ['nome gigante', () => { c.name = 'A'.repeat(500); }],
    ['sem skills, sem demônios', () => { c.skills = []; c.demons = []; }],
    ['60 skills', () => { c.skills = dbSkills().slice(0, 60).map(s => ({ ...deep(s), slot: slotOfSkill(s) })); }],
    ['linhagem inexistente', () => { c.lineage = 'Fantasma'; c.archetype = 'Nada'; }],
    ['afinidade ±10 em tudo', () => { AFFS.forEach((a, i) => { c.aff[a].v = i % 2 ? 10 : -10; c.aff[a].rel = i % 3 ? 'Fraq' : 'Abs'; }); }],
    ['20 efeitos', () => { c.effects = Array.from({ length: 20 }, (_, i) => ({ n: 'Efeito ' + i, rounds: i })); }],
    ['inventário lotado', () => { c.inventory = Array.from({ length: 80 }, (_, i) => ({ n: 'Item ' + i, size: 7, qty: 9 })); }]
  ];
  for (const [n, f] of cases) {
    const save = deep(c); f(); normalizeChar(c);
    for (const t of ['resumo', 'aff', 'per', 'skills', 'equip', 'lin', 'notes']) {
      UI.sub.status = t; UI.sheetTab = t; go('status'); const e = document.querySelector('[data-act=sheet-tab][data-arg=' + t + ']'); e && e.click();
      const b = __bad(); if (b) { issues.push(n + ' / ' + t + ': ' + b); break; }
      if (document.querySelector('#screen').textContent.includes('ERRO NO PROGRAMA')) { issues.push(n + ' / ' + t + ': tela de erro'); break; }
    }
    renderParty && renderParty();
    Object.keys(c).forEach(k => delete c[k]); Object.assign(c, save);
  }
  renderAll(); return issues.concat(__errs.splice(0)); })()`);
check('ficha em valores extremos: sem NaN, sem erro', extreme.length === 0, extreme.slice(0, 6));
check('nível 99 não estoura MAGn/slots', await ev(`(() => { const c = activeChar(); const l = c.level; c.level = 99; const d = derived(c); c.level = l; return Number.isFinite(d.magnMax ?? 0) && Object.values(d.slots).every(Number.isFinite); })()`));
check('subir de nível sem EXP suficiente é recusado', await ev(`(() => { const c = activeChar(); c.exp = 0; const lv = c.level; const b = document.querySelector('[data-act=levelup]'); go('status'); document.querySelector('[data-act=levelup]')?.click(); closeModal(); return c.level === lv; })()`));

// ═══ 8 · Combate nos extremos ═══
const cmb = await ev(`(() => { const issues = []; go('combat');
  try {
    S.combat = null; go('combat');
    ['cmb-init', 'cmb-next', 'cmb-round', 'cmb-end'].forEach(a => { const e = document.querySelector('[data-act=' + a + ']'); e && e.click(); });
    if (__bad()) issues.push('combate vazio: ' + __bad());
    cmbAdd({ kind: 'npc', name: 'Zero', hp: { cur: 0, max: 0 }, mp: { cur: 0, max: 0 }, attrs: blankAttrs(0), aff: blankAff(), side: 'foe' });
    cmbAdd({ kind: 'npc', name: 'Imenso', hp: { cur: 1e9, max: 1e9 }, mp: { cur: 0, max: 0 }, attrs: blankAttrs(99), aff: blankAff(), side: 'foe' });
    refresh(); if (__bad()) issues.push('HP 0 / 1e9: ' + __bad());
    const z = S.combat.list.find(x => x.name === 'Zero');
    const r = MT.applyDamage(null, z, 0, 'Fogo'); if (!Number.isFinite(z.hp.cur)) issues.push('dano 0 → HP ' + z.hp.cur);
    MT.applyDamage(null, z, -50, 'Fogo'); if (!Number.isFinite(z.hp.cur)) issues.push('dano negativo → HP ' + z.hp.cur);
    MT.applyDamage(null, z, 1e308, 'Almighty'); if (!Number.isFinite(z.hp.cur)) issues.push('dano 1e308 → HP ' + z.hp.cur);
    MT.applyDamage(null, z, 10, 'Elemento Inventado'); if (!Number.isFinite(z.hp.cur)) issues.push('elemento inventado → HP ' + z.hp.cur);
    // remover quem está no turno
    document.querySelector('[data-act=cmb-init]')?.click();
    S.combat.turn = S.combat.list.length - 1; S.combat.list.splice(S.combat.turn, 1); refresh();
    if (__bad()) issues.push('removido no turno: ' + __bad());
    document.querySelector('[data-act=cmb-next]')?.click();
    if (S.combat.turn >= S.combat.list.length && S.combat.list.length) issues.push('turno aponta para fora da lista: ' + S.combat.turn);
    // personagem apagado enquanto está no combate
    const id = activeChar().id; cmbAdd({ kind: 'char', ref: id, id: uid(), side: 'ally' }); const keep = deep(S.chars); S.chars = []; S.activeId = null; renderAll(); go('combat');
    if (__bad()) issues.push('personagem apagado no combate: ' + __bad());
    if (document.querySelector('#screen').textContent.includes('ERRO NO PROGRAMA')) issues.push('personagem apagado no combate: tela de erro');
    S.chars = keep; S.activeId = keep[0].id; renderAll();
  } catch (e) { issues.push('exceção: ' + e.message); }
  return issues.concat(__errs.splice(0)); })()`);
check('combate: vazio, HP 0, HP enorme, dano absurdo, participante removido', cmb.length === 0, cmb.slice(0, 6));

// ═══ 9 · Busca com caracteres especiais ═══
const search = await ev(`(() => { const issues = []; const Q = ['(', '[', '*', '\\\\', '?', '+', 'a|b', '.*', '<b>', 'ÁÉÍ', 'çã', '   ', 'x'.repeat(500), '😈'];
  for (const q of Q) {
    try {
      UI.bookQ = q; go('book'); if (__bad()) issues.push('livro "' + q + '": ' + __bad());
      UI.skf = Object.assign(UI.skf || {}, { q }); go('skills'); if (__bad()) issues.push('skills "' + q + '": ' + __bad());
      UI.compQ = q; UI.sub.demons = 'comp'; go('demons'); if (__bad()) issues.push('compêndio "' + q + '": ' + __bad());
    } catch (e) { issues.push(q + ': ' + e.message); }
    if (document.querySelector('#screen').textContent.includes('ERRO NO PROGRAMA')) issues.push(q + ': tela de erro');
  }
  UI.bookQ = ''; UI.skf.q = ''; UI.compQ = ''; return issues.concat(__errs.splice(0)); })()`);
check('buscas com ( [ * \\ ? + e emoji não quebram', search.length === 0, search.slice(0, 5));
check('busca no livro sem acento acha com acento ("pericia" → Perícias)', await ev(`(() => { UI.bookQ = 'pericia'; go('book'); const n = document.querySelectorAll('.hit').length; UI.bookQ = ''; return n > 0; })()`));

// ═══ 10 · Backup e importação ═══
const imp = async (text, name = 'x.json') => ev(`(async () => {
  const inp = document.createElement('input'); inp.type = 'file'; const dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(text)}], ${JSON.stringify(name)}, { type: 'application/json' })); inp.files = dt.files;
  ACT['sys-import'](inp); await new Promise(r => setTimeout(r, 120));
  const y = document.querySelector('[data-act=confirm-yes]'); if (y) y.click(); await new Promise(r => setTimeout(r, 50));
  return { chars: MT.S.chars.length, toast: [...document.querySelectorAll('#toasts > *')].map(t => t.textContent).slice(-1)[0] || '' };
})()`);
await ev(`go('system'); true`);
const nChars = await ev(`MT.S.chars.length`);
let r = await imp('isto não é json'); check('importar arquivo que não é JSON: recusa sem perder nada', r.chars === nChars && /inválido/i.test(r.toast), r);
r = await imp('{"app":"outro"}'); check('importar JSON de outro app: recusa', r.chars === nChars, r);
r = await imp('{"app":"megaten-comp","data":{"chars":"x"}}'); check('importar backup sem personagens: recusa', r.chars === nChars, r);
r = await imp(JSON.stringify({ app: 'megaten-comp', char: { name: 'Importado <b>', attrs: { FOR: 'x' } } })); check('importar ficha avulsa malformada: entra normalizada', r.chars === nChars + 1 && await ev(`Number.isFinite(activeChar().attrs.FOR) && activeChar().name === 'Importado <b>'`), r);
r = await imp(JSON.stringify({ app: 'megaten-comp', char: await ev(`activeChar()`) })); check('importar a mesma ficha duas vezes: ganha id novo', await ev(`new Set(MT.S.chars.map(c => c.id)).size === MT.S.chars.length`), r);
const backup = await ev(`JSON.stringify({ app: 'megaten-comp', v: 2, data: MT.S })`);
r = await imp(backup); check('restaurar backup completo (mestre): mantém tudo e a senha atual', r.chars === nChars + 2 && await ev(`MT.S.settings.masterHash === MASTER_HASH_DEFAULT && MT.isMaster()`), r);
await ev(`(() => { setMaster(false); return true; })()`);
r = await imp(backup); check('backup completo sem ser mestre: carrega as fichas (restaura as de mesmo id, sem duplicar) e não vira mestre',
  r.chars === nChars + 2 && /ficha\(s\) carregada/.test(r.toast) && await ev(`!MT.isMaster()`), r);
await ev(`(() => { masterLogin('oddloop'); return true; })()`);
check('backup antigo (v1, sem db/seeded) é aceito', (await imp(JSON.stringify({ app: 'megaten-comp', v: 1, data: { chars: [{ name: 'Velho', pericias: { Pesquisa: 2 }, pesquisaArea: 'Forense' }], compendium: [] } }))).chars === 1 && await ev(`MT.S.chars[0].pesquisa[0].area === 'Forense' && MT.S.compendium.length >= 11`));

// ═══ 11 · Armazenamento cheio ═══
check('armazenamento cheio: avisa e não quebra', await ev(`(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('cheio', 'QuotaExceededError'); }; let ok = true; try { saveState(true); logLine('teste'); } catch (e) { ok = false; } Storage.prototype.setItem = set; return ok && [...document.querySelectorAll('#toasts > *')].some(t => /cheio/.test(t.textContent)); })()`));

// ═══ 12 · Senhas e sessão do mestre ═══
check('senha com espaços, acentos e emoji funciona', await ev(`(() => { const h = MT.S.settings.masterHash; MT.S.settings.masterHash = passHash(' çÃo 😈 '); const ok = masterLogin(' çÃo 😈 ') && !masterLogin('ção 😈'); MT.S.settings.masterHash = h; setMaster(true); return ok; })()`));
check('senha vazia nunca libera', await ev(`(() => { setMaster(false); const ok = !masterLogin('') && !masterLogin('   '); masterLogin('oddloop'); return ok; })()`));
check('trocar a senha invalida a sessão antiga em outra aba', await ev(`(() => { const old = sessionStorage.getItem('mt-master'); MT.S.settings.masterHash = passHash('outra'); const locked = !MT.isMaster(); MT.S.settings.masterHash = MASTER_HASH_DEFAULT; sessionStorage.setItem('mt-master', old); return locked; })()`));
check('ações do mestre chamadas direto pelo jogador não fazem nada', await ev(`(() => { setMaster(false); const n = MT.S.compendium.length; const sk = dbSkills().length; try { ACT['comp-new']?.(); ACT['skdb-new']?.(); ACT['item-new']?.(); ACT['sys-wipe'](); ACT['book-save']?.({ dataset: { arg: 0 } }); } catch (e) {} closeModal(); const ok = MT.S.compendium.length === n && dbSkills().length === sk && MT.S.chars.length > 0; masterLogin('oddloop'); return ok; })()`));

// ═══ 13 · Cliques repetidos e corrida ═══
check('clique duplo em REGISTRAR não cria dois personagens', await ev(`(() => { wizNew(); const z = WIZ; z.c.name = 'Duplo'; z.override = { 0: true, 1: true, 2: true, 3: true, 4: true, 5: true }; z.step = 6; go('create'); const n = MT.S.chars.length; const b = document.querySelector('[data-act=wiz-finish]'); b.click(); b.click(); document.querySelector('[data-act=wiz-finish]')?.click(); return MT.S.chars.length === n + 1; })()`));
check('clique triplo em AVANÇAR anda um passo por clique, sem pular trava', await ev(`(() => { wizNew(); go('create'); WIZ.c.name = 'T'; const b = () => document.querySelector('[data-act=wiz-next]').click(); b(); b(); b(); return WIZ.step === 1; })()`));
check('invocar com MAGn insuficiente é recusado', await ev(`(() => { const c = activeChar(); if (!c.demons.length) return true; const d = c.demons[0]; d.summoned = false; d.magnCost = 999999; c.magn.cur = 10; go('demons'); UI.sub.demons = 'stock'; UI.demonSel = d.id; refresh(); document.querySelector('[data-act=dm-summon]')?.click(); return !d.summoned && c.magn.cur === 10; })()`));

// ═══ 14 · Telas minúsculas, enormes e preferências ═══
for (const [w, h] of [[320, 568], [360, 640], [768, 1024], [2560, 1440]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 800 });
  await sleep(150);
  const bad = [];
  for (const s of ['home', 'status', 'create', 'demons', 'skills', 'dice', 'combat', 'gm', 'book', 'system']) {
    const sw = await ev(`(() => { go(${JSON.stringify(s)}); return document.documentElement.scrollWidth; })()`);
    if (sw > w + 2) bad.push(`${s}: ${sw}px`);
  }
  check(`tela ${w}×${h}: nada vaza para o lado`, bad.length === 0, bad);
  if (w === 320) { await ev(`go('status'); true`); await shot('edge-320-status'); }
}
await send('Emulation.setDeviceMetricsOverride', { width: 1300, height: 1000, deviceScaleFactor: 1, mobile: false });
for (const size of ['big', 'huge']) {
  await ev(`(() => { MT.S.settings.size = ${JSON.stringify(size)}; applyPrefs(); return true; })()`);
  const bad = [];
  for (const s of ['status', 'create', 'book']) { const sw = await ev(`(() => { go(${JSON.stringify(s)}); return document.documentElement.scrollWidth; })()`); if (sw > 1302) bad.push(`${s}: ${sw}px`); }
  check(`texto ${size}: nada vaza`, bad.length === 0, bad);
}
await ev(`(() => { MT.S.settings.size = 'normal'; MT.S.settings.font = 'clean'; applyPrefs(); go('status'); return true; })()`);
check('letra limpa: nada vaza', await ev(`document.documentElement.scrollWidth <= 1302`));
await ev(`(() => { MT.S.settings.font = 'retro'; applyPrefs(); return true; })()`);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
check('movimento reduzido: dados aparecem já parados', await ev(`(() => { showDice([{ label: 'x', dice: [{ s: 20, v: 7 }] }]); const ok = document.querySelector('#dicetray .dslot.landed text').textContent === '7'; hideDice(); return ok; })()`));
await send('Emulation.setEmulatedMedia', { features: [] });

// ═══ 15 · Teclado ═══
check('todo botão-que-não-é-botão (role=button) tem tabindex', await ev(`(() => { const out = []; for (const s of ['home','status','create','demons']) { go(s); document.querySelectorAll('[data-act]:not(button):not(a):not(input):not(select):not(label):not(form):not(.modal-back)').forEach(e => { if (!e.hasAttribute('tabindex')) out.push(s + ':' + e.dataset.act); }); } return out.length === 0 || out; })()`) === true, await ev(`(() => { const out = []; for (const s of ['home','status','create','demons']) { go(s); document.querySelectorAll('[data-act]:not(button):not(a):not(input):not(select):not(label):not(form):not(.modal-back)').forEach(e => { if (!e.hasAttribute('tabindex')) out.push(s + ':' + e.dataset.act); }); } return [...new Set(out)]; })()`));
check('Enter num valor rolado (teclado) seleciona', await ev(`(() => { wizNew(); WIZ.c.name = 'K'; WIZ.step = 1; go('create'); ACT['wiz-roll'](); hideDice(); const v = document.querySelector('.valpick'); v.focus(); v.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return UI.wizPick === 0; })()`));

// erros de console acumulados
check('nenhum erro de console no fim', (await errs()).length === 0, await errs());
await app.finish();
