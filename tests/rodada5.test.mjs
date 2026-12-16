// Rodada 5: re-rolar os 1 do HP/MP, level up de demônio na tela, contrato acima do nível inicial, exportar/importar
// um demônio, Atma (mantra inicial, AP automático, sorteio da forma), busca do livro e compêndios extras.
//   node build.mjs && node tests/rodada5.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · rodada 5');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); };
  window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);
const master = on => ev(`(() => { ${on ? "sessionStorage.setItem('mt-master', S.settings.masterHash)" : "sessionStorage.removeItem('mt-master')"}; return true; })()`);
await master(true);
await ev(`(() => { const c = newChar(); c.name = 'Tester'; c.level = 5; S.chars.push(c); S.activeId = c.id; go('status'); return true; })()`);

// ── re-rolar os 1 ──
check('re-rolar os 1: só os 1, uma única vez, e o total soma certo', await ev(`(() => {
  __q.push(1, 4); const r = growRoll({ attrs: { VIT: 10 } }, '2d8 + 2', 'Teste'); const a = r.total === 7 && growHasOne(r);
  __q.push(6); const n = growRerollOnes(r); const b = n === 1 && r.total === 12 && !growHasOne(r) && growRerollOnes(r) === 0;
  __q.length = 0; return a && b; })()`));
check('level up do personagem: botão RE-ROLAR OS 1 quando um dado de HP/MP dá 1', await ev(`(() => {
  ACT.levelup(); __q.push(1, 1, 1, 1, 1, 1); runAct(ACT['lv-hp']); __q.length = 0; const btn = document.querySelector('[data-act=lv-ones]'); const t0 = UI.lv.hp.raw;
  const ones = UI.lv.hp.rolls.filter(x => x.v === 1).length;
  __q.push(5, 5, 5, 5, 5, 5, 5, 5); runAct(ACT['lv-ones']); const ok = !!btn && ones > 0 && UI.lv.hp.raw === t0 + 4 * ones && !document.querySelector('[data-act=lv-ones]');
  __q.length = 0; closeModal(); hideDice(); return ok; })()`));
check('a bandeja de dados fica por cima das janelas', await ev(`+getComputedStyle(document.getElementById('dicetray')).zIndex > +getComputedStyle(Object.assign(document.createElement('div'), { className: 'modal-back' })).zIndex || (() => {
  openModal('<p>x</p>'); const z = +getComputedStyle(document.querySelector('.modal-back')).zIndex; closeModal(); return +getComputedStyle(document.getElementById('dicetray')).zIndex > z; })()`));

// ── level up de demônio: HP/MP rolados na tela, sem digitar ──
check('demônio: não confirma sem rolar HP/MP; sem campos para digitar', await ev(`(() => {
  const c = activeChar(); const src = S.compendium.find(x => x.name === 'Pixie'); const d = normalizeDemon(deep(src)); d.id = uid(); d.fromComp = src.id; c.demons.push(d);
  ACT['dm-level']({ dataset: { arg: d.id } }); UI.dlv.random = ['FOR', 'VIT', 'TEC']; UI.dlv.pick = 'AGI'; renderDemonLevel();
  const blocked = document.querySelector('[data-act=dlv-ok]').disabled && !document.getElementById('dlv-hp');
  __q.push(1, 3); runAct(ACT['dlv-hpmp']); const open = !document.querySelector('[data-act=dlv-ok]').disabled;
  const ones = !!document.querySelector('[data-act=dlv-ones]'); __q.length = 0; hideDice();
  const hp0 = d.hp.max; ACT['dlv-ok'](); return blocked && open && ones && d.hp.max === hp0 + UI.dlv.hp + num(d.history.at(-1).hpRetro) && d.level === num(src.level) + 1; })()`));

