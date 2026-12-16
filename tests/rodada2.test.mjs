// Rodada "ficha, mutações e demônios": ordem das abas, Macca nunca negativa, compêndio sem subida de nível,
// mutações com escolhas, crescimento fixo, validação do demônio, características fixas, contrato com busca e painéis rápidos.
//   node build.mjs && node tests/rodada2.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · ficha, mutações e demônios');
const { ev, check, mouse, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
const asMaster = on => ev(`(() => { ${on ? `S.settings.masterHash = MASTER_HASH_DEFAULT; sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT);` : `sessionStorage.removeItem('mt-master');`} refresh(); return true; })()`);

await ev(`(() => { const c = newChar(); c.name = 'Rui'; c.lineage = 'Devil Summoner'; c.archetype = MT_BOOK.archetypes[0].name; c.level = 20; c.growth = 1; c.macca = 50;
  c.attrs = { FOR: 14, VIT: 12, TEC: 11, AGI: 15, INT: 10, MAG: 13, CAR: 9, SOR: 12 }; c.hp = { cur: 60, max: 60 }; c.mp = { cur: 40, max: 40 }; c.magn = { cur: 5000, max: 5000 };
  S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);

// ═══ abas da ficha ═══
check('abas da ficha na ordem pedida (SKILLS no lugar de Elementos) + VALIDAR e IMPRIMIR', await ev(`(() => { go('status', 'resumo'); const t = [...document.querySelectorAll('#screen [data-act=sheet-tab]')].map(e => e.textContent.trim());
  const all = [...document.querySelector('#screen [data-act=sheet-tab]').parentElement.children].map(e => e.textContent.trim()).filter(Boolean);
  return all.slice(0, 8).join('|') === 'RESUMO|EQUIP./COMP|DEMÔNIOS|AFINIDADES|SKILLS|PERÍCIAS|PERFIL|LINHAGEM' && all.slice(-3).join('|') === 'VALIDAR|IMPRIMIR|EXPORTAR'; })()`),
  await ev(`[...document.querySelectorAll('#screen .tabs > *')].map(e => e.textContent.trim())`));

// ═══ contrato com busca ═══
check('contrato: campo de busca com lista que filtra por nome e por raça', await ev(`(() => { ACT['dm-from-comp'](); const q = document.getElementById('dmc-q'); const n0 = document.querySelectorAll('#dmc-list [data-act=dmc-pick]').length;
  const d = S.compendium.find(x => x.level <= 20); q.value = d.name.slice(0, 4); q.dispatchEvent(new Event('input', { bubbles: true }));
  const byName = [...document.querySelectorAll('#dmc-list [data-act=dmc-pick]')]; const okName = byName.length > 0 && byName.length <= n0 && byName.every(e => fold(e.textContent).includes(fold(d.name.slice(0, 4))));
  q.value = d.sub; q.dispatchEvent(new Event('input', { bubbles: true })); const bySub = [...document.querySelectorAll('#dmc-list [data-act=dmc-pick]')];
  q.value = 'zzzqqq'; q.dispatchEvent(new Event('input', { bubbles: true })); const none = !document.querySelector('#dmc-list [data-act=dmc-pick]') && /Nenhum demônio/.test(document.getElementById('dmc-list').textContent);
  return n0 > 0 && okName && bySub.length > 0 && none; })()`));
check('contrato: CONTRATAR sem escolher não faz nada; escolher na lista e contratar funciona', await ev(`(() => { const c = activeChar(); const n = c.demons.length; ACT['dm-from-comp-ok'](); const still = c.demons.length === n;
  const d = S.compendium.filter(x => x.level <= c.level).sort((a, b) => b.skills.length - a.skills.length)[0]; const q = document.getElementById('dmc-q'); q.value = d.name; q.dispatchEvent(new Event('input', { bubbles: true }));
  document.querySelector('#dmc-list [data-act=dmc-pick][data-arg="' + d.id + '"]').click(); const picked = document.getElementById('dmc').value === d.id && /Escolhido/.test(document.getElementById('dmc-pick').textContent);
  ACT['dm-from-comp-ok'](); return still && picked && c.demons.length === n + 1 && c.demons.at(-1).fromComp === d.id; })()`));
await ev(`(() => { closeModal(); return true; })()`);

// ═══ Macca ═══
check('Macca nunca negativa: invocar sem Macca é recusado; ficha com Macca negativa volta para 0', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); d.maccaCost = 999; c.macca = 10;
  ACT['dm-summon']({ dataset: { arg: d.id } }); const refused = !d.summoned && c.macca === 10; c.macca = -50; const n = normalizeChar(deep(c)); return refused && n.macca === 0; })()`));

