// Catedral das Sombras (fusão): tabela, nível, preço, herança, acidentes, Elementais, receitas, tela e área do mestre.
//   node build.mjs && node tests/fusao.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · Catedral das Sombras');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
const master = on => ev(`(() => { ${on ? `S.settings.masterHash = MASTER_HASH_DEFAULT; sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT);` : `sessionStorage.removeItem('mt-master');`} refresh(); return true; })()`);
// dado viciado: a próxima rolagem de die(n) devolve o valor da fila (depois volta ao normal)
await ev(`(() => { window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);

await ev(`(() => { const c = newChar(); c.name = 'Fusor'; c.lineage = 'Devil Summoner'; c.archetype = MT_BOOK.archetypes[0].name; c.level = 30; c.macca = 100000;
  c.attrs = { FOR: 14, VIT: 12, TEC: 11, AGI: 15, INT: 10, MAG: 13, CAR: 9, SOR: 12 }; S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);

// ═══ tabela padrão ═══
check('tabela padrão: simétrica, nunca dá um dos ingredientes nem Element/Mitama/Bit', await ev(`(() => { for (const a of FUSE_SUBS) for (const b of FUSE_SUBS) { if (a === b) { if (fuseChart(a, b) !== 'Element') return a; continue; }
  const r = fuseChart(a, b); if (r !== fuseChart(b, a) || r === a || r === b || !FUSE_SUBS.includes(r)) return a + '+' + b + '=' + r; } return true; })()`) === true);
check('tabela padrão: usa várias sub-raças (não junta tudo em poucas)', await ev(`(() => { const s = new Set(); FUSE_SUBS.forEach(a => FUSE_SUBS.forEach(b => { if (a !== b) s.add(fuseChart(a, b)); })); return s.size >= 15; })()`), await ev(`(() => { const s = new Set(); FUSE_SUBS.forEach(a => FUSE_SUBS.forEach(b => { if (a !== b) s.add(fuseChart(a, b)); })); return s.size; })()`));

// ═══ demônios de teste ═══
await master(true);
check('mestre adiciona os demônios de teste (com preço, Elementais marcados) e não duplica', await ev(`(() => { const n0 = S.compendium.length; go('gm', 'fuse'); document.querySelector('[data-act=gf-test-add]').click(); const n1 = S.compendium.length;
  ACT['gf-test-add'](); const t = S.compendium.filter(d => d.test); const el = t.filter(d => d.sub === 'Element');
  return n1 - n0 === FUSE_TEST.length && S.compendium.length === n1 && t.every(d => d.fusePrice === 100 * d.level && d.skills.length >= 3) && el.length === 4 && el.every(d => ELEMENTALS.some(e => e.k === d.elemKey)); })()`));
await master(false);
check('jogador não mexe na tabela nem nos demônios de teste', await ev(`(() => { const n = S.compendium.length; ACT['gf-test-del'](); ACT['gf-cell']({ dataset: { arg: 'Beast|Fairy' }, value: 'Deity' }); return S.compendium.length === n && !(S.db.fusion && S.db.fusion.chart && S.db.fusion.chart['Beast|Fairy']); })()`));

// helpers na página
await ev(`(() => { window.reg = n => S.compendium.find(d => d.name === n); window.own = n => { const c = activeChar(); const d = normalizeDemon(deep(reg(n))); d.id = uid(); d.fromComp = reg(n).id; delete d.fusePrice; delete d.test; c.demons.push(d); return d; };
  window.regIt = (d, lv) => { const c = activeChar(); if (!c.comp.apps.includes('Compêndio de Demônios')) c.comp.apps.push('Compêndio de Demônios'); let r = c.comp.reg.find(x => x.id === d.id); if (!r) c.comp.reg.push(r = { id: d.id, lv: d.level }); if (lv) r.lv = lv; return r; };
  window.pick = (...ds) => { UI.fu = null; const z = fuseState(); z.ings = ds.map(d => { if (S.compendium.includes(d)) { regIt(d); return { src: 'reg', id: d.id }; } return { src: 'party', id: d.id }; }); return z; }; return true; })()`);

// ═══ fusão comum ═══
check('dupla: sub-raça pela tabela e o primeiro demônio dela com nível ≥ média', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Puck'), b = own('Nekomata'); const P = fusePlan([{ src: 'party', d: a }, { src: 'party', d: b }], c);
  const rs = fuseChart('Fairy', 'Beast'); const L = compBySub(rs); const want = L.find(d => d.level >= 4) || L.at(-1);
  return P.kind === 'normal' && P.raceRes === rs && (P.err ? /não há demônio/.test(P.err) && !L.length : P.result === want); })()`), await ev(`(() => { const c = activeChar(); return [fuseChart('Fairy', 'Beast'), compBySub(fuseChart('Fairy', 'Beast')).map(d => d.name + d.level)]; })()`));
check('resultado acima do nível do personagem não funde; o mestre libera', await ev(`(() => { const c = activeChar(); c.level = 1; const a = activeChar().demons[0], b = activeChar().demons[1];
  const list = [{ src: 'party', d: a }, { src: 'party', d: b }]; const P = fusePlan(list, c); const P2 = fusePlan(list, c, { gmOk: true }); c.level = 30;
  return P.result && P.result.level > 1 ? (!P.ok && /acima do seu nível/.test(P.blocked) && P2.ok) : true; })()`));
check('mesma sub-raça vira o Elemental da tabela', await ev(`(() => { const c = activeChar(); const a = own('Puck'), b = own('Brownie'); const P = fusePlan([{ src: 'party', d: a }, { src: 'party', d: b }], c);
  return P.kind === 'elemental' && P.result.sub === 'Element' && elemKeyOf(P.result) === elemOfSub('Fairy'); })()`));
check('Elemental + demônio: mesma sub-raça um degrau acima ou abaixo', await ev(`(() => { const c = activeChar(); const L = compBySub('Fairy'); const e = own(ELEMENTALS[0].n); const x = own(L[0].name);
  const step = elemShift(ELEMENTALS[0].k, 'Fairy'); const P = fusePlan([{ src: 'party', d: e }, { src: 'party', d: x }], c);
  return P.kind === 'shift' && (step > 0 ? P.result === L[1] : !!P.err); })()`));
check('dois Elementais diferentes → Mitama; quatro sem receita não fundem', await ev(`(() => { const c = activeChar(); const e1 = own(ELEMENTALS[1].n), e2 = own(ELEMENTALS[2].n); const a = fusePlan([{ src: 'party', d: e1 }, { src: 'party', d: e2 }], c);
  const q = S.compendium.filter(d => !FUSE_NO.includes(d.sub)).slice(0, 4).map(d => ({ src: 'comp', d })); const t = fusePlan(q, c);
  return a.kind === 'mitama' && /receita especial/.test(t.err) && fusePlan(q.slice(0, 3), c).kind === 'triple'; })()`));

// ═══ receita especial (3 ingredientes) ═══
await master(true);
check('receita especial: mestre cadastra 3 → 1 e a Catedral usa', await ev(`(() => { go('gm', 'fuse'); UI.gfr = { ingr: ['Troll', 'Tengu', 'Naga', ''], result: 'Bishamonten' }; ACT['gf-rec-add']();
  const c = activeChar(); c.demons = []; const ds = ['Troll', 'Tengu', 'Naga'].map(own); const P = fusePlan(ds.map(d => ({ src: 'party', d })), c);
  return S.db.fusion.recipes.length === 1 && P.kind === 'recipe' && P.result.name === 'Bishamonten' && P.ok; })()`));
await master(false);

// ═══ preço do compêndio, herança e FUNDIR ═══
check('registro do COMP: sem preço não entra; preço soma e Macca nunca fica negativa', await ev(`(() => { const c = activeChar(); c.demons = []; const yama = reg('Yama'); const t = reg('Ladon'); regIt(yama); UI.fu = null;
  ACT['fu-add']({ dataset: { arg: 'reg|' + yama.id } }); const noPrice = !fuseState().ings.length;
  const a = own('Harpia'); pick(a, t); const P = fusePlan(fuseIngs(c), c); c.macca = P.price - 1; const n = c.demons.length; const r = fuseDo(c);
  return noPrice && P.price === t.fusePrice && r === null && c.macca === P.price - 1 && c.demons.length === n; })()`));
check('herança: vagas = 1 a cada 3 habilidades dos ingredientes (mín. 1, máx. 4); única fica travada', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Hanuman'), b = own('Andras');
  a.skills[0].unique = true; const list = [{ src: 'party', d: a }, { src: 'party', d: b }]; const n = a.skills.length - 1 + b.skills.length;
  const P = fusePlan(list, c); const pool = fusePool(list, P.result); const lock = pool.find(p => p.k === skBase(a.skills[0]));
  return fuseSlots(list) === Math.min(4, Math.max(1, Math.floor(n / 3))) && lock && lock.locked; })()`));