// ── contrato acima do nível inicial: sobe sozinho ──
check('pedir Prinny no Nv 10: sobe do inicial até 10 com atributos, HP e MP, e valida', await ev(`(() => {
  const c = activeChar(); c.level = 20; c.lineage = 'Star Summoner'; const src = S.compendium.find(x => x.name === 'Prinny'); const lv0 = num(src.lvInit, src.level);
  ACT['dm-from-comp'](); document.getElementById('dmc').value = src.id; document.getElementById('dmc-lv').value = 10; ACT['dm-from-comp-ok']();
  const d = c.demons[c.demons.length - 1]; const sum = o => ATTR_KEYS.reduce((s, k) => s + num(o.attrs[k]), 0);
  const v = validateDemon(d);
  return d.level === 10 && d.history.length === 10 - lv0 && d.history.every(h => h.auto) && sum(d) >= sum(src) + 4 * (10 - lv0) - 1
    && d.hp.max > src.hp.max && !v.some(x => x.s === 'bad') ? true : { lv: d.level, h: d.history.length, v }; })()`));

// ── exportar / importar um demônio ──
check('exportar um demônio e importar em DEMÔNIOS DO USUÁRIO', await ev(`(async () => {
  const c = activeChar(); const d = c.demons[0]; let out = ''; const dl = window.download; window.download = (n, t) => { out = t; };
  ACT['dm-export']({ dataset: { arg: d.id } }); window.download = dl;
  UI.sub.demons = 'stock'; go('demons'); const inp = document.querySelector('input[data-act-change=dm-import]'); if (!inp) return 'sem botão';
  const n0 = c.demons.length; const dt = new DataTransfer(); dt.items.add(new File([out], 'd.json', { type: 'application/json' })); inp.files = dt.files;
  inp.dispatchEvent(new Event('change', { bubbles: true })); for (let i = 0; i < 20 && c.demons.length === n0; i++) await new Promise(r => setTimeout(r, 50));
  const x = c.demons[c.demons.length - 1]; return c.demons.length === n0 + 1 && x.name === d.name && x.id !== d.id; })()`));

// ── Atma Avatar ──
check('criação: Atma escolhe um mantra de tier 1 no lugar da habilidade; a 1ª já vem aprendida', await ev(`(() => {
  wizNew(); WIZ.c.lineage = 'Atma Avatar'; WIZ.step = 5; go('create'); const has = !!document.querySelector('[data-act-change=wiz-mantra]');
  const p0 = wizProblems(5).some(x => /mantra inicial/.test(x)); const m = atmaStartPool()[0];
  ACT['wiz-mantra']({ value: m.id }); const c = WIZ.c; const x = c.mantras[0];
  const ok = has && p0 && x && x.skills[0].paid === x.skills[0].ap && c.skills.some(s => s.name === x.skills[0].name) && !wizProblems(5).length;
  ACT['wiz-mantra']({ value: atmaStartPool()[1].id }); const swap = c.mantras.length === 1 && !c.skills.some(s => s.name === x.skills[0].name && !atmaStartPool()[1].skills.some(k => k.name === s.name));
  return ok && swap; })()`));
check('gerador: Atma sai com um mantra de tier 1', await ev(`(() => { const c = newChar(); c.lineage = 'Atma Avatar'; atmaStartMantra(c, atmaStartPool()[2]); return c.mantras.length === 1 && c.mantras[0].skills[0].paid > 0; })()`));
await ev(`(() => { const c = newChar(); c.name = 'Atma'; c.lineage = 'Atma Avatar'; c.level = 3; S.chars.push(c); S.activeId = c.id; atmaStartMantra(c, atmaStartPool()[0]); UI.sub.status = 'resumo'; go('status'); return 1; })()`);
check('AP no RESUMO: mostra a próxima habilidade; ganhar AP aprende e já põe nos slots', await ev(`(() => {
  const c = activeChar(); const m = c.mantras[0]; const s = m.skills[1]; const inp = document.querySelector('[data-act-change=atma-ap-set]');
  const shows = !!inp && inp.closest('.vt, div')?.textContent.includes(s.name);
  inp.value = s.ap; inp.dispatchEvent(new Event('change', { bubbles: true }));
  const sk = c.skills.find(k => k.name === s.name); return shows && s.paid === s.ap && !!sk && (inSlot(sk) || sk.reserve || sk.dormant); })()`));