// ═══ compêndio não sobe de nível ═══
check('compêndio: sem botão de nível e dm-level recusa', await ev(`(() => { go('demons', 'comp'); const comp = S.compendium[0]; UI.compSel = comp.id; refresh(); const noBtn = !document.querySelector('#screen [data-act=dm-level]');
  const lv = comp.level; ACT['dm-level']({ dataset: { arg: comp.id } }); return noBtn && comp.level === lv && !document.querySelector('#modal-root .modal'); })()`));

// ═══ subida do demônio: mutações com escolhas e resultado final ═══
check('demônio: subida mostra RESULTADO FINAL e a mutação 2 pede 3 atributos antes de confirmar', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1);
  ACT['dm-level']({ dataset: { arg: d.id } }); UI.dlv.random = ['FOR', 'FOR', 'VIT']; UI.dlv.d4 = 4; UI.dlv.pick = 'AGI'; UI.dlv.hp = 5; UI.dlv.mp = 3; UI.dlv.hpR = { total: 5, text: '' }; UI.dlv.mpR = { total: 3, text: '' }; UI.dlv.muts = [{ r: 2, attrs: ['', '', ''], skill: '', swap: true }]; renderDemonLevel();
  const m = document.getElementById('modal-root'); const res = /RESULTADO FINAL/.test(m.textContent) && m.querySelectorAll('[data-act-change=mut-attr]').length === 3; const blocked = m.querySelector('[data-act=dlv-ok]').disabled;
  UI.dlv.muts[0].attrs = ['TEC', 'TEC', 'INT']; renderDemonLevel(); const open = !document.querySelector('[data-act=dlv-ok]').disabled;
  const a0 = { ...d.attrs }, h0 = d.hp.max; ACT['dlv-ok']();
  return res && blocked && open && d.attrs.FOR === Math.min(50, a0.FOR + 2) && d.attrs.TEC === Math.min(50, a0.TEC + 2) && d.attrs.INT === Math.min(50, a0.INT + 1) && d.hp.max === h0 + 5 + num(d.history.at(-1).hpRetro) && d.history.at(-1).mutData[0].r === 2; })()`));
check('demônio: dois atributos iguais pedem o 1d4; 1 ou 2 não muta, 3 ou 4 muta', await ev(`(() => { const d = activeChar().demons.at(-1);
  ACT['dm-level']({ dataset: { arg: d.id } }); const z = UI.dlv; z.random = ['MAG', 'MAG', 'SOR']; z.pick = 'AGI'; z.hp = 1; z.mp = 1; z.hpR = { total: 1, text: '' }; z.mpR = { total: 1, text: '' }; renderDemonLevel();
  const ask = !!document.querySelector('[data-act=dlv-d4]') && document.querySelector('[data-act=dlv-ok]').disabled;
  z.d4 = 2; renderDemonLevel(); const none = dlvMutN(z) === 0 && !document.querySelector('[data-act=dlv-ok]').disabled && !document.querySelector('[data-act=dlv-mut]');
  z.d4 = 3; renderDemonLevel(); const one = dlvMutN(z) === 1 && !!document.querySelector('[data-act=dlv-mut]'); closeModal(); return ask && none && one; })()`));
check('mutação 3: melhoria +2 como a do Star (nome +2, tier +2) e +1 na afinidade do tipo', await ev(`(() => { const o = { skills: [{ ...deep(findSkill('Agi')), slot: 'A' }], aff: deep(activeChar().aff), hp: { max: 10, cur: 10 }, mp: { max: 10, cur: 10 }, attrs: {} };
  o.aff.Fogo.v = 1; const t0 = num(o.skills[0].tier); const m = { r: 3, attrs: ['', '', ''], skill: '0', swap: true }; mutApply(o, m); const s = o.skills[0];
  return s.name === 'Agi +2' && s.up === 2 && s.tier === Math.min(6, t0 + 2) && o.aff.Fogo.v === 2; })()`));
check('mutação 4: Res → Nul, Nul → Abs, Abs → +4', await ev(`(() => { const o = { aff: { Gelo: { v: 2, rel: 'Res' } } }; const a = mutPreview4(o, 'Gelo'); o.aff.Gelo = { v: 3, rel: 'Nul' }; const b = mutPreview4(o, 'Gelo'); o.aff.Gelo = { v: 3, rel: 'Abs' }; const c = mutPreview4(o, 'Gelo');
  return a.rel === 'Nul' && a.v === 3 && b.rel === 'Abs' && c.rel === 'Abs' && c.v === 7; })()`));
check('mutação 5: sorteia do banco inteiro uma habilidade que ainda não tem; recusar mantém a antiga', await ev(`(() => { const o = { skills: [{ ...deep(findSkill('Agi')), slot: 'A' }], aff: deep(activeChar().aff) }; let ok = true;
  for (let i = 0; i < 30; i++) { const m = mutRoll(o); if (m.r === 5) ok = ok && m.to && m.to !== 'Agi' && !!findSkill(m.to); } hideDice();
  const m = { r: 5, from: 0, to: 'Bufu', swap: false }; mutApply(o, m); const kept = o.skills[0].name === 'Agi'; m.swap = true; mutApply(o, m); return ok && kept && o.skills[0].name === 'Bufu'; })()`));

// ═══ validação do demônio ═══
check('validar demônio: recém-subido bate com o registro + histórico', await ev(`(() => { const d = activeChar().demons.at(-1); const r = validateDemon(d); return !r.some(x => x.s === 'bad'); })()`), await ev(`validateDemon(activeChar().demons.at(-1))`));
check('validar demônio: atributo, HP e característica editados à mão aparecem como erro', await ev(`(() => { const d = activeChar().demons.at(-1); const b = deep(d); d.attrs.SOR += 5; d.hp.max += 30; d.traits.push({ n: 'Inventada', d: '' });
  const r = validateDemon(d); const bad = r.filter(x => x.s === 'bad').map(x => x.t).join(' '); Object.assign(d, { attrs: b.attrs, hp: b.hp, traits: b.traits });
  return /SOR/.test(bad) && /HP máximo/.test(bad) && /Características inatas/.test(bad); })()`));
check('validar demônio: botão na ficha abre a janela; o validador da ficha avisa', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); UI.demonSel = d.id; go('demons', 'stock');
  document.querySelector('#screen [data-act=dm-validate]').click(); const m = /VALIDAR · /.test(document.getElementById('modal-root').textContent); closeModal();
  d.attrs.SOR += 5; const w = validateChar(c).some(x => x.g === 'Demônios' && /registro do compêndio/.test(x.t)); d.attrs.SOR -= 5; return m && w; })()`));