check('FUNDIR: tira os ingredientes, cria o resultado com a herança marcada e o validador aceita', await ev(`(() => { const c = activeChar(); const [a, b] = c.demons; c.macca = 5000; const z = pick(a, b);
  const list = fuseIngs(c); const P = fusePlan(list, c); if (!P.ok) return 'plano: ' + (P.err || P.blocked);
  const pool = fusePool(list, P.result).filter(p => !p.locked && !p.dup); z.inh = pool.slice(0, fuseSlots(list)).map(p => p.k);
  __q.push(50); const d = fuseDo(c); if (!d) return 'não fundiu';
  const inh = d.skills.filter(s => s.inherited); const v = validateDemon(d);
  return c.demons.length === 1 && c.demons[0] === d && d.fromComp === P.result.id && inh.length === Math.min(z.inh.length || inh.length, fuseSlots(list)) && inh.every(s => !s.unique && !s.learn) && !v.some(x => x.s === 'bad') && c.macca === 5000; })()`), await ev(`validateDemon(activeChar().demons[0])`));
check('herança acima das vagas aparece como erro no validador', await ev(`(() => { const d = activeChar().demons[0]; const n = d.skills.length; for (let i = 0; i < 5; i++) d.skills.push({ ...deep(dbSkills()[i]), inherited: true });
  const bad = validateDemon(d).some(x => x.s === 'bad' && /Herdou/.test(x.t)); d.skills.length = n; return bad; })()`));