check('AP sem mantra fica guardado e entra sozinho quando ganha um mantra', await ev(`(() => {
  const c = activeChar(); const keep = c.mantras; c.mantras = []; c.lin.mantraOn = ''; atmaGainAP(c, 3, 'teste'); const stock = c.res.AP === 3;
  ACT['mantra-take']({ dataset: { arg: atmaStartPool()[3].id } }); const m = c.mantras[0]; const paid = m.skills.reduce((s, k) => s + k.paid, 0);
  c.mantras = keep; c.lin.mantraOn = keep[0].id; return stock && c.res.AP === 0 && paid === 3; })()`));
check('aba LINHAGEM: sem campos de AP; botão renomeado', await ev(`(() => { UI.sub.status = 'lin'; refresh(); const t = document.getElementById('screen').innerHTML;
  return !/data-bind="res.AP"/.test(t) && !/atma-ap-alloc/.test(t) && /SORTEAR ATRIBUTOS DA FORMA/.test(t); })()`));
check('sorteio da forma segue a regra (200 vezes): +2 escolhido, +1 em 2 (pode ser o escolhido), −1 em 4 (nunca o escolhido)', await ev(`(() => {
  const c = activeChar(); let bad = 0, onPick = 0;
  for (let i = 0; i < 200; i++) { c.lin.atmaBase = null; c.atmaDelta = blankAttrs(0); ACT['atma-roll-ok']({ dataset: { arg: 'MAG' } }); const d = c.atmaDelta;
    const neg = ATTR_KEYS.filter(k => d[k] < 0); const sum = ATTR_KEYS.reduce((s, k) => s + d[k], 0);
    if (d.MAG < 2 || neg.length !== 4 || neg.includes('MAG') || sum !== 0 || ATTR_KEYS.some(k => d[k] < -1 || (k !== 'MAG' && d[k] > 1))) bad++; if (d.MAG === 3) onPick++; }
  hideDice(); return bad === 0 && onPick > 0; })()`));
check('o sorteio aparece na bandeja de dados', await ev(`(() => { const c = activeChar(); c.lin.atmaBase = null; c.atmaDelta = blankAttrs(0); refresh();
  document.querySelector('[data-act=atma-roll]').click(); document.querySelector('[data-act=atma-roll-ok][data-arg=FOR]').click();
  const t = document.getElementById('dicetray'); const ok = t.classList.contains('show') && /Forma Atma/.test(t.textContent); hideDice(); return ok; })()`));
await master(false);
check('jogador: depois de sortear uma vez, o botão trava (só o mestre refaz)', await ev(`(() => { refresh(); const b = document.querySelector('[data-act=atma-roll]');
  const before = JSON.stringify(activeChar().atmaDelta); ACT['atma-roll'](); const modal = !!document.querySelector('[data-act=atma-roll-ok]'); closeModal();
  return b.disabled && !modal && JSON.stringify(activeChar().atmaDelta) === before; })()`));
await master(true);
check('pontos de nível ímpar e o nível 10 (reduções somem mesmo com ponto em cima)', await ev(`(() => { const c = activeChar(); c.level = 5;
  const base = c.lin.atmaBase; const down = ATTR_KEYS.find(k => base[k] < 0); const p0 = atmaOddPending(c); c.atmaDelta[down] += 1; const p1 = atmaOddPending(c);
  const before = c.atmaDelta[down]; atmaLv10(c); return p0 === 2 && p1 === 1 && c.atmaDelta[down] === before + 1 && !ATTR_KEYS.some(k => c.lin.atmaBase[k] < 0); })()`));

