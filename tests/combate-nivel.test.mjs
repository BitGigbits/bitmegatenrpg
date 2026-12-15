// Combate: pessoinha com 1 criatura, alvos numerados, pesquisa na lista, entrar num nível escolhido
// (pergunta ao mestre; cópia escondida do compêndio fora da fusão; NPC sobe ou só na luta) e a faixa de iniciativa.
//   node build.mjs && node tests/combate-nivel.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · combate: nível, nomes e iniciativa');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
const master = on => ev(`(() => { ${on ? "sessionStorage.setItem('mt-master', S.settings.masterHash)" : "sessionStorage.removeItem('mt-master')"}; return true; })()`);
await master(true);
await ev(`(() => { ACT['gf-test-add'](); const c = newChar(); c.name = 'Herói'; S.chars.push(c); S.activeId = c.id; S.combat = null; cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  UI.sub.sim = 'lutar'; go('sim'); return true; })()`);
// escolhe na lista e adiciona (com nível opcional)
const add = (match, side, lv) => ev(`(() => { const sel = document.getElementById('cmb-pick'); const o = [...sel.options].find(x => x.value.startsWith(${JSON.stringify(match)}) || x.textContent.startsWith(${JSON.stringify(match)}));
  if (!o) return 'sem opção'; sel.value = o.value; const r = document.querySelector('input[name=cside][value=${side}]'); r.checked = true;
  document.getElementById('cmb-lv').value = ${JSON.stringify(lv ?? '')}; document.querySelector('[data-act=cmb-add]').click(); return true; })()`);

await add('Pixie ·', 'foe');
check('a pessoinha aparece mesmo com 1 criatura do tipo', await ev(`document.querySelectorAll('.bt-count .bt-p').length === 1`));
await add('Pixie ·', 'foe');
check('alvos iguais ganham número: Pixie 1, Pixie 2', await ev(`(() => { const st = cmbState(); const h = st.list.find(x => x.side === 'ally');
  ACT['cmb-act']({ dataset: { arg: h.id } }); const t = [...document.querySelectorAll('#ca-t option')].map(o => o.textContent); closeModal();
  return t.includes('Pixie 1') && t.includes('Pixie 2'); })()`), await ev(`[...cmbState().list].map(x => cmbName(x))`));

check('pesquisa por raça filtra a lista', await ev(`(() => { const q = document.getElementById('cmb-q'); q.value = 'fairy'; q.dispatchEvent(new Event('input', { bubbles: true }));
  const vis = [...document.getElementById('cmb-pick').options].filter(o => !o.hidden); const ok = vis.length > 0 && vis.every(o => /fairy/i.test(o.textContent));
  q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); return ok; })()`));

const lv0 = await ev(`num(S.compendium.find(x => x.name === 'Troll').level)`);
await add('Troll ·', 'foe', lv0 + 3);
check('mestre: nível acima abre a pergunta da ficha', await ev(`/também deve ir para a ficha do NPC/.test(document.getElementById('modal-root').textContent)`));
await ev(`(() => { document.querySelector('[data-act=cmb-lv-no]').click(); return 1; })()`);
check('NÃO: só o combatente sobe (compêndio igual)', await ev(`(() => { const st = cmbState(); const t = st.list.filter(x => x.name === 'Troll').at(-1);
  return !!t && num(t.level) === ${lv0 + 3} && num(S.compendium.find(x => x.name === 'Troll').level) === ${lv0} && t.hp.max > S.compendium.find(x => x.name === 'Troll').hp.max; })()`));
await add('Troll ·', 'foe', lv0 + 3);
await ev(`(() => { document.querySelector('[data-act=cmb-lv-yes]').click(); return 1; })()`);
check('SIM: cópia escondida no compêndio, oficial intacto', await ev(`(() => { const cp = S.compendium.find(x => x.copyOf && x.name.startsWith('Troll'));
  const of = S.compendium.find(x => x.name === 'Troll'); return !!cp && cp.hidden && num(cp.level) === ${lv0 + 3} && cp.lvInit === cp.level && num(of.level) === ${lv0}; })()`));
