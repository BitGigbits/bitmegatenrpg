// Rodada "vantagens e ficha": efeitos das vantagens, peso, afinidades negativas, limite de skills, dano de dois elementos,
// foto da forma Atma, zoom nas imagens, folhas de impressão, raça Bit, Redução de Dano, duplicar e esconder demônios.
//   node build.mjs && node tests/vantagens.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · vantagens e ficha');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
const master = on => ev(`(() => { ${on ? "sessionStorage.setItem('mt-master', S.settings.masterHash)" : "sessionStorage.removeItem('mt-master')"}; refresh(); return true; })()`);

// personagem base (Guardião)
await ev(`(() => { const c = newChar(); c.name = 'Teo'; c.archetype = 'Guardião'; c.lineage = 'Atma Avatar'; normalizeChar(c); S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);

// ═══ vantagens: escolha na hora, aplica e desfaz ═══
check('Redirecionar pede a resistência e aplica (relação + afinidade)', await ev(`(() => {
  const c = activeChar(); vantAcquire(c, 'Redirecionar'); const sel = document.querySelector('[data-vch=el]'); if (!sel) return 'sem janela';
  sel.value = 'Gelo'; ACT['vch-ok'](); return c.vantagens.includes('Redirecionar') && c.aff.Gelo.rel === 'Res' && c.aff.Gelo.v === 1 && c.vantFx.Redirecionar.ch.el === 'Gelo'; })()`));
check('tirar a vantagem desfaz o que ela somou', await ev(`(() => { const c = activeChar(); vantRemove(c, 'Redirecionar'); return !c.vantagens.includes('Redirecionar') && c.aff.Gelo.rel === '' && c.aff.Gelo.v === 0 && !c.vantFx.Redirecionar; })()`));
check('peso: não passa de 2 no nível 1', await ev(`(() => { const c = activeChar(); vantAcquire(c, 'Liderança'); vantAcquire(c, 'Iniciativa Superior');
  const v = vantDef('Reação da Proteção'); return vantPeso(c) === 2 && !vantFits(c, v) && vantFits(c, vantDef('Liderança')); })()`));
check('cartão acima do peso fica desabilitado no PERFIL', await ev(`(() => { go('status', 'notes'); const el = document.querySelector('[data-act-change=vant-toggle][data-arg="Reação da Proteção"]'); return !!el && el.disabled; })()`));
check('Barreiras Elementais: 8 Paredes sem slot, custo −2', await ev(`(() => { const c = activeChar(); ['Liderança', 'Iniciativa Superior'].forEach(n => vantRemove(c, n)); vantAcquire(c, 'Barreiras Elementais');
  const w = c.skills.filter(s => s.vant === 'Barreiras Elementais'); return w.length === 8 && w.every(s => s.mp === '8') && !inSlot(w[0]); })()`));
check('Resiliência II: 2 resistências sorteadas, sem afinidade; a redução de dano entra na RD', await ev(`(() => { const c = activeChar(); vantRemove(c, 'Barreiras Elementais'); vantAcquire(c, 'Resiliência II');
  const r = UI.vch?.ch?.rolled; ACT['vch-ok'](); return r.length === 2 && r.every(el => c.aff[el].rel === 'Res' && c.aff[el].v === 0) && derived(c).rd.includes('2'); })()`));

// ═══ criação: peso, negativas, skills ═══
check('criação: negativas com 2 fraquezas é pendência', await ev(`(() => { wizNew(); const a = WIZ.aff; a.weak = [{ el: 'Fogo' }, { el: 'Gelo' }]; a.negPick = ['Fogo', 'Gelo'];
  return wizProblems(4).some(p => /fraqueza/.test(p)); })()`));
check('criação: limite de habilidades da linhagem (1)', await ev(`(() => { const c = WIZ.c; c.lineage = 'Thenian'; c.skills = [{ name: 'Agi' }, { name: 'Bufu' }]; return startSkillsOf(lineageOf(c)) === 1 && wizProblems(5).some(p => /no máximo 1/.test(p)); })()`));
check('criação: vantagem com escolha fica pendente até escolher', await ev(`(() => { const c = WIZ.c; c.archetype = 'Guardião'; c.vantagens = ['Redirecionar']; c.vantFx = {};
  const pend = wizProblems(2).some(p => /Redirecionar/.test(p)); c.vantFx.Redirecionar = { ch: { el: 'Fogo' } }; return pend && !wizProblems(2).some(p => /Redirecionar/.test(p)); })()`));
check('criação: Aproveitando Fraquezas é escolhida no passo 5', await ev(`(() => { const c = WIZ.c; c.archetype = 'Feiticeiro'; c.vantagens = ['Aproveitando Fraquezas']; c.vantFx = {};
  return !wizProblems(2).some(p => /Aproveitando/.test(p)) && wizProblems(4).some(p => /Aproveitando/.test(p)); })()`));
await ev(`(() => { wizNew(); go('status'); return true; })()`);

// ═══ dano de dois elementos ═══
check('dano dividido: metade para cada elemento, cada uma com a relação do alvo', await ev(`(() => {
  const st = cmbState(); st.list = []; const d = newDemon({ name: 'Alvo' }); d.hp = { cur: 100, max: 100 }; d.aff.Terra.rel = 'Fraq'; d.aff.Perfurante.rel = 'Res';
  S.compendium.push(d); const x = { id: 'x1', kind: 'demon', ref: d.id, buffs: {}, effects: [] }; st.list.push(x);
  const s = cmbStats(x); const r = applyDamageEls(null, x, 20, ['Terra', 'Perfurante']); S.compendium = S.compendium.filter(y => y !== d); st.list = [];
  return r.final === 15 + 5 && s.hp.cur === 80 && r.oneMore; })()`));

// ═══ Atma: foto da forma ═══
check('Atma transformado usa a foto e o token da forma', await ev(`(() => { const c = activeChar(); c.portrait = 'data:a'; c.atmaPortrait = 'data:b'; c.token = 'data:t'; c.atmaToken = 'data:u';
  const off = charPic(c) === 'data:a' && charTok(c) === 'data:t'; c.atmaForm = true; const on = charPic(c) === 'data:b' && charTok(c) === 'data:u'; c.atmaForm = false; return off && on; })()`));
check('PERFIL do Atma tem a foto e o token da forma', await ev(`(() => { go('status', 'notes'); return document.querySelectorAll('[data-arg$="|atmaPortrait"]').length > 0 && document.querySelectorAll('[data-arg$="|atmaToken"]').length > 0; })()`));

// ═══ zoom ═══
check('clicar numa foto abre o zoom e fora dela fecha', await ev(`(() => { const im = document.createElement('img'); im.src = MT_ASSETS ? Object.values(MT_ASSETS.portraits)[0] : ''; im.width = 80; document.getElementById('screen').appendChild(im);
  zoomOpen(im.src, 'x'); const open = !!document.querySelector('#zoom img'); document.getElementById('zoom').click(); const closed = !document.getElementById('zoom'); im.remove(); return open && closed; })()`));
check('imagem que é botão não abre zoom', await ev(`(() => { const b = document.createElement('button'); b.setAttribute('data-act', 'x'); const im = document.createElement('img'); b.appendChild(im); return !zoomable(im); })()`));

// ═══ demônios: Bit, Redução de Dano, duplicar, esconder ═══
check('raça Bit e Redução de Dano (era a característica Armadura)', await ev(`(() => { const d = normalizeDemon({ name: 'R', race: 'Outros', sub: 'Bit', traits: [{ n: 'Armadura', d: '3 de redução de dano.' }, { n: 'Ataque', d: 'x' }] });
  return d.race === 'Bit' && d.rd === '3' && d.traits.length === 1 && raceGroupOf('Bit') === 'Bit'; })()`));
await master(true);
check('mestre duplica um demônio do compêndio', await ev(`(() => { const n = S.compendium.length; const src = S.compendium[0]; const el = document.createElement('b'); el.dataset.arg = src.id; ACT['comp-dup'](el);
  const cp = S.compendium[1]; return S.compendium.length === n + 1 && cp.id !== src.id && /cópia/.test(cp.name) && UI.compSel === cp.id; })()`));
check('mestre esconde demônio; jogador não vê', await ev(`(() => { const d = S.compendium[1]; const el = document.createElement('b'); el.dataset.arg = d.id; ACT['comp-hide'](el); return d.hidden && compVisible().includes(d); })()`));
await master(false);
check('jogador: escondido some do compêndio e do contrato', await ev(`(() => { const d = S.compendium[1]; UI.sub.demons = 'comp'; go('demons'); const t = document.getElementById('screen').innerText; return !compVisible().includes(d) && !t.includes(d.name); })()`));
await master(true);
await ev(`(() => { S.compendium.splice(1, 1); saveState(); return true; })()`);
await master(false);

// ═══ impressão ═══
check('folhas de linhagem: cada uma das 8 sai sem erro e com o nome', await ev(`(() => LINEAGES.every(L => { const c = Object.assign(newChar(), { name: '', lineage: L.n }); return printLineageHTML(c, 'blank').includes(L.n); }))()`));
check('folhas de demônios: 3 por página', await ev(`(() => { const c = activeChar(); c.demons = [1, 2, 3, 4].map(i => newDemon({ name: 'D' + i })); const h = printDemonsHTML(c, 'full');
  const box = document.createElement('div'); box.innerHTML = h; c.demons = []; return box.querySelectorAll('.ps-dmpage').length === 2 && box.querySelectorAll('.ps-dmc').length === 4; })()`));

check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