// ── busca do livro ──
check('busca do livro: palavras em qualquer ordem e sem acento', await ev(`(() => { const a = bqSearch('dano fogo').hits.length, b = bqSearch('fogo dano').hits.length;
  return a > 0 && a === b && bqSearch('pericia').hits.length === bqSearch('Perícia').hits.length && bqSearch('pericia').hits.length > 0; })()`));
check('busca enquanto digita, com trechos e o campo continua com o cursor', await ev(`(async () => { go('book'); const q = document.getElementById('bookq');
  q.value = 'sanidade atma'; q.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 500));
  const f = document.activeElement?.id === 'bookq'; const sn = document.querySelectorAll('.bq-sn').length; return f && sn > 0 && !!document.querySelector('.bq-sn mark'); })()`));
check('tocar num trecho abre o capítulo e marca o lugar', await ev(`(() => { document.querySelector('.bq-sn').click(); return !!document.querySelector('.bookbody .bq-flash'); })()`));
await ev(`(() => { UI.bookQ = ''; return 1; })()`);

// ── compêndios extras ──
check('mestre cria um compêndio extra e um demônio nele', await ev(`(() => { UI.sub.demons = 'comp'; go('demons'); ACT['cx-new']();
  document.getElementById('cx-n').value = 'Campanha X'; ACT['cx-new-ok'](); ACT['comp-new'](); const b = compXBooks()[0]; const d = b.demons[0]; d.name = 'Segredo'; refresh();
  return b.name === 'Campanha X' && b.demons.length === 1 && compVisible().includes(d) && !S.compendium.includes(d) && /Segredo/.test(document.getElementById('comp-items').textContent); })()`));
check('a fusão só usa o extra com a caixa marcada (mestre, na Catedral)', await ev(`(() => { const b = compXBooks()[0]; const d = b.demons[0];
  const off = !fuseComp().includes(d); UI.sub.demons = 'fuse'; refresh(); const box = document.querySelector('[data-act-change=cx-fuse]'); if (!box) return 'sem caixa';
  box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); return off && b.fuse && fuseComp().includes(d); })()`));
check('não vai no HTML dos jogadores', await ev(`!('compX' in packData(false)) && !JSON.stringify(packData(false)).includes('Segredo')`));
let file = await ev(`(() => { let out = ''; const dl = window.download; window.download = (n, t) => { out = t; }; UI.compBook = compXBooks()[0].id; ACT['cx-export'](); window.download = dl; return out; })()`);
check('exporta o compêndio extra', /"compX"/.test(file) && /Segredo/.test(file));
await master(false);
check('jogador: não vê o extra nem a caixa da fusão', await ev(`(() => { refresh(); const d = compXBooks()[0].demons[0];
  return !compVisible().includes(d) && !fuseComp().includes(d) && !document.querySelector('[data-act-change=cx-fuse]'); })()`));
check('jogador: importa o arquivo (fica oculto)', await ev(`(() => { S.compX = []; importCompX(${JSON.stringify(JSON.parse(file))});
  const d = compXAll()[0]; return !!d && !compVisible().includes(d); })()`));
check('jogador: depois de registrar no COMP, o demônio aparece no compêndio dele', await ev(`(() => { const c = activeChar(); if (!c.comp) c.comp = newCompDev(c.name); c.comp.reg = c.comp.reg || [];
  const d = compXAll()[0]; c.comp.reg.push({ id: d.id, lv: d.level }); UI.sub.demons = 'comp'; refresh();
  return compVisible().includes(d) && /Segredo/.test(document.getElementById('comp-items').textContent) && !compXBooks()[0].demons.some(x => x !== d && compVisible().includes(x)); })()`));
check('jogador: não cria nem apaga compêndio extra', await ev(`(() => { const n = compXBooks().length; ACT['cx-new-ok']?.(); UI.compBook = compXBooks()[0].id; ACT['cx-del']();
  return compXBooks().length === n && !document.querySelector('[data-act=confirm-yes]'); })()`));
await master(true);
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
