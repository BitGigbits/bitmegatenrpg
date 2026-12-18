// Roteiro de interface (crítica de UI de 2026-12-17), 1º lote: menu ⋯ Ações da ficha (1), sub-abas sublinhadas (2),
// piso da letra pixelada (3), HP/MP grandes com dano/cura rápido (4), MENU como painel do grupo (10) e letra do Livro (11).
//   node build.mjs && node tests/interface.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · interface');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Viajante'; c.level = 5; c.hp.cur = c.hp.max = 60; c.mp.cur = c.mp.max = 40;
  S.chars.push(c); S.activeId = c.id; saveState(); go('status', 'resumo'); return true; })()`);

// 1 e 2 · abas e menu de ações
check('ações da ficha ficam num menu fechado, não na fileira de abas', await ev(`(() => { const m = document.querySelector('#screen .tabs details.actmenu');
  return !!m && !m.open && !document.querySelector('#screen .tabs > [data-act=validate]') && m.querySelectorAll('.actpop [data-act]').length === 4; })()`));
check('menu abre e fecha ao clicar fora', await ev(`(() => { const m = document.querySelector('#screen .actmenu'); m.querySelector('summary').click(); const opened = m.open;
  document.querySelector('#screen .vitals').click(); return opened && !m.open; })()`));
check('escolher uma ação fecha o menu e roda a ação', await ev(`(() => { const m = document.querySelector('#screen .actmenu'); m.open = true;
  m.querySelector('[data-act=report]').click(); const t = document.getElementById('modal-root').textContent; closeModal(); return !m.open && /RELATÓRIO/.test(t); })()`));
check('sub-aba usa VT323 e sublinhado (não caixa alta pixelada)', await ev(`(() => { const t = document.querySelector('#screen .tab.on'); const cs = getComputedStyle(t);
  return !/PS2P/.test(cs.fontFamily) && parseFloat(cs.borderBottomWidth) >= 3 && t.textContent.trim() === 'Resumo'; })()`));

// 3 · piso da letra pixelada
check('nenhum texto da ficha em Press Start 2P abaixo de 11px', await ev(`(() => { const bad = [...document.querySelectorAll('#comp *')].filter(e => e.offsetParent
  && /PS2P/.test(getComputedStyle(e).fontFamily) && parseFloat(getComputedStyle(e).fontSize) < 11 && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  window.__bad = bad.slice(0, 5).map(e => e.tagName + '.' + e.className + '<' + e.parentElement.className + '> ' + e.textContent.trim().slice(0, 20) + ' ' + getComputedStyle(e).fontSize); return bad.length === 0; })()`), await ev('window.__bad'));

// 4 · HP/MP grandes
check('HP e MP aparecem como número grande, sem campo de edição', await ev(`(() => { const v = document.querySelector('#screen .vt.hp.vbig');
  return v.querySelector('.vnum .cur').textContent === '60' && !v.querySelector('[data-bind="hp.cur"]') && !!document.querySelector('#screen .vt.mp.vbig .vnum'); })()`));
check('dano rápido: "12" + − Dano tira 12 e registra no log', await ev(`(() => { const v = document.querySelector('#screen .vt.hp.vbig'); v.querySelector('.vq input').value = '12';
  v.querySelector('[data-act=vit-q][data-arg="hp|-1"]').click(); const c = activeChar();
  return c.hp.cur === 48 && document.querySelector('#screen .vt.hp .vnum .cur').textContent === '48' && /HP 60 → 48/.test(S.log.at(-1).h); })()`));
check('Enter com "+20" cura, mas não passa do máximo', await ev(`(() => { const f = document.querySelector('#screen .vt.hp .vq'); f.querySelector('input').value = '+20';
  f.requestSubmit(); return activeChar().hp.cur === 60; })()`));
check('Enter sem sinal tira (dano); HP pode ficar negativo e aciona as regras de queda', await ev(`(() => { const f = document.querySelector('#screen .vt.hp .vq');
  f.querySelector('input').value = '70'; f.requestSubmit(); const c = activeChar(); return c.hp.cur === -10 && document.querySelector('#screen .vt.hp .vnum').classList.contains('zero'); })()`));
check('MP não fica abaixo de 0; valor vazio não muda nada', await ev(`(() => { const v = () => document.querySelector('#screen .vt.mp.vbig'); v().querySelector('.vq input').value = '99';
  v().querySelector('[data-act=vit-q][data-arg="mp|-1"]').click(); const a = activeChar().mp.cur; v().querySelector('.vq input').value = '';
  v().querySelector('[data-act=vit-q][data-arg="mp|1"]').click(); return a === 0 && activeChar().mp.cur === 0; })()`));
check('✎ mostra os campos de antes (atual e máximo) e ✔ volta ao número grande', await ev(`(() => { const c = activeChar(); c.hp.cur = 60; refresh();
  document.querySelector('#screen .vt.hp [data-act=vit-edit]').click(); const inp = document.querySelector('#screen [data-bind="hp.max"]');
  const ok1 = !!inp && !!document.querySelector('#screen [data-bind="hp.cur"]'); document.querySelector('#screen .vt.hp [data-act=vit-edit]').click();
  return ok1 && !document.querySelector('#screen [data-bind="hp.max"]') && UI.vitEdit === null; })()`));

// 10 · MENU = painel do grupo
check('MENU sem a lista PROGRAMAS; cada personagem com barras de HP e MP', await ev(`(() => { go('home'); const s = document.getElementById('screen');
  return !/PROGRAMAS/.test(s.textContent) && !!s.querySelector('.home-party .home-row .hr-bars .gb.hp') && !!s.querySelector('.home-row .gb.mp')
    && !!s.querySelector('[data-act=go][data-arg=inicio]') && !!s.querySelector('[data-act=go][data-arg=gerador]'); })()`));
check('MENU sem personagens mostra o convite para o roteiro', await ev(`(() => { const keep = S.chars; S.chars = []; S.activeId = null; go('home');
  const ok = /Nenhum usuário registrado/.test(document.getElementById('screen').textContent); S.chars = keep; S.activeId = keep[0].id; go('home'); return ok; })()`));

// 11 · Livro
check('Livro: texto corrido em serifada e linha de até ~70 caracteres', await ev(`(() => { go('book'); const b = document.querySelector('#screen .bookbody'); const cs = getComputedStyle(b);
  return /Georgia/.test(cs.fontFamily) && cs.maxWidth.endsWith('px') && parseFloat(cs.maxWidth) <= 72 * parseFloat(cs.fontSize); })()`));

// ═══ 2º lote: A (modos), C (busca e glossário), 9 (grupo sem VAZIO) ═══
const q = s => `document.querySelector(${JSON.stringify(s)})`;
check('SESSÃO: ficha trava a montagem e deixa livre o que muda jogando', await ev(`(() => { go('status', 'resumo'); ACT.mode({ dataset: { arg: 'sessao' } });
  const attr = ${q('#screen [data-bind="attrs.FOR"]')}, exp = ${q('#screen [data-bind="exp"]')}, macca = ${q('#screen [data-bind="macca"]')};
  const buff = ${q('#screen [data-bind^="buffs."]')}, name = ${q('#screen [data-bind="name"]')};
  const steppers = [...document.querySelectorAll('#screen .stepper .st')].filter(b => b.offsetParent).length;
  return S.settings.mode === 'sessao' && attr.disabled && name.disabled && !exp.disabled && !macca.disabled && (!buff || !buff.disabled) && steppers === 0
    && !!${q('#screen .sesbar')} && !${q('#screen [data-act=vit-edit]')}.offsetParent && !!${q('#screen .vt.hp .vq')}.offsetParent; })()`));
check('SESSÃO: dano rápido e rolagem continuam funcionando', await ev(`(() => { const c = activeChar(); c.hp.cur = 60; refresh();
  const v = ${q('#screen .vt.hp.vbig')}; v.querySelector('.vq input').value = '5'; v.querySelector('[data-arg="hp|-1"]').click();
  return activeChar().hp.cur === 55 && !!${q('#screen [data-act=roll-attr]')}.offsetParent; })()`));
check('SESSÃO: aba Skills esconde adicionar/remover skill', await ev(`(() => { go('status', 'skills');
  return [...document.querySelectorAll('#screen [data-act=skill-browse], #screen [data-act=skill-custom], #screen [data-act=skill-del]')].every(b => !b.offsetParent); })()`));
check('"Editar no PREPARO" fica na ficha, agora editável', await ev(`(() => { go('status', 'resumo'); ${q('#screen .sesbar [data-act=mode]')}.click();
  return S.settings.mode === 'preparo' && UI.screen === 'status' && !${q('#screen [data-bind="attrs.FOR"]')}.disabled && !${q('#screen .sesbar')}; })()`));
check('trocar para um modo sem a tela atual abre o 1º programa dele', await ev(`(() => { ACT.mode({ dataset: { arg: 'consulta' } }); return UI.screen === 'skills'; })()`));
check('ir a uma tela de outro modo troca o modo sozinho', await ev(`(() => { go('home'); const a = S.settings.mode; go('sim'); return a === 'preparo' && S.settings.mode === 'sessao'; })()`));
check('COMPÊNDIO na CONSULTA abre o Grimório na aba do compêndio', await ev(`(() => { ACT.mode({ dataset: { arg: 'consulta' } });
  ${q('#cmdbar [data-arg="demons|comp"]')}.click(); return UI.screen === 'demons' && UI.sub.demons === 'comp' && S.settings.mode === 'consulta'
    && ${q('#cmdbar [data-arg="demons|comp"]')}.classList.contains('on'); })()`));
check('SESSÃO no Grimório: Desfazer contrato some', await ev(`(() => { const c = activeChar(); const d = newDemon({ name: 'Pixie', level: 3 }); c.demons.push(d);
  go('demons', 'stock'); ACT.mode({ dataset: { arg: 'sessao' } }); ACT['dm-sel']({ dataset: { arg: d.id } });
  const del = [...document.querySelectorAll('#screen [data-act=dm-del]')]; return del.length > 0 && del.every(b => !b.offsetParent); })()`));

check('Ctrl+K abre a busca; "quei" traz o efeito Queimadura antes das skills', await ev(`(() => { closeModal();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); const inp = document.getElementById('bx-q');
  inp.value = 'quei'; inp.dispatchEvent(new Event('input', { bubbles: true })); const h = [...document.querySelectorAll('#bx-res .bx-g h3')].map(x => x.textContent);
  return !!inp && h[0] === 'Efeitos de status' && h.includes('Skills') && h.at(-1) === 'Livro de regras'; })()`));
check('busca: ↓ e Enter abrem o resultado escolhido', await ev(`(() => { const inp = document.getElementById('bx-q'); inp.value = 'pixie';
  inp.dispatchEvent(new Event('input', { bubbles: true })); const first = document.querySelector('#bx-res .bx-it').dataset.arg;
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return /^demon\\|/.test(first) && UI.screen === 'demons' && UI.sub.demons === 'comp'
    && UI.compSel === first.split('|')[1] && !document.querySelector('.modal-back'); })()`));
check('busca: "/" abre fora de campos; skill abre o cartão com o texto', await ev(`(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
  const inp = document.getElementById('bx-q'); inp.value = 'agilao'; inp.dispatchEvent(new Event('input', { bubbles: true }));
  document.querySelector('#bx-res [data-arg^="skill|"]').click(); const t = document.getElementById('modal-root').textContent; closeModal(); return /Agilao/.test(t) && /Ver no banco/.test(t); })()`));
check('glossário: Queimadura num texto de skill é clicável e explica o efeito', await ev(`(() => { UI.skf = { q: 'Agi', cat: '', ic: '', tier: '' }; go('skills', 'db');
  const g = document.querySelector('#screen .gl[data-gl="Queimadura"]'); g.click(); const p = document.getElementById('glpop');
  const ok = !!p && /Nervos/.test(p.textContent) && /Abrir no livro/.test(p.textContent); document.body.click(); return ok && !document.getElementById('glpop'); })()`));
check('glossário: TdC abre um trecho do livro', await ev(`(() => { const box = document.createElement('div'); box.innerHTML = hl('Custa 6 MP e TdC 0.');
  document.getElementById('screen').appendChild(box); box.querySelector('.gl[data-gl="TdC"]').click(); const p = document.getElementById('glpop');
  const ok = !!p && p.textContent.length > 40; document.querySelector('#glpop [data-act=gl-book]').click(); return ok && UI.screen === 'book' && UI.bookQ === 'TdC'; })()`));

check('grupo: sem espaços VAZIO; um atalho "Adicionar ao grupo" no lugar', await ev(`(() => { renderParty(); const p = document.getElementById('party');
  return !/VAZIO/.test(p.textContent) && p.querySelectorAll('.slot.add').length === (lineageOf(activeChar()).demons ? 1 : 0); })()`));
check('grupo sem personagem: atalho para criar', await ev(`(() => { const keep = S.chars, id = S.activeId; S.chars = []; S.activeId = null; renderParty();
  const ok = !!document.querySelector('#party .slot.add[data-arg=create]'); S.chars = keep; S.activeId = id; renderParty(); return ok; })()`));

// ═══ 3º lote: 6 (cores), 7 (destrutivo longe), 8 (contas escondidas), F (afinidades SMT), H (resposta visual) ═══
check('CONSULTA a partir dos demônios do usuário abre o compêndio', await ev(`(() => { go('demons', 'stock'); ACT.mode({ dataset: { arg: 'consulta' } });
  return UI.screen === 'demons' && UI.sub.demons === 'comp'; })()`));
check('6 · mestre em violeta, números da ficha em branco', await ev(`(() => { setMaster(true); ACT.mode({ dataset: { arg: 'preparo' } }); go('status', 'resumo');
  const lock = getComputedStyle(document.querySelector('.lockchip.on')).color, num = getComputedStyle(document.querySelector('#screen .coef td.num')).color;
  go('skills', 'db'); const ed = document.querySelector('#screen [data-act=skdb-edit]'); setMaster(false); refresh();
  return lock === 'rgb(210, 168, 255)' && num === 'rgb(255, 255, 255)' && ed.classList.contains('mst') && !ed.classList.contains('ylw'); })()`));
check('7 · Desfazer contrato fica no fim do menu ⋯ Ações, longe do INVOCAR', await ev(`(() => { const c = activeChar(); const d = c.demons[0];
  ACT.mode({ dataset: { arg: 'preparo' } }); go('demons', 'stock'); ACT['dm-sel']({ dataset: { arg: d.id } });
  const m = document.querySelector('#screen .dacts details.actmenu'); const del = m && m.querySelector('.actpop [data-act=dm-del]');
  return !!del && !m.open && !del.checkVisibility() && del.previousElementSibling.matches('hr.actsep') && del === m.querySelector('.actpop').lastElementChild; })()`));
check('8 · contas dos coeficientes escondidas; VER CONTAS mostra', await ev(`(() => { go('status', 'resumo'); const f = () => document.querySelector('#screen .coef .fml');
  const hid = getComputedStyle(f()).display === 'none'; document.querySelector('#screen [data-act=fml-toggle]').click(); const shown = getComputedStyle(f()).display !== 'none';
  document.querySelector('#screen [data-act=fml-toggle]').click(); return hid && shown && !!document.querySelector('#screen .coef [data-bind="bonus.def"]'); })()`));
check('F · linha de afinidades: 14 elementos, Fraqueza vira Fr; clicar abre a aba', await ev(`(() => { const c = activeChar(); c.aff.Fogo.rel = 'Fraq'; c.aff.Fogo.v = -2; refresh();
  const row = document.querySelector('#screen .smt-aff'); const fogo = [...row.querySelectorAll('.smt-c')].find(x => /^Fogo/.test(x.title));
  const ok = row.querySelectorAll('.smt-c').length === 14 && fogo.classList.contains('r-Fraq') && fogo.querySelector('b').textContent === 'Fr' && /−2|-2/.test(fogo.textContent);
  row.click(); const tab = UI.sub.status === 'aff'; go('status', 'resumo'); return ok && tab; })()`));
check('H · dano rápido faz o número saltar e a barra animar', await ev(`(() => { const c = activeChar(); c.hp.cur = 60; c.hp.max = 60; refresh();
  const v = () => document.querySelector('#screen .vt.hp.vbig'); v().querySelector('.vq input').value = '9'; v().querySelector('[data-arg="hp|-1"]').click();
  const pop = v().querySelector('.dmgpop.dn'); const bar = v().querySelector('.bar > b');
  return !!pop && pop.textContent === '−9' && /width/.test(bar.style.transition) && !!document.querySelector('#party .dmgpop.dn'); })()`));
check('H · HP chegando a 0 pisca a caixa', await ev(`(() => { const v = () => document.querySelector('#screen .vt.hp.vbig'); v().querySelector('.vq input').value = '51';
  v().querySelector('[data-arg="hp|-1"]').click(); return activeChar().hp.cur === 0 && v().classList.contains('ko'); })()`));
check('H · crítico nos dados fora da luta mostra o letreiro (se houver a imagem)', await ev(`(() => { document.getElementById('letreiro')?.remove();
  showDice([{ label: 'Teste', dice: [{ s: 50, v: 50 }], total: 50, crit: true }]); const has = !!btTagImg('crit');
  return has ? !!document.querySelector('#letreiro.lt-crit img.lt-img') : !document.getElementById('letreiro'); })()`));

// ═══ luta: caveira em quem caiu, só o contorno pisca, tudo cabe numa tela ═══
await ev(`(() => { const c = activeChar(); S.combat = null; UI.sub.sim = 'lutar'; go('sim'); cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  ['Pixie', 'Pixie', 'Pixie', 'Jack Frost'].forEach(n => cmbAdd({ kind: 'npc', side: 'foe', name: n, level: 3, hp: { cur: 20, max: 20 }, mp: { cur: 0, max: 0 },
    attrs: blankAttrs(10), aff: blankAff(), skills: [] })); refresh(); return true; })()`);
check('3 inimigos iguais: a caveira vai na pessoinha de quem caiu, não no sprite do grupo', await ev(`(() => { const st = cmbState();
  const px = st.list.filter(x => /Pixie/.test(cmbName(x))); applyDamage(null, px[1], 999, 'Fogo'); refresh(); if (!btTagImg('death')) return true;
  const pd = [...document.querySelectorAll('.bt-pdeath')];
  return pd.length === 1 && pd[0].closest('.bt-pw').querySelector('.bt-p').dataset.arg === px[1].id && !document.querySelector('.bt-spr .t-death'); })()`));
check('inimigo sozinho do tipo: a caveira fica no sprite dele', await ev(`(() => { const st = cmbState(); const j = st.list.find(x => /Jack/.test(cmbName(x)));
  applyDamage(null, j, 999, 'Fogo'); refresh(); if (!btTagImg('death')) return true;
  return [...document.querySelectorAll('.bt-spr .t-death')].length === 1 && !document.querySelector('.bt-pdeath'); })()`));
check('quem ataca / é atingido: sem quadrado em volta, o contorno da imagem é que pisca', await ev(`(() => { const st = cmbState(); const me = st.list.find(x => x.side === 'ally');
  const foe = st.list.find(x => x.side === 'foe' && cmbStats(x).hp.cur > 0); btFxStart(foe, me); applyDamage(null, me, 1, 'Fogo'); refresh();
  const pan = document.querySelector('.bt-pan.flash'); const img = pan.querySelector('.bt-pic img');
  return getComputedStyle(pan).boxShadow === 'none' && getComputedStyle(pan, '::after').content === 'none' && getComputedStyle(img).animationName === 'btOutline'; })()`));
check('rolagem na luta: faixa baixa; cenário, dados, mensagem e grupo cabem numa tela', await ev(`(() => {
  showDice([{ label: 'Ataque', dice: [{ s: 50, v: 33 }], total: 33 }, { label: 'Dano', dice: [{ s: 8, v: 5 }, { s: 8, v: 7 }], total: 12 }]);
  const t = document.querySelector('#bt-dicedock .dicetray.docked'); const bt = document.querySelector('.bt').getBoundingClientRect().height;
  const ok = !!t && t.getBoundingClientRect().height <= 96 && bt <= innerHeight; hideDice(); S.combat = null; return ok; })()`));

check('aba Demônios: zerar o HP de um invocado põe a caveira em cima do cartão DELE', await ev(`(async () => { const c = activeChar(); c.lineage = 'Devil Summoner';
  c.demons = ['Estruben', 'Turdak', 'Pixie'].map(n => { const d = newDemon({ name: n, level: 3 }); d.hp = { cur: 30, max: 30 }; d.summoned = true; return d; });
  ACT.mode({ dataset: { arg: 'preparo' } }); go('status', 'dm'); renderAll(); if (!btTagImg('death')) return true;
  const d = c.demons[0]; document.getElementById('letreiro')?.remove(); UI.fxDeathAt = 0;
  const inp = document.querySelector(\`#screen [data-scope="demon:\${d.id}"] [data-bind="hp.cur"]\`); inp.value = '0'; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await new Promise(r => setTimeout(r, 50));
  const lt = document.getElementById('letreiro'); const card = document.querySelector(\`#screen [data-scope="demon:\${d.id}"]\`).getBoundingClientRect();
  const r = lt?.getBoundingClientRect(); return !!lt && lt.classList.contains('on-el') && Math.abs(r.top - card.top) < 2 && Math.abs(r.left - card.left) < 2; })()`));

check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