// ═══ acidentes ═══
check('acidente 6: sai o certo, sem herança', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Harpia'), b = own('Andras'); const z = pick(a, b); const list = fuseIngs(c); const P = fusePlan(list, c);
  z.inh = fusePool(list, P.result).filter(p => !p.locked && !p.dup).slice(0, 1).map(p => p.k); __q.push(3, 6); const d = fuseDo(c); hideDice();
  return d && d.name === P.result.name && !d.skills.some(s => s.inherited) && d.fusion.acc === 6; })()`));
check('acidente 7–8: demônio aleatório de até 5 níveis, com herança, ignora o limite de nível', await ev(`(() => { const c = activeChar(); c.level = 12; c.demons = []; const a = own('Harpia'), b = own('Andras'); const z = pick(a, b); const list = fuseIngs(c); const P = fusePlan(list, c);
  if (!P.ok) { c.level = 30; return 'plano: ' + (P.err || P.blocked); }
  z.inh = fusePool(list, P.result).filter(p => !p.locked && !p.dup).slice(0, 1).map(p => p.k); __q.push(1, 8); const d = fuseDo(c); hideDice(); c.level = 30;
  return d && Math.abs(d.level - P.result.level) <= 5 && d.fusion.acc === 8 && (d.level <= 12 || d.gmOk === true) && (z.inh.length ? d.skills.some(s => s.inherited) : true); })()`));
check('acidente 4–5: mutação com escolhas; aplicar registra e o validador fecha', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Harpia'), b = own('Andras'); [a, b].forEach(x => AFFS.forEach(k => { x.aff[k].v = Math.min(0, x.aff[k].v); })); pick(a, b); __q.push(2, 4, 1); const d = fuseDo(c); hideDice();
  const modal = /ACIDENTE DE FUSÃO/.test(document.getElementById('modal-root').textContent) && d.fusion.mutPending; const h0 = d.hp.max;
  ACT['fm-ok'](); return modal && !d.fusion.mutPending && d.hp.max > h0 && d.history.at(-1).fusion && !validateDemon(d).some(x => x.s === 'bad'); })()`), await ev(`validateDemon(activeChar().demons[0])`));

