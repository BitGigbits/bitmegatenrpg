// Rodada 7: Arcanas (capítulo, miniaturas, filtro, nomes em português), ficha do demônio reorganizada, dano mínimo 1,
// ataque básico registrado (armas, desarmado, demônio com dois elementos), animações da luta e subida de nível inteligente.
//   node build.mjs && node tests/rodada7.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · rodada 7');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
await ev(`(() => { window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);
const master = on => ev(`(() => { ${on ? "sessionStorage.setItem('mt-master', S.settings.masterHash)" : "sessionStorage.removeItem('mt-master')"}; refresh(); return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Viajante'; c.level = 5; c.hp.cur = c.hp.max = 60; S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);

// ═══ Arcanas ═══
check('22 Arcanas + Éon com imagem no banco, nomes em português', await ev(`ARCANAS.length === 23 && ARCANAS.every(a => arcanaImg(a[0]).startsWith('data:image/webp'))
  && !('Aeon' in MT_ASSETS.arcana) && arcanaImg('Éon') !== arcanaImg('Julgamento')`));
check('nomes em inglês ou com artigo viram o nome em português', await ev(`arcanaCanon('Emperor') === 'Imperador' && arcanaCanon('Aeon') === 'Éon' && arcanaCanon('o louco') === 'Louco'
  && arcanaCanon('A Torre') === 'Torre' && arcanaCanon('xyz') === ''`));
check('compêndio sem Arcana em inglês', await ev(`S.compendium.every(d => !d.arcana || ARCANAS.some(a => a[0] === d.arcana))`));
check('capítulo Arcanas no livro, logo depois de Aplicativos do COMP, com as cartas', await ev(`(() => { const L = bookChapters(); const i = L.findIndex(c => c.title === 'Arcanas');
  const prev = L[i - 1]?.title; UI.bookCh = i; go('book'); const imgs = [...document.querySelectorAll('.bookbody figure.bimg.arc img')];
  return i > 0 && prev === 'Aplicativos do COMP:' && imgs.length === 23 && imgs.every(im => im.src.startsWith('data:image/webp'))
    && /O Louco/.test(document.querySelector('.bookbody').textContent) && /Éon/.test(document.querySelector('.bookbody').textContent); })()`));
check('ficha do compêndio: miniatura ao lado da Arcana (uma vez só)', await ev(`(() => { const d = S.compendium.find(x => x.arcana === 'Diabo'); UI.sub.demons = 'comp'; UI.compSel = d.id; go('demons');
  const tag = document.querySelector('.dsheet .arcin img.arcmini'); return !!tag && tag.src === arcanaImg('Diabo') && document.querySelectorAll('.dsheet img.arcmini').length === 1; })()`));
check('filtro por Arcana no compêndio', await ev(`(() => { UI.compArc = 'Diabo'; refresh(); const n = compFiltered().length; const all = compFiltered().every(d => d.arcana === 'Diabo');
  const sel = !!document.querySelector('[data-act-change=comp-arc]'); UI.compArc = ''; refresh(); return n >= 1 && all && sel && compFiltered().length > n; })()`));
await master(true);
check('demônio novo: escrever o nome da Arcana já puxa a miniatura', await ev(`(() => { ACT['comp-new'](); const d = S.compendium.find(x => x.id === UI.compSel) || S.compendium.at(-1);
  UI.compSel = d.id; refresh(); const inp = document.querySelector('.dsheet [data-bind=arcana]'); inp.value = 'Star'; inp.dispatchEvent(new Event('change', { bubbles: true }));
  const ok = d.arcana === 'Star' || d.arcana === 'Estrela'; refresh(); const mini = document.querySelector('.dsheet .arcin img.arcmini');
  return ok && !!mini && mini.src === arcanaImg('Estrela') && !!document.getElementById('arc-list'); })()`));

// ═══ ficha do demônio ═══
check('ficha do demônio: números em caixinhas (sem o vão) e botões no topo', await ev(`(() => { const d = S.compendium.find(x => x.name === 'Ukobach'); UI.compSel = d.id; refresh();
  const sh = document.querySelector('.dsheet'); const boxes = sh.querySelectorAll('.dstats .dst').length; const acts = sh.querySelector('.dtop .dacts');
  return boxes >= 5 && !!acts && /APAGAR DO COMPÊNDIO/.test(acts.textContent) && !sh.querySelector('.stat-big'); })()`));
check('ataque do demônio vem da característica e o mestre edita', await ev(`(() => { const d = S.compendium.find(x => x.name === 'Ukobach');
  const a = demonAtk(d); const f = document.querySelector('.dsheet [data-bind="atk.el"]'); return a.f === '1d4 + FOR + Impacto' && a.el === 'Impacto + Fogo' && !!f; })()`));
await master(false);
check('demônio contratado: DESFAZER CONTRATO lá em cima', await ev(`(() => { const c = activeChar(); const d = normalizeDemon(deep(S.compendium.find(x => x.name === 'Ukobach'))); d.id = uid(); c.demons.push(d);
  UI.sub.demons = 'stock'; UI.demonSel = d.id; go('demons'); const a = document.querySelector('.dsheet .dtop .dacts'); return !!a && /DESFAZER CONTRATO/.test(a.textContent); })()`));

// ═══ combate: ataque básico, dano mínimo, animações ═══
await ev(`(() => { S.combat = null; const c = activeChar(); cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  const uk = S.compendium.find(x => x.name === 'Ukobach'); cmbAddSnap(normalizeDemon(deep(uk)), 'foe', uk.id);
  cmbAdd({ kind: 'npc', side: 'foe', name: 'Saco', level: 1, hp: { cur: 30, max: 30 }, mp: { cur: 0, max: 0 }, esq: 1, def: 1, attrs: blankAttrs(1), aff: blankAff(), skills: [] });
  UI.sub.sim = 'lutar'; go('sim'); return true; })()`);
check('personagem: desarmado 1d4 + FOR + Impacto e a arma equipada aparecem no FIGHT', await ev(`(() => { const st = cmbState(); const x = st.list.find(y => y.kind === 'char'); const c = activeChar();
  c.equip.push({ n: 'Soco Inglês', t: 'Armas de Punho', dmg: '1d4 + FOR + Impacto', equipped: true }); st.turn = st.list.indexOf(x);
  ACT['cmb-act']({ dataset: { arg: x.id } }); const o = [...document.querySelectorAll('#ca-sk option')].map(o => o.textContent); closeModal();
  return o.some(t => /Soco Inglês/.test(t)) && o.some(t => /Desarmado.*1d4 \\+ FOR \\+ Impacto/.test(t)); })()`));
check('Mestre Pugilista troca o dado do desarmado', await ev(`(() => { const c = activeChar(); c.vantagens.push('Mestre Pugilista'); const f = unarmedF(c); c.vantagens.pop(); return f === '2d8 + FOR + Impacto'; })()`));
check('Ukobach: ataque básico divide o dano em Impacto e Fogo', await ev(`(() => { const st = cmbState(); const u = st.list.find(y => /Ukobach/.test(cmbName(y))); const t = st.list.find(y => y.name === 'Saco');
  st.turn = st.list.indexOf(u); ACT['cmb-act']({ dataset: { arg: u.id } }); document.getElementById('ca-t').value = t.id; document.getElementById('ca-sk').value = '-1';
  document.getElementById('ca-def').value = 'none'; const n = S.log.length; __q.length = 0; __q.push(40, 4); ACT['cmb-act-ok']();
  const h = S.log.slice(n).map(l => l.h).join(' '); return /dividido/.test(h) && /Impacto/.test(h) && /Fogo/.test(h); })()`));
check('dano nunca menor que 1 (fórmula negativa)', await ev(`(() => { const st = cmbState(); const t = st.list.find(y => y.name === 'Saco'); const hp = t.hp.cur;
  const r = applyDamage(null, t, -5, 'Impacto'); return r.final === 1 && t.hp.cur === hp - 1 && rollDamage(activeChar(), '1d4 - 50', 'x').total === 1
    && rollDamage(activeChar(), '1d4 - 50', 'x', { free: true }).total < 0; })()`));
check('animação: ATACA no atacante, ALVO no atingido, golpe físico e pisca', await ev(`(() => { const st = cmbState(); const x = st.list.find(y => y.kind === 'char'); const t = st.list.find(y => y.name === 'Saco');
  st.turn = st.list.indexOf(x); refresh(); ACT['cmb-act']({ dataset: { arg: x.id } }); document.getElementById('ca-t').value = t.id; document.getElementById('ca-def').value = 'none';
  __q.length = 0; __q.push(40, 3); ACT['cmb-act-ok']();
  const pan = document.querySelector('.bt-pan.acting'); const foe = [...document.querySelectorAll('.bt-foe')].find(f => /Saco/.test(f.textContent));
  return !!pan && /ATACA/.test(pan.textContent) && foe.classList.contains('targeted') && foe.classList.contains('flash') && !!foe.querySelector('.bt-anim.a-phys')
    && /→ Saco/.test(document.querySelector('.bt-banner')?.textContent || ''); })()`));
check('animação toca uma vez só (a próxima tela não repete)', await ev(`(() => { refresh(); return !document.querySelector('.bt-anim') && !!document.querySelector('.bt-foe.targeted'); })()`));
check('magia, cura, buff, efeito e erro têm animação própria', await ev(`(() => { const st = cmbState(); const t = st.list.find(y => y.name === 'Saco'); const x = st.list.find(y => y.kind === 'char');
  btFxStart(x, t, null); applyDamage(x, t, 3, 'Fogo'); healTarget(t, 1); buffApply(t, 'taru', 1); buffApply(t, 'raku', -1); btFxHit(t.id, 'fx'); btFxHit(t.id, 'miss'); refresh();
  const k = [...document.querySelectorAll('.bt-foe .bt-anim')].map(a => a.className); const all = BTFX.ev.slice(-6).map(e => e.kind).join();
  return all === 'mag,heal,buff,debuff,fx,miss' && k.length === 3; })()`));
check('letreiros da pasta Battles: CRITICAL com explosão, WEAK, ABSORB, REFLECT, BLOCK, GUARD e MISS em imagem', await ev(`(() => {
  const st = cmbState(); const t = st.list.find(y => y.name === 'Saco'); const x = st.list.find(y => y.kind === 'char'); const s = cmbStats(t); const tags = () => {
    refresh(); const f = [...document.querySelectorAll('.bt-foe')].find(z => /Saco/.test(z.textContent)); return [...f.querySelectorAll('.a-tag')].map(a => a.className.match(/ t-(\\w+)/)[1]).join(); };
  const keys = ['crit', 'critflash', 'weak', 'miss', 'block', 'absorb', 'reflect', 'guard', 'flash', 'death'].every(k => /^data:image\\//.test(MT_ASSETS.battle[k]));
  s.aff.Gelo = { rel: 'Fraq' }; s.aff.Fogo = { rel: 'Abs' }; s.aff.Vento = { rel: 'Ref' }; s.aff.Trovão = { rel: 'Nul' };
  btFxStart(x, t, null); applyDamage(x, t, 2, 'Gelo', { crit: true }); const a1 = tags();
  const f1 = [...document.querySelectorAll('.bt-foe')].find(z => /Saco/.test(z.textContent)); const burst = !!f1.querySelector('.t-crit .bt-burst.crit');
  applyDamage(x, t, 1, 'Fogo'); const a2 = tags(); applyDamage(null, t, 1, 'Vento'); const a3 = tags(); applyDamage(null, t, 1, 'Trovão'); const a4 = tags();
  t.guard = true; applyDamage(null, t, 1, 'Impacto'); const a5 = tags(); btFxHit(t.id, 'miss'); refresh();
  const miss = !![...document.querySelectorAll('.bt-foe .a-miss img.bt-lbl')].length; ['Gelo', 'Fogo', 'Vento', 'Trovão'].forEach(k => { s.aff[k] = { rel: '' }; });
  window.__tags = [a1, a2, a3, a4, a5]; return keys && a1 === 'crit,weak' && burst && a2 === 'absorb' && a3 === 'reflect' && a4 === 'block' && a5 === 'guard' && miss; })()`), await ev('window.__tags'));
check('golpe físico com explosão; caveira quando cai a 0', await ev(`(() => { const st = cmbState(); const t = st.list.find(y => y.name === 'Saco'); const s = cmbStats(t);
  const x = st.list.find(y => y.kind === 'char'); btFxStart(x, t, null); const hp = s.hp.cur; s.hp.cur = 2; applyDamage(x, t, 5, 'Corte'); refresh();
  const f = [...document.querySelectorAll('.bt-foe')].find(z => /Saco/.test(z.textContent)); const ok = !!f.querySelector('.a-phys .bt-burst') && !!f.querySelector('.t-death img');
  s.hp.cur = hp; refresh(); return ok; })()`));
check('passar a vez apaga as marcas ATACA/ALVO', await ev(`(() => { ACT['cmb-next'](); return !document.querySelector('.acting, .targeted, .bt-banner'); })()`));

// ═══ subida de nível inteligente ═══
check('uso dos atributos é contado nos testes, acertos e danos', await ev(`(() => { const c = activeChar(); c.attrUse = {}; ACT['roll-attr']({ dataset: { arg: 'AGI' } });
  rollDamage(c, '1d6 + MAG', 'x'); return c.attrUse.AGI >= 1 && c.attrUse.MAG > 0; })()`));
check('demônio mágico sobe MAG/INT sozinho mesmo com FOR alta', await ev(`(() => { const d = normalizeDemon(deep(S.compendium.find(x => x.name === 'Ukobach'))); d.attrs.FOR = 20; d.attrUse = { MAG: 30, INT: 20 };
  return ['MAG', 'INT'].includes(smartAttrs(d, 1)[0]); })()`));
check('subida manual do demônio: ★ no atributo sugerido', await ev(`(() => { const c = activeChar(); const d = c.demons[0]; d.attrUse = { TEC: 50 }; UI.sub.demons = 'stock'; UI.demonSel = d.id; go('demons');
  ACT['dm-level']({ dataset: { arg: d.id } }); const b = [...document.querySelectorAll('[data-act=dlv-pick]')].find(x => /★/.test(x.textContent)); closeModal(); return !!b && b.dataset.arg === smartAttrs(d, 1)[0]; })()`));
check('personagem sem skills nem uso: segue o aumento do arquétipo', await ev(`(() => { const c = newChar(); c.archetype = MT_BOOK.archetypes[0].name; c.bonusChoice = 0; c.attrUse = {};
  const b = archetypeOf(c).bonus[0]; const top = Object.entries(b).sort((x, y) => y[1] - x[1]).map(x => x[0]); return lvSuggestAttrs(c).every(k => top.slice(0, 2).includes(k)); })()`));

// ═══ habilidades que o demônio ainda não aprendeu ═══
await ev(`(() => { S.combat = null; const uk = S.compendium.find(x => x.name === 'Ukobach'); cmbAddSnap(normalizeDemon(deep(uk)), 'foe', uk.id);
  cmbAdd({ kind: 'char', ref: activeChar().id, side: 'ally' }); UI.sub.sim = 'lutar'; go('sim'); window.UK_LOCK = ['Quebra de Fogo', 'Toque de Medo', 'Maragi']; return true; })()`);
check('combate: Ukobach Nv 1 só tem Agi e Sukunda (as do Nv 2 e 3 não aparecem)', await ev(`(() => { const u = cmbState().list.find(y => /Ukobach/.test(cmbName(y)));
  const names = cmbStats(u).skills.map(k => k.name); return cmbStats(u).level === 1 && names.includes('Agi') && names.includes('Sukunda')
    && !UK_LOCK.some(n => names.includes(n)); })()`));
check('FIGHT: a janela de ação não oferece habilidade futura', await ev(`(() => { const st = cmbState(); const u = st.list.find(y => /Ukobach/.test(cmbName(y))); st.turn = st.list.indexOf(u);
  ACT['cmb-act']({ dataset: { arg: u.id } }); const o = [...document.querySelectorAll('#ca-sk option')].map(x => x.textContent); closeModal();
  return o.some(t => t.startsWith('Agi')) && !o.some(t => UK_LOCK.some(n => t.startsWith(n))); })()`));
check('AUTO: em 200 escolhas o Ukobach Nv 1 nunca usa habilidade futura', await ev(`(() => { const st = cmbState(); const u = st.list.find(y => /Ukobach/.test(cmbName(y)));
  const used = new Set(); for (let i = 0; i < 200; i++) { const p = aiPlan(st, u); if (p) used.add(p.sk.name); cmbStats(u).mp.cur = cmbStats(u).mp.max; }
  return used.size > 0 && ![...used].some(n => UK_LOCK.includes(n)); })()`));
check('subindo para o Nv 3 ele passa a ter Maragi no combate', await ev(`(() => { const u = cmbState().list.find(y => /Ukobach/.test(cmbName(y))); const o = cmbStats(u).o; o.level = 3;
  const ok = cmbStats(u).skills.some(k => k.name === 'Maragi'); o.level = 1; return ok; })()`));
check('ficha do demônio Nv 1: habilidade futura com 🔒 e sem USAR; o atalho recusa sem gastar MP', await ev(`(() => { const c = activeChar();
  const d = normalizeDemon(deep(S.compendium.find(x => x.name === 'Ukobach'))); d.id = uid(); d.level = 1; c.demons.push(d); UI.sub.demons = 'stock'; UI.demonSel = d.id; go('demons');
  const card = [...document.querySelectorAll('.dsheet .skill')].find(k => /Maragi/.test(k.querySelector('.nm').textContent));
  const i = d.skills.findIndex(k => k.name === 'Maragi'); const mp = d.mp.cur;
  ACT['skill-use']({ dataset: { arg: String(i), owner: 'demon:' + d.id } });
  return /🔒 APRENDE NO NV 3/.test(card.textContent) && !card.querySelector('[data-act=skill-use]') && d.mp.cur === mp; })()`));
check('resumo: botões rápidos do demônio sem habilidade futura', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); go('status', 'resumo');
  const btns = [...document.querySelectorAll('.qk-dm [data-act=skill-use][data-owner="demon:' + d.id + '"]')].map(b => b.textContent);
  return btns.some(t => /Agi/.test(t)) && !btns.some(t => /Maragi|Quebra de Fogo|Toque de Medo/.test(t)); })()`));
check('personagem não tem trava de nível nas habilidades', await ev(`(() => { const c = activeChar(); return !skillLocked(c, { name: 'x', learn: 99 }); })()`));

// ═══ demônio com EXP para subir: aviso e botão na ficha ═══
check('EXP da luta: aviso cita o demônio que pode subir', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); d.level = 1; d.exp = expToNext(1) + 5; d.summoned = true;
  S.combat = null; cmbAdd({ kind: 'char', ref: c.id, side: 'ally' }); const st = cmbState(); st.expDone = false; UI.cexp = { vals: { x: 0 }, diff: 'normal' };
  const seen = []; const old = window.toast; window.toast = (m, k) => { seen.push(m); }; try { ACT['cexp-ok'](); } finally { window.toast = old; }
  return seen.some(m => /Pode subir de nível/.test(m) && m.includes(d.name)); })()`));