check('a cópia não entra em fusão', await ev(`!fuseComp().some(x => x.copyOf) && fuseComp().length === S.compendium.length - S.compendium.filter(x => x.copyOf).length`));
await master(false);
check('jogador não vê a cópia escondida na lista', await ev(`(() => { refresh(); return ![...document.getElementById('cmb-pick').options].some(o => /cópia do mestre/.test(o.textContent)); })()`));
await master(true);

await ev(`(() => { const n = newChar(); n.name = 'Capanga'; n.npc = true; n.level = 2; S.chars.push(n); refresh(); return 1; })()`);
await add('char:', 'foe', 5).catch(() => 0);
await ev(`(() => { const sel = document.getElementById('cmb-pick'); sel.value = 'char:' + S.chars.find(x => x.name === 'Capanga').id; document.getElementById('cmb-lv').value = 5;
  document.querySelector('input[name=cside][value=foe]').checked = true; document.querySelector('[data-act=cmb-add]').click(); return 1; })()`);
await ev(`(() => { document.querySelector('[data-act=cmb-lv-no]')?.click(); return 1; })()`);
check('NPC, NÃO: entra no Nv 5 só na luta; a ficha fica no 2', await ev(`(() => { const n = S.chars.find(x => x.name === 'Capanga');
  const t = cmbState().list.find(x => x.fromChar === n.id); return !!t && t.level === 5 && n.level === 2; })()`));
await ev(`(() => { const sel = document.getElementById('cmb-pick'); sel.value = 'char:' + S.chars.find(x => x.name === 'Capanga').id; document.getElementById('cmb-lv').value = 4;
  document.querySelector('[data-act=cmb-add]').click(); document.querySelector('[data-act=cmb-lv-yes]').click(); return 1; })()`);
check('NPC, SIM: a ficha sobe para o Nv 4 (sem gastar EXP) e entra ligada a ela', await ev(`(() => { const n = S.chars.find(x => x.name === 'Capanga');
  return n.level === 4 && n.history.filter(h => h.auto).length === 2 && cmbState().list.some(x => x.kind === 'char' && x.ref === n.id); })()`));

check('faixa de iniciativa: um token por combatente, a vez marcada', await ev(`(() => { ACT['cmb-init'](); hideDice?.(); const st = cmbState();
  const li = document.querySelectorAll('.bt-init li'); const on = document.querySelectorAll('.bt-init li.on');
  const a = li.length === st.list.length && on.length === 1 && [...li].indexOf(on[0]) === st.turn;
  ACT['cmb-next'](); const on2 = document.querySelector('.bt-init li.on'); return a && [...document.querySelectorAll('.bt-init li')].indexOf(on2) === cmbState().turn; })()`));
check('a faixa tem altura limitada e rola sozinha', await ev(`(() => { const b = document.querySelector('.bt-init'); const sc = document.querySelector('.bt-scene');
  return b.getBoundingClientRect().height < sc.getBoundingClientRect().height && getComputedStyle(b).overflowY === 'auto'; })()`));
check('a iniciativa não muda a ordem dos painéis da party', await ev(`(() => { const st = cmbState(); const al = () => btAllies(st).map(x => x.id).join();
  const before = st.list.filter(x => x.side === 'ally').sort((p, q) => p.seq - q.seq).map(x => x.id).join();
  st.list.filter(x => x.side === 'ally').forEach((x, i) => { x.init = i * 5; }); st.list.sort((p, q) => num(q.init) - num(p.init)); refresh();
  const shown = [...document.querySelectorAll('.bt-pan:not(.empty) .bt-nm, .bt-pan:not(.empty) b')].length;
  return al() === before && shown > 0; })()`));
check('token só na faixa; a imagem no resto (sem token, a imagem)', await ev(`(() => { const st = cmbState(); const x = st.list.find(y => y.kind !== 'char');
  const o = cmbStats(x).o; const oi = o.img, ot = o.token; o.img = 'data:image/png;base64,IMG'; o.token = 'data:image/png;base64,TOK';
  const r1 = btImg(x).endsWith('IMG') && btTok(x).endsWith('TOK'); o.token = '';
  const r2 = btTok(x).endsWith('IMG'); o.img = oi; o.token = ot; return r1 && r2; })()`));
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