// ═══ tela ═══
check('Grimório tem a aba CATEDRAL DAS SOMBRAS com seus demônios, busca no compêndio e fusões possíveis', await ev(`(() => { const c = activeChar(); c.demons = []; own('Puck'); own('Nekomata'); own('Troll'); UI.fu = null; go('demons', 'fuse');
  const s = document.getElementById('screen'); const tab = [...s.querySelectorAll('[data-act=dm-tab]')].some(e => /CATEDRAL/i.test(e.textContent));
  const party = s.querySelectorAll('[data-act=fu-add][data-arg^="party|"]').length === 3; const q = document.getElementById('fu-q'); q.value = 'ladon'; q.dispatchEvent(new Event('input', { bubbles: true }));
  const found = document.querySelectorAll('#fu-comp [data-act=fu-reg-add]').length + document.querySelectorAll('#fu-comp .sel-item.on').length === 1; const recs = s.querySelectorAll('[data-act=fu-pick]').length >= 1;
  return tab && party && found && recs; })()`));
check('escolher uma fusão possível e FUNDIR pela tela (com confirmação)', await ev(`(() => { const c = activeChar(); document.querySelector('#screen [data-act=fu-pick]').click(); const n = c.demons.length; const k = fuseState().ings.filter(x => x.src === 'party').length;
  const btn = document.querySelector('#screen [data-act=fu-go]'); if (!btn || btn.disabled) return 'sem botão'; __q.push(80); btn.click(); const conf = document.querySelector('#modal-root [data-act=confirm-yes]') || [...document.querySelectorAll('#modal-root button')].find(b => /FUNDIR/.test(b.textContent));
  conf.click(); hideDice(); return c.demons.length === n - k + 1 && c.demons.some(d => d.fusion) && /Fusão/.test(S.log.at(-1).h); })()`));
check('"Quero" filtra as fusões possíveis pelo resultado', await ev(`(() => { const c = activeChar(); c.demons = []; own('Puck'); own('Nekomata'); own('Troll'); own('Tengu'); const z = fuseState(); z.want = '';
  const all = fuseRecs(c, z); const target = all[0].P.result.id; z.want = target; const f = fuseRecs(c, z); z.want = ''; return all.length > 1 && f.length >= 1 && f.every(x => x.P.result.id === target); })()`));

// ═══ Bit (raça especial) ═══
check('Bit + Bit não funde', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Rentiler'), b = own('Estruben'); const P = fusePlan([{ src: 'party', d: a }, { src: 'party', d: b }], c); return /Dois Bits/.test(P.err); })()`));
check('Bit + demônio: raça aleatória entre os do nível = média arredondada para baixo (ou o mais próximo)', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Estruben'), b = own('Harpia');
  const P = fusePlan([{ src: 'party', d: a }, { src: 'party', d: b }], c); const lv = Math.floor((a.level + b.level) / 2);
  const C = S.compendium.filter(d => !FUSE_NO.includes(d.sub) && d.name !== 'Harpia'); const best = Math.min(...C.map(d => Math.abs(d.level - lv)));
  return P.kind === 'bit' && P.target === lv && P.pool.length >= 1 && P.pool.every(d => Math.abs(d.level - lv) === best && !FUSE_NO.includes(d.sub)) && new Set(P.pool.map(d => d.level)).size === 1; })()`),
  await ev(`(() => { const c = activeChar(); const P = fusePlan(c.demons.map(d => ({ src: 'party', d })), c); return [P.target, P.pool?.map(d => d.name + d.level)]; })()`));
check('Bit + demônio: FUNDIR sorteia a raça e depois o demônio, entre os candidatos', await ev(`(() => { const c = activeChar(); const [a, b] = c.demons; const z = pick(a, b); const P = fusePlan(fuseIngs(c), c);
  const races = [...new Set(P.pool.map(d => d.sub))]; if (races.length > 1) __q.push(races.length); const inR = P.pool.filter(d => d.sub === races.at(-1)); if (races.length > 1 && inR.length > 1) __q.push(1);
  __q.push(50); const d = fuseDo(c); hideDice(); return !!d && P.pool.some(x => x.name === d.name) && (races.length < 2 || d.sub === races.at(-1)); })()`));
check('tela: fusão com Bit mostra "raça aleatória", os candidatos e ??? na câmara (sem NaN/undefined)', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Estruben'), b = own('Harpia'); pick(a, b); go('demons', 'fuse');
  const t = document.getElementById('screen').innerText; return /raça aleatória/.test(t) && /Candidatos/.test(t) && /\\?\\?\\?/.test(document.querySelector('.cat-res').textContent) && !/\\bNaN\\b|undefined/.test(t); })()`));