check('validar demônio: ficha em branco só informa (sem registro)', await ev(`(() => { const r = validateDemon(newDemon()); return r.length === 1 && r[0].s === 'info'; })()`));

// ═══ características ═══
await asMaster(false);
check('características: as da raça aparecem como "da raça"; as do demônio contratado são fixas para o jogador', await ev(`(() => { const c = activeChar(); const d = c.demons.at(-1); UI.demonSel = d.id; go('demons', 'stock');
  const s = document.getElementById('screen'); const noEdit = !s.querySelector('[data-bind^="traits."]') && !s.querySelector('[data-act=dm-trait-add]') && /fixas do demônio/.test(s.textContent);
  const n = d.traits.length; ACT['dm-trait-add']({ dataset: { arg: 'demon:' + d.id } }); const race = !/Possíveis características/.test(s.textContent);
  return noEdit && d.traits.length === n && race; })()`));
check('características: ficha em branco o dono preenche', await ev(`(() => { const c = activeChar(); const d = newDemon(); c.demons.push(d); UI.demonSel = d.id; go('demons', 'stock'); return !!document.querySelector('#screen [data-act=dm-trait-add]'); })()`));
await asMaster(true);
check('características: o mestre edita as do contratado', await ev(`(() => { const c = activeChar(); const d = c.demons.find(x => x.fromComp); UI.demonSel = d.id; go('demons', 'stock'); return !!document.querySelector('#screen [data-act=dm-trait-add]'); })()`));

