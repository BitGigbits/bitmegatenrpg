// Celular (390 × 844, toque): comandos à vista, Grimório e Compêndio em lista → ficha, filtro/ordem/rolagem do Compêndio,
// Catedral abrindo pelo toque e o grupo numa fileira que desliza.
//   node build.mjs && node tests/celular.test.mjs
import { openApp } from './lib/app.mjs';

const p = await openApp('COMP · celular', { width: 390, height: 844, mobile: true });
const { ev, check, send, sleep } = p;
await ev(`(() => { S.settings.dice = 'off'; const c = newChar(); c.name = 'Teste'; S.chars.push(c); S.activeId = c.id;
  S.compendium.slice(0, 4).forEach(b => { const x = deep(b); x.id = uid(); delete x.seedName; normalizeDemon(x); x.summoned = true; c.demons.push(x); });
  saveState(true); go('status'); return 1; })()`);
const noSide = async () => ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`);
// toque de verdade (touchStart/touchEnd) no centro de um elemento
const tap = async sel => {
  const r = JSON.parse(await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'null'; el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 }); })()`));
  if (!r) return false;
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }); await sleep(50);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(350); return true;
};

check('modos, programas e busca ficam à vista (grade), sem faixa que rola para o lado', await ev(`(() => { const r = [...document.querySelectorAll('#cmdbar .mode, #cmdbar .cmd')]
  .map(b => b.getBoundingClientRect()); return r.length >= 7 && r.every(b => b.right <= innerWidth && b.left >= 0 && b.width > 60); })()`));
check('abas da ficha legíveis (nenhuma espremida)', await ev(`[...document.querySelectorAll('#screen .tabs .tab')].every(t => t.getBoundingClientRect().width >= 70 && t.scrollWidth <= t.clientWidth + 2)`));
check('nada vaza para o lado no resumo', await noSide());

// Grimório: a lista primeiro; tocar num demônio abre a ficha e "← LISTA" volta
await tap('[data-act=go][data-arg=demons]');
check('Grimório no celular: só a lista, sem a ficha embaixo', await ev(`(() => { const md = document.querySelector('#screen .md'); return !!md && getComputedStyle(md.querySelector('.md-sheet')).display === 'none' && getComputedStyle(md.querySelector('.md-list')).display !== 'none'; })()`));
await tap('#screen .md-list [data-act=dm-sel]');
check('tocar no demônio abre a ficha (a lista some) com botão ← LISTA', await ev(`(() => { const md = document.querySelector('#screen .md'); return md.classList.contains('md-open') && getComputedStyle(md.querySelector('.md-list')).display === 'none' && getComputedStyle(md.querySelector('.md-back')).display !== 'none' && !!md.querySelector('.dsheet'); })()`));
check('ficha do demônio: campos em 2 colunas e bloco STATUS com + EFEITO e buffs', await ev(`(() => { const g = document.querySelector('#screen .dinfo'); const cols = getComputedStyle(g).gridTemplateColumns.split(' ').length; return cols === 2 && !!document.querySelector('#screen .dstatus [data-act=fx-add]') && document.querySelectorAll('#screen .dstatus .buffs select').length === 4; })()`));
check('nada vaza para o lado na ficha do demônio', await noSide());
await tap('#screen .md-back');
check('← LISTA volta para a lista', await ev(`!document.querySelector('#screen .md').classList.contains('md-open')`));

// Compêndio: busca, raça, ordem e rolagem própria
await tap('[data-act=dm-tab][data-arg=comp]');
check('Compêndio: lista com rolagem própria (não cresce sem fim)', await ev(`(() => { const b = document.getElementById('comp-items'); const cs = getComputedStyle(b); return cs.overflowY === 'auto' && parseFloat(cs.maxHeight) > 0 && parseFloat(cs.maxHeight) <= innerHeight; })()`));
check('Compêndio: busca enquanto digita filtra sem perder o foco', await ev(`(() => { const i = document.querySelector('#screen input[data-act-input=comp-q]'); i.focus(); i.value = 'yama'; i.dispatchEvent(new Event('input', { bubbles: true }));
  const names = [...document.querySelectorAll('#comp-items [data-act=comp-sel]')].map(e => e.textContent); return names.length === 1 && /Yama/.test(names[0]) && document.activeElement === i; })()`));
check('Compêndio: filtro por raça e ordem por nível', await ev(`(() => { UI.compQ = ''; const r = document.querySelector('#screen select[data-act-change=comp-race]'); r.value = 'Bit'; r.dispatchEvent(new Event('change', { bubbles: true }));
  const bits = [...document.querySelectorAll('#comp-items [data-act=comp-sel]')].map(e => S.compendium.find(d => d.id === e.dataset.arg)); const onlyBit = bits.length > 0 && bits.every(d => d.sub === 'Bit');
  UI.compRace = ''; const s = document.querySelector('#screen select[data-act-change=comp-sort]'); s.value = 'lvd'; s.dispatchEvent(new Event('change', { bubbles: true }));
  const lv = [...document.querySelectorAll('#comp-items [data-act=comp-sel]')].map(e => S.compendium.find(d => d.id === e.dataset.arg).level); const desc = lv.every((v, i) => !i || lv[i - 1] >= v);
  UI.compSort = 'sub'; refresh(); return onlyBit && desc && lv.length === S.compendium.length; })()`));
await tap('#comp-items [data-act=comp-sel]');
check('Compêndio: tocar abre a ficha com ← LISTA DO COMPÊNDIO', await ev(`(() => { const md = document.querySelector('#screen .md'); return md.classList.contains('md-open') && /COMPÊNDIO/.test(md.querySelector('.md-back').textContent); })()`));

// Catedral pelo toque
await tap('[data-act=dm-tab][data-arg=fuse]');
check('Catedral das Sombras abre pelo toque', await ev(`UI.sub.demons === 'fuse' && !!document.querySelector('#screen .cathedral .cat-chamber') && !/ERRO NO PROGRAMA/.test(document.getElementById('screen').textContent)`));
check('Catedral no celular: sem animação nem sombra pesada, Mido ao lado da fala', await ev(`(() => { const t = document.querySelector('.cat-tube img'); const m = document.querySelector('.cat-mido img'); return (!t || getComputedStyle(t).animationName === 'none') && (!m || m.getBoundingClientRect().height <= 160); })()`));
check('nada vaza para o lado na Catedral', await noSide());

// grupo
check('grupo: uma fileira que desliza para o lado, sem os espaços vazios', await ev(`(() => { const p = document.getElementById('party'); const cs = getComputedStyle(p); const empties = [...p.querySelectorAll('.slot.empty')].every(s => getComputedStyle(s).display === 'none'); return cs.display === 'flex' && cs.overflowX === 'auto' && empties; })()`));

// aparelho sem personagem (como o celular de um jogador na 1ª vez): a Catedral explica em vez de parecer que nada abriu
await ev(`(() => { UI.__chars = S.chars; S.chars = []; S.activeId = null; go('home'); return 1; })()`);
await tap('[data-act=go][data-arg=demons]'); await tap('#screen [data-act=dm-tab][data-arg=fuse], #screen [data-arg=fuse]');
check('sem personagem: tocar na Catedral mostra o aviso dela (criar ou restaurar backup)', await ev(`(() => { const t = document.getElementById('screen').textContent;
  return /CATEDRAL DAS SOMBRAS/.test(t) && /nenhum personagem salvo/.test(t) && !/SEM DADOS/.test(t); })()`));
await ev(`(() => { S.chars = UI.__chars; S.activeId = S.chars[0].id; saveState(true); return 1; })()`);
await p.finish();