check('Elemental + Bit: sempre outro Bit, o de nível mais próximo', await ev(`(() => { const c = activeChar(); c.demons = []; const e = own(ELEMENTALS[0].n), b = own('Rentiler'); const P = fusePlan([{ src: 'party', d: e }, { src: 'party', d: b }], c);
  const others = S.compendium.filter(d => d.sub === 'Bit' && d.name !== 'Rentiler'); const best = Math.min(...others.map(d => Math.abs(d.level - b.level)));
  return P.kind === 'bitElem' && P.result.sub === 'Bit' && P.result.name !== 'Rentiler' && Math.abs(P.result.level - b.level) === best; })()`));
check('tirar fundo branco: some o branco ligado à borda e o buraco grande; o desenho fica', await ev(`(async () => { const cv = document.createElement('canvas'); cv.width = 100; cv.height = 100; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 100, 100); x.fillStyle = '#123'; x.fillRect(20, 20, 60, 60); x.fillStyle = '#fff'; x.fillRect(40, 40, 20, 20); x.fillStyle = '#fafafa'; x.fillRect(25, 25, 2, 2);
  const url = await whiteBgOff(cv.toDataURL('image/png')); const im = new Image(); im.src = url; await im.decode(); const c2 = document.createElement('canvas'); c2.width = 100; c2.height = 100; const y = c2.getContext('2d'); y.drawImage(im, 0, 0);
  const a = (i, j) => y.getImageData(i, j, 1, 1).data[3]; return a(2, 2) === 0 && a(50, 50) === 0 && a(30, 30) > 200 && a(25, 25) > 200; })()`));

// ═══ COMP como aparelho e registro ═══
check('ficha nova tem um COMP próprio (apps padrão, memória 30, registro vazio); ficha antiga migra os apps', await ev(`(() => { const n = newChar(); const old = normalizeChar({ name: 'Velho', compApps: ['Áudio'], compMemory: 40, compNotes: 'oi' });
  return n.comp && n.comp.apps.length === COMP_APPS.filter(a => a.std).length && n.comp.memory === 30 && Array.isArray(n.comp.reg) && n.compApps === undefined
    && old.comp.apps.join() === 'Áudio' && old.comp.memory === 40 && old.comp.notes === 'oi' && old.compApps === undefined; })()`));
check('sem o aplicativo Compêndio de Demônios: não há registro; aparece o aviso', await ev(`(() => { const c = activeChar(); const keep = c.comp.apps.slice(); c.comp.apps = c.comp.apps.filter(a => !/^Compêndio/.test(a)); UI.fu = null; go('demons', 'fuse');
  const t = document.getElementById('screen').textContent; const ok = /não tem o aplicativo/.test(t) && fuseState().mode === 'other' && !fuseIngs(c).some(x => x.src === 'reg'); c.comp.apps = keep; return ok; })()`));