// ═══ painéis rápidos ═══
check('resumo: teste rápido dos 8 atributos e painel de demônios com token, HP, MP, ataque e skills', await ev(`(() => { go('status', 'resumo'); const s = document.getElementById('screen'); const qk = s.querySelectorAll('.qk');
  const attrs = s.querySelectorAll('.qk-attrs [data-act=qk-test]').length === 8; const dm = s.querySelectorAll('.qk-dm').length === activeChar().demons.length;
  const first = s.querySelector('.qk-dm'); return qk.length === 2 && attrs && dm && !!first.querySelector('[data-act=qk-atk]') && /HP/.test(first.textContent) && /MP/.test(first.textContent) && !!first.querySelector('.tokimg'); })()`));
check('painel rápido: ATAQUE rola acerto e dano; skill do demônio gasta o MP dele', await ev(`(() => { const d = activeChar().demons.find(x => x.fromComp); d.mp.cur = 999; const g0 = S.log.length;
  go('status', 'resumo'); document.querySelector('.qk-dm [data-act=qk-atk][data-arg="' + d.id + '"]').click(); const tray = document.getElementById('dicetray').textContent; const rolled = /Ataque básico \\(FOR\\)/.test(tray); hideDice();
  go('status', 'resumo'); const b = [...document.querySelectorAll('.qk-dm [data-act=skill-use][data-owner="demon:' + d.id + '"]')].find(e => { const s = d.skills[+e.dataset.arg]; return s && skillCost(d, s).mp > 0; });
  if (!b) return rolled; const cost = skillCost(d, d.skills[+b.dataset.arg]).mp; b.click(); hideDice();
  return rolled && (d.mp.cur === 999 - cost || d.mp.cur === 999 - cost + Math.floor(cost * 0.25)); })()`)); // crítico devolve 25%
check('teste rápido: pergunta "Qual demônio?" e rola o atributo do demônio escolhido', await ev(`(() => { go('status', 'resumo'); const c = activeChar(); const d = c.demons[0]; d.attrs.AGI = 30;
  document.querySelector('.qk-attrs [data-act=qk-test][data-arg=AGI]').click(); const m = document.querySelector('.modal'); const asks = !!m && /QUAL DEMÔNIO/.test(m.textContent) && m.querySelectorAll('[data-act=qk-test-go]').length === c.demons.length;
  m.querySelector('[data-act=qk-test-go][data-arg="' + d.id + '|AGI"]').click(); const tray = document.getElementById('dicetray').textContent; const ok = /Teste de AGI/.test(tray) && tray.includes(d.name) && !document.querySelector('.modal'); hideDice(); return asks && ok; })()`));