check('seção de demônios da ficha: PODE SUBIR e botão ▲ NÍVEL', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); const h = sheetDemons(c);
  const box = document.createElement('div'); box.innerHTML = h; const card = box.querySelector('[data-scope="demon:' + d.id + '"]');
  return /PODE SUBIR/.test(card.textContent) && !!card.querySelector('[data-act=dm-level]'); })()`));
check('sem EXP: o cartão não mostra o botão', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); const e = d.exp; d.exp = 0;
  const box = document.createElement('div'); box.innerHTML = sheetDemons(c); d.exp = e; const card = box.querySelector('[data-scope="demon:' + d.id + '"]');
  return !/PODE SUBIR/.test(card.textContent) && !card.querySelector('[data-act=dm-level]'); })()`));
check('resumo de alertas da ficha avisa do demônio', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); const out = []; lvExpAlerts(c, (k, a, m) => out.push(m));
  return out.some(m => m.includes(d.name)); })()`));
check('subir o demônio gasta o EXP do nível (como o personagem)', await ev(`(async () => { const c = activeChar(); const d = c.demons.at(-1); const e = num(d.exp);
  ACT['dm-level']({ dataset: { arg: d.id } }); UI.dlv.random = ['FOR', 'VIT', 'AGI']; UI.dlv.pick = 'MAG'; ACT['dlv-hpmp']();
  for (let i = 0; i < 50 && diceBusy(); i++) await new Promise(r => setTimeout(r, 100)); ACT['dlv-ok']();
  return d.level === 2 && num(d.exp) === e - expToNext(1) && !demonCanLevel(d); })()`));

check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