check('herança só do que o ingrediente já aprendeu no nível registrado; as vagas contam todas', await ev(`(() => { const c = activeChar(); c.demons = []; const cu = reg('Cu Sith'); if (!cu) return 'sem Cu Sith';
  regIt(cu, 1); const b = own('Harpia'); pick(cu, b); const list = fuseIngs(c); const x = list.find(i => i.src === 'reg');
  const pool = fusePool(list, null).filter(p => p.from === 'Cu Sith'); const ok = pool.filter(fusePickable).map(p => p.s.name).sort().join();
  const all = x.d.skills.filter(s => !s.unique).length + b.skills.filter(s => !s.unique).length;
  return x.d.level === 1 && ok === 'Garu,Pulinpa' && pool.some(p => p.notYet) && fuseSlots(list) === clamp(Math.floor(all / 3), 1, 4); })()`), await ev(`fusePool(fuseIngs(activeChar()), null).map(p => p.s.name + (p.notYet ? '*' : ''))`));
check('subir o nível no registro libera mais herança', await ev(`(() => { const c = activeChar(); const cu = reg('Cu Sith'); regIt(cu, 4); const pool = fusePool(fuseIngs(c), null).filter(p => p.from === 'Cu Sith' && fusePickable(p)); return pool.length === 5; })()`));
check('é de outro personagem: entra pelo compêndio no nível dito, sem registro e sem preço', await ev(`(() => { const c = activeChar(); c.demons = []; const t = reg('Ladon'); const a = own('Harpia'); UI.fu = null; const z = fuseState(); z.mode = 'other'; z.olv = '7';
  ACT['fu-add']({ dataset: { arg: 'party|' + a.id } }); ACT['fu-add']({ dataset: { arg: 'other|' + t.id } }); const list = fuseIngs(c); const o = list.find(x => x.src === 'other');
  const P = fusePlan(list, c); return o && o.d.level === 7 && P.price === 0 && reg('Ladon').level !== 7; })()`));
check('jogador não usa o compêndio direto (só o mestre)', await ev(`(() => { UI.fu = null; ACT['fu-add']({ dataset: { arg: 'comp|' + reg('Ladon').id } }); return fuseState().ings.length === 0; })()`));
check('largar o COMP leva apps e registro junto; outro personagem pega e fica com tudo', await ev(`(() => { const c = activeChar(); const nReg = c.comp.reg.length; const id = c.comp.id;
  ACT['comp-drop'](); document.querySelector('#modal-root [data-act=confirm-yes]')?.click(); const lost = c.comp === null && S.looseComps.some(p => p.id === id) && !hasCompendiumApp(c) && slotCount(c);
  const o = newChar(); o.name = 'Achador'; o.comp = null; S.chars.push(o); S.activeId = o.id; UI.sub.status = 'equip'; go('status'); const win = /APARELHO COMP/.test(document.getElementById('screen').textContent) && /sem COMP/.test(document.getElementById('screen').textContent);
  document.getElementById('comp-take') && (document.getElementById('comp-take').value = id); ACT['comp-take'](); const got = o.comp && o.comp.id === id && o.comp.reg.length === nReg && !S.looseComps.length;
  ACT['compdev-new'](); const same = o.comp.id === id; S.activeId = c.id; c.comp = newCompDev(c.name); S.chars = S.chars.filter(x => x !== o); refresh(); return !!lost && win && got && same; })()`));
