// Fase 2: Relatório de Personagem (botão RELATÓRIO da ficha). Só os casos de borda da tela nova:
// ficha em branco, nível 1 e 30, referência guardada por linhagem/nível, NOVA REFERÊNCIA, nada vaza para S.chars, alertas de equilíbrio.
//   node build.mjs && node tests/relatorio.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · relatório');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Vazio'; c.lineage = 'Thenian'; c.level = 1; S.chars.push(c); S.activeId = c.id; saveState();
  UI.screen = 'status'; refresh(); return true; })()`);
const modal = `document.getElementById('modal-root').textContent`;

check('botão RELATÓRIO ao lado do VALIDAR na ficha', await ev(`!!document.querySelector('[data-act="report"]')`));
check('ficha em branco (nível 1, sem skill nem arma): abre com as 4 seções, 11 pré-montados e o ataque desarmado', await ev(`(() => {
  const n = S.chars.length, id = S.activeId; const t0 = performance.now(); ACT.report(); window.__t1 = performance.now() - t0; const t = ${modal};
  window.__m1 = t.slice(0, 600);
  return /1 · COMPARAÇÃO/.test(t) && /2 · MATEMÁTICA DE COMBATE/.test(t) && /3 · ESTRATÉGIA E TÁTICA/.test(t) && /4 · ROTEIRO DE PROGRESSÃO/.test(t)
    && /referência: 11 pré-montado/.test(t) && /Desarmado/.test(t) && UI.repBase['Thenian|1'].length === 11 && S.chars.length === n && S.activeId === id
    && !/NaN|undefined|Infinity/.test(t); })()`), await ev('window.__m1'));
check('referência guardada: reabrir não gera de novo (mesmo objeto); NOVA REFERÊNCIA gera outra', await ev(`(() => {
  const a = UI.repBase['Thenian|1']; ACT.report(); const same = UI.repBase['Thenian|1'] === a; ACT['report-redo'](); closeModal();
  return same && UI.repBase['Thenian|1'] !== a && UI.repBase['Thenian|1'].length === 11; })()`));
check('nível 30 (teto): sem "Nível 31" no roteiro, perícias e skills futuras não passam do 30, sem NaN', await ev(`(() => {
  const c = activeChar(); c.level = 30; const t0 = performance.now(); ACT.report(); window.__t30 = Math.round(performance.now() - t0); const t = ${modal}; closeModal();
  window.__m30 = t.match(/4 · ROTEIRO[\\s\\S]{0,500}/)?.[0];
  return !/Nível 31|Nv 3[1-9]|nível 3[2-9]/.test(t) && !/NaN|undefined/.test(t) && UI.repBase['Thenian|30'].length === 11
    && UI.repBase['Thenian|30'].every((x, i) => x.hp > UI.repBase['Thenian|1'][i].hp * 3 && x.soma > UI.repBase['Thenian|1'][i].soma + 40); })()`),
  `${await ev('window.__t30')} ms · ${await ev('window.__m30')}`);
check('números da ficha: Agi (Fogo +3) gera o aviso do ponto ímpar e a skill aparece com custo e usos', await ev(`(() => {
  const c = activeChar(); c.level = 5; c.aff.Fogo.v = 3; c.mp.max = c.mp.cur = 10; const s = findSkill('Agi'); c.skills.push({ ...deep(s), slot: 'A' });
  ACT.report(); const t = ${modal}; closeModal(); window.__m5 = t.match(/2 · MATEMÁTICA[\\s\\S]{0,700}/)?.[0];
  const k = skillCost(c, s).mp; return /Agi/.test(t) && /Fogo \\+3: o ponto ímpar não reduz custo/.test(t) && t.includes(k + ' MP (' + Math.floor(10 / k) + '×)'); })()`),
  await ev('window.__m5'));
check('Star Summoner: nota da linhagem e chave de referência própria', await ev(`(() => { const c = activeChar(); c.lineage = 'Star Summoner'; normalizeChar(c);
  ACT.report(); const t = ${modal}; closeModal(); return /Star Summoner:/.test(t) && !!UI.repBase['Star Summoner|5']; })()`));
check('alerta de equilíbrio: ficha muito acima da curva é marcada', await ev(`(() => { const c = activeChar(); ATTR_KEYS.forEach(k => { c.attrs[k] = 45; });
  c.hp.max = c.hp.cur = 900; c.mp.max = c.mp.cur = 900; ACT.report(); const t = ${modal}; closeModal(); return /EQUILÍBRIO/.test(t) && /Acima da curva em \\d+ de 15/.test(t); })()`));
check('skills dadas por vantagem (Magia Hereditária) entram no combate; dano nunca abaixo de 1', await ev(`(() => { const c = activeChar();
  c.skills.push({ ...deep(findSkill('Zio')), slot: 'A', vant: 'Magia Hereditária' }); c.attrs.FOR = 2; ACT.report(); const t = ${modal}; closeModal();
  const d = repDmg('1d4 + FOR + Impacto', c, derived(c).attrs); return /Zio/.test(t.match(/2 · MATEMÁTICA[\\s\\S]*?3 · ESTRAT/)?.[0] || '') && d.min === 1 && d.avg === 1 && d.max === 1; })()`));
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
console.log(`  tempo da referência: nível 1 ${Math.round(await ev('window.__t1'))} ms, nível 30 ${await ev('window.__t30')} ms`);
await app.finish();
