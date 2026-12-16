// Rodada 10 (#21 Atma e Tempo de Recarga inclusivo): sono não perde Sanidade, parado 2/h, AP com MAGn = 1 por nível por dia,
// recarga N = usada na rodada R, volta na R + N (Él 2, Gazer Bolt 3) nas rodadas reais do combate.
//   node build.mjs && node tests/rodada10.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · rodada 10');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Fera'; c.lineage = 'Atma Avatar'; c.level = 3; normalizeChar(c); c.res.SAN = 100; c.magn = { cur: 1000, max: 1000 };
  S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);

check('livro: recarga inclusiva com os 3 exemplos, sono sem perda, parado 2/h, teto de AP e Él com recarga 2', await ev(`(() => { const t = MT_BOOK.text;
  return /usou na Rodada 1 → disponível de novo na Rodada 2/.test(t) && /indisponível na Rodada 2 → disponível na Rodada 3/.test(t)
    && /indisponível nas Rodadas 2 e 3 → disponível na Rodada 4/.test(t) && !/incluindo horas de sono/.test(t) && /dormindo não se perde Sanidade/.test(t)
    && /parado \\(acordado, descansando ou ocioso\\)[^\\n]*2 por hora/.test(t) && /no máximo 1 AP por nível de Atma/.test(t)
    && /Él com 2 rodadas de recarga \\(usou na Rodada 1, volta na Rodada 3\\)/.test(t) && !/não poderá ser usada na rodada 2, apenas na rodada 3/.test(t); })()`));
check('AP com MAGn: nível 3 compra 3 por dia; a 4ª é recusada; NOVO DIA libera', await ev(`(() => { const c = activeChar(); const m0 = c.magn.cur;
  for (let i = 0; i < 4; i++) ACT['atma-magn-ap'](); const a = c.lin.apDay, spent = m0 - c.magn.cur; ACT['atma-new-day'](); const b = c.lin.apDay; ACT['atma-magn-ap']();
  return a === 3 && spent === 300 && b === 0 && c.lin.apDay === 1; })()`));
const time = (h, m) => `(() => { document.getElementById('atma-h').value = ${h}; document.getElementById('atma-mode').value = '${m}'; ACT['atma-time'](); return [activeChar().lin.sanClock, activeChar().res.SAN]; })()`;
await ev(`(() => { UI.screen = 'status'; UI.sub.status = 'lin'; refresh(); return true; })()`);
check('passar tempo: 20 h ativo sem perda; 8 h dormindo passam de 24 sem perder; 2 h ativo −10; 4 h parado −8', await ev(`(() => { const r = [];
  r.push(${time(20, 'ativo')}); r.push(${time(8, 'sono')}); r.push(${time(2, 'ativo')}); r.push(${time(4, 'parado')}); window.__t = r;
  return JSON.stringify(r) === '[[20,100],[28,100],[30,90],[32,82]]'; })()`), await ev('window.__t'));
check('devorar zera o relógio das 24 h', await ev(`(() => { const c = activeChar(); ACT['atma-devour'](); ACT['dv-ok'](); return c.lin.sanClock === 0; })()`));
check('recarga no combate: Él (2) usado na rodada 1 volta na 3; Gazer Bolt (3) volta na 4', await ev(`(() => { const c = activeChar(); c.res.EL = 5;
  cmbAdd({ kind: 'char', ref: c.id, side: 'ally' }); const st = cmbState(); const r0 = st.round; c.lin.elCd = 0; c.lin.boltCd = 0;
  const okEl = elSpend(c, 1, 'teste'); c.lin.boltCd = 3; const seen = [];
  for (let i = 1; i <= 3; i++) { ACT['cmb-round'](); seen.push([st.round - r0 + 1, num(c.lin.elCd) === 0, num(c.lin.boltCd) === 0]); }
  window.__cd = seen; return okEl && JSON.stringify(seen) === '[[2,false,false],[3,true,false],[4,true,true]]'; })()`), await ev('window.__cd'));
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