check('Catedral: tema azul, câmara com os dois ingredientes nos tubos e Mido no canto', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Puck'), b = own('Nekomata'); pick(a, b); go('demons', 'fuse');
  const s = document.getElementById('screen'); const cat = s.querySelector('.cathedral'); const ch = s.querySelector('.cat-chamber');
  return !!cat && /url\\(/.test(cat.getAttribute('style')) && /url\\(/.test(ch.getAttribute('style')) && s.querySelectorAll('.cat-tube .nm').length === 2 && /Puck/.test(s.querySelector('.cat-tube.l').textContent) && !!s.querySelector('.cat-mido img'); })()`));

// ═══ área do mestre ═══
await master(true);
check('modo mestre: usa qualquer demônio do compêndio sem preço e a previsão inclui o compêndio inteiro', await ev(`(() => { const c = activeChar(); c.demons = []; const a = own('Puck'); const y = reg('Yama'); UI.fu = null; const z = fuseState(); z.mode = 'gm';
  ACT['fu-add']({ dataset: { arg: 'party|' + a.id } }); ACT['fu-add']({ dataset: { arg: 'comp|' + y.id } }); const P = fusePlan(fuseIngs(c), c);
  regIt(reg('Ladon')); const Pr = fusePlan([{ src: 'party', d: a }, { src: 'reg', d: reg('Ladon') }], c);
  z.withComp = true; const recs = fuseRecs(c, z); z.withComp = false;
  return z.ings.length === 2 && P.price === 0 && Pr.price === 0 && recs.some(x => x.list.some(i => i.src === 'comp')); })()`));
check('mestre: muda uma célula da tabela, vê EDITADO e volta ao padrão', await ev(`(() => { UI.gmFuseA = 'Beast'; go('gm', 'fuse'); const k = fuseKey('Beast', 'Fairy'); const sel = document.querySelector('[data-act-change=gf-cell][data-arg="' + k + '"]');
  sel.value = 'Deity'; sel.dispatchEvent(new Event('change', { bubbles: true })); const a = fuseChart('Beast', 'Fairy') === 'Deity' && /EDITADO/.test(document.getElementById('screen').textContent);
  ACT['gf-cell-reset']({ dataset: { arg: k } }); return a && fuseChart('Beast', 'Fairy') === fuseDefault('Beast', 'Fairy'); })()`));
check('mestre: preço na Catedral e marca de habilidade única na ficha do registro', await ev(`(() => { const d = reg('Yama'); UI.compSel = d.id; go('demons', 'comp'); const s = document.getElementById('screen');
  return !!s.querySelector('[data-bind=fusePrice]') && !!s.querySelector('[data-bind="skills.0.unique"]'); })()`));
check('mestre: apagar os demônios de teste', await ev(`(() => { go('gm', 'fuse'); ACT['gf-test-del'](); document.querySelector('#modal-root [data-act=confirm-yes]')?.click(); return !S.compendium.some(d => d.test); })()`));
await master(false);

check('os 8 demônios do Roll20 estão no compêndio com atributos, HP/MP, afinidades e habilidades', await ev(`(() => { const want = { "Will O' Wisp": ['Haunt', 3, 25, 46], Pixie: ['Fairy', 2, 24, 45], 'Pink Looper': ['Foul', 1, 18, 27], 'Lham Dearg': ['Jaki', 1, 25, 14],
  Prinny: ['Yoma', 1, 27, 12], Rentiler: ['Bit', 1, 24, 20], Estruben: ['Bit', 2, 29, 40], Gagyson: ['Fallen', 5, 77, 84] };
  const bad = Object.entries(want).filter(([n, [sub, lv, hp, mp]]) => { const d = S.compendium.find(x => x.name === n); return !d || d.sub !== sub || d.level !== lv || d.hp.max !== hp || d.mp.max !== mp || d.skills.length < 3 || !d.seedName; });
  const p = S.compendium.find(x => x.name === 'Prinny'); return bad.length ? bad.map(x => x[0]) : p.aff['Gelo'].rel === 'Abs' && p.attrs.SOR === 1 && S.compendium.find(x => x.name === 'Lham Dearg').skills.some(s => s.name === 'Corte Crítico'); })()`) === true);
check('telas sem NaN/undefined', await ev(`(() => { const bad = []; for (const [s, t] of [['demons', 'fuse'], ['demons', 'stock'], ['demons', 'comp']]) { go(s, t); const x = document.getElementById('screen').innerText; const m = x.match(/\\bNaN\\b|undefined|\\[object Object\\]/); if (m) bad.push(s + ': ' + x.slice(Math.max(0, m.index - 40), m.index + 20)); } return bad.length ? bad : true; })()`) === true);
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