check('efeitos e buffs no demônio: + EFEITO, rodada, sair e buff pela ficha dele', await ev(`(() => { const c = activeChar(); const d = c.demons[0]; d.effects = []; d.buffs.taru = 0; UI.demonSel = d.id; go('demons', 'stock');
  document.querySelector('#screen .dstatus [data-act=fx-add][data-owner="demon:' + d.id + '"]').click(); document.getElementById('fxsel').value = 'Veneno'; document.querySelector('.modal [data-act=fx-add-ok]').click();
  const got = d.effects.length === 1 && d.effects[0].n === 'Veneno' && activeChar().effects.every(e => e !== d.effects[0]);
  const hp0 = d.hp.cur = d.hp.max; document.querySelector('#screen .dstatus [data-act=fx-turn][data-owner="demon:' + d.id + '"]').click(); const hurt = d.hp.cur < hp0;
  const sel = document.querySelector('#screen .dstatus select[data-act-change=fx-buff][data-arg=taru]'); sel.value = '2'; sel.dispatchEvent(new Event('change', { bubbles: true })); const buff = d.buffs.taru === 2;
  const party = [...document.querySelectorAll('#party .slot')].find(s => s.textContent.includes(d.name)); const shows = !!party && /Veneno/.test(party.textContent) && /Taru\\+2/.test(party.textContent);
  document.querySelector('#screen .dstatus [data-act=fx-del]').click(); hideDice(); return got && hurt && buff && shows && d.effects.length === 0; })()`));

// ═══ crescimento fixo ═══
check('subida: crescimento de HP/MP é o da criação (texto fixo), não um seletor', await ev(`(() => { const c = activeChar(); c.exp = expToNext(c.level); ACT.levelup(); const m = document.getElementById('modal-root'); const ok = /Crescimento da criação/.test(m.textContent) && !m.querySelector('[data-act-change=lv-growth]'); closeModal(); return ok; })()`));

// ═══ efeitos: nível e afinidade do elemento (grupo) nos dois lados ═══
check('aplicar: d100 + Nv + atributo + 2×afinidade − resistência − 2×afinidade do alvo', await ev(`(() => { const o = { name: 'X' }; let ok = true;
  for (let i = 0; i < 20; i++) { const r = rollEffect(o, { attr: 20, level: 7, aff: 3, resist: 15, taff: 2, chance: 40 }); ok = ok && r.tot === r.r + 7 + 20 + 6 - 15 - 4 && r.need === 61 && r.ok === (r.tot >= 61); } hideDice(); return ok; })()`));
check('aplicar pela skill: nível e afinidade do lançador entram; afinidade do alvo desconta', await ev(`(() => { const s = dbSkills().find(x => x.category === 'Efeito'); if (!s) return true; const g = effectGroupOf(s);
  const o = { name: 'L', level: 9, attrs: { ...blankAttrs(10), SOR: 18, MAG: 18, FOR: 18, INT: 18, VIT: 18 }, aff: blankAff() }; o.aff[g].v = 2;
  const r = rollEffectFor(o, s, { resist: 12, aff: 1 }); hideDice(); return r.tot - r.r === 9 + 18 + 4 - 12 - 2; })()`));
check('dificuldade para sair soma a afinidade do lançador', await ev(`effectExitDiff(effectDef('Veneno'), { SOR: 20, MAG: 15 }, 5, 3) === 53 && effectExitDiff(effectDef('Veneno'), { SOR: 2, MAG: 2 }, 1, 2, 30) === 25`));
check('sair: d50 + nível do alvo + afinidade dele (resistência fica na dificuldade)', await ev(`(() => { const e = newEffect('Medo', 100); e.age = 1; const o = rollEscape(e, { INT: 7 }, 'Alvo', 12, 3); hideDice(); return o.diff === 94 && o.tot === o.r + 12 + 3 && o.bonus === 15; })()`));
check('ficha: botão SAIR já mostra nível + afinidade + resistência', await ev(`(() => { const c = activeChar(); c.aff.Mente.v = 2; c.effects = [newEffect('Medo', 60)]; go('status', 'resumo'); const want = effectEscapeBonus(effectDef('Medo'), derived(c).attrs, c.level, 2);
  const b = document.querySelector('.fxc [data-act=fx-try]'); const ok = !!b && b.textContent.includes('d50+' + want) && want === c.level + 2; c.effects = []; c.aff.Mente.v = 0; refresh(); return ok; })()`));

// ═══ usuários registrados: clique seleciona, clique duplo abre ═══
check('usuários: um clique só seleciona (APAGAR fica à mão); dois cliques rápidos abrem a ficha', await ev(`(() => { const a = newChar(); a.name = 'Sel'; S.chars.push(a); go('home'); UI.charTap = null;
  const pick = () => document.querySelector('#screen [data-act=open-char][data-arg="' + a.id + '"]'); pick().click();
  const stay = UI.screen === 'home' && S.activeId === a.id && !!document.querySelector('#screen [data-act=char-del]') && pick().classList.contains('on');
  pick().click(); const open = UI.screen === 'status'; S.chars = S.chars.filter(x => x !== a); S.activeId = S.chars[0].id; saveState(); return stay && open; })()`));

// ═══ jogador (sem modo mestre) carrega backup completo: só as fichas, o livro fica ═══
check('jogador: backup completo traz as fichas (restaura a de mesmo id) sem trocar o compêndio', await ev(`(() => { sessionStorage.removeItem('mt-master');
  const a = activeChar(); const nComp = S.compendium.length; const n = S.chars.length; const bk = deep(S); const old = bk.chars.find(x => x.id === a.id); old.name = 'Do Backup';
  const extra = newChar(); extra.name = 'Nova'; bk.chars.push(extra); bk.compendium = [];
  importPlayerBackup(bk); const asked = /ficha\\(s\\) deste backup/.test(document.getElementById('modal-root').textContent); document.querySelector('[data-act=confirm-yes]').click();
  const restored = S.chars.find(x => x.id === a.id).name === 'Do Backup';
  const res = asked && S.chars.length === n + 1 && restored && S.compendium.length === nComp && !isMaster();
  S.chars = S.chars.filter(x => x.id !== extra.id); S.chars.find(x => x.id === a.id).name = a.name; S.activeId = a.id; saveState(); return res; })()`));
await asMaster(true);

// ═══ dados do site: só o mestre, nunca com a senha padrão, sem fichas ═══
check('dados do site: recusa a senha padrão; com senha própria baixa o pacote sem fichas', await ev(`(() => {
  let got = null; const dl = download; download = (n, t) => { got = { n, t }; }; ACT['site-export'](); const refused = !got && isDefaultPass();
  const kdf = S.settings.masterKdf; masterSet('uma senha bem longa'); sessionStorage.setItem('mt-master', S.settings.masterHash); ACT['site-export']();
  const j = got && JSON.parse(got.t); download = dl; S.settings.masterHash = MASTER_HASH_DEFAULT; S.settings.masterKdf = kdf; saveState();
  return refused && got.n === 'site-pacote.json' && j.site && !j.pack.chars && Array.isArray(j.pack.compendium) && !!j.pack.masterKdf; })()`));
await asMaster(true);

// ═══ Di e Dia ═══
check('Di é tier 1 e Dia tier 2', await ev(`findSkill('Di').tier === 1 && findSkill('Dia').tier === 2`));

check('telas sem NaN/undefined', await ev(`(() => { const bad = []; for (const s of ['home', 'status', 'demons', 'skills']) { go(s); const t = document.getElementById('screen').innerText; const m = t.match(/\\bNaN\\b|undefined|\\[object Object\\]/); if (m) bad.push(s + ': ' + t.slice(Math.max(0, m.index - 40), m.index + 20)); } return bad.length ? bad : true; })()`) === true);
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
