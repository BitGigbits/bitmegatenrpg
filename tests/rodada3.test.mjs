// Rodada 3: queimadura puxando a skill, livro sem "EDITADO", holograma e afinidades na Catedral, herança de afinidade,
// histórico de fusões na ficha.
//   node build.mjs && node tests/rodada3.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · rodada 3');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
const master = on => ev(`(() => { ${on ? "sessionStorage.setItem('mt-master', S.settings.masterHash)" : "sessionStorage.removeItem('mt-master')"}; refresh(); return true; })()`);
// dado viciado: a próxima rolagem de die(n) devolve o valor da fila
await ev(`(() => { window.__q = []; const d0 = die; window.die = n => (__q.length ? __q.shift() : d0(n)); return true; })()`);

await ev(`(() => { const c = newChar(); c.name = 'Fusor'; c.lineage = 'Devil Summoner'; c.archetype = MT_BOOK.archetypes[0].name; c.level = 30; c.macca = 100000;
  c.attrs = { FOR: 14, VIT: 12, TEC: 11, AGI: 15, INT: 10, MAG: 13, CAR: 9, SOR: 12 }; normalizeChar(c); S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);
await master(true); await ev(`(() => { ACT['gf-test-add'](); return true; })()`); await master(false);
await ev(`(() => { window.reg = n => S.compendium.find(d => d.name === n);
  window.own = n => { const c = activeChar(); const d = normalizeDemon(deep(reg(n))); d.id = uid(); d.fromComp = reg(n).id; delete d.fusePrice; c.demons.push(d); return d; };
  window.pick = (...ds) => { UI.fu = null; const z = fuseState(); z.ings = ds.map(d => ({ src: 'party', id: d.id })); return z; }; return true; })()`);

// ═══ queimadura ═══
check('queimadura: lista as skills que causam e puxa o último dano + MAG de quem usou', await ev(`(() => {
  const c = activeChar(); const d = own('Puck'); d.skills.push({ ...deep(findSkill('Agi')) }); rollDamage(d, 'Agi'.length ? findSkill('Agi').formula : '', 'Agi', { quiet: true });
  const last = UI.lastDmg[d.id + '|Agi']; c.effects = [{ n: 'Queimadura', r: 3 }]; saveState(); go('status', 'resumo');
  const b = document.createElement('b'); b.dataset.arg = '0'; b.dataset.owner = 'char'; ACT['fx-turn'](b);
  const sel = document.getElementById('burn-sk'); if (!sel) return 'sem select'; const k = UI.burnSrc.findIndex(x => x.o === d && x.s.name === 'Agi'); if (k < 0) return 'sem Agi';
  sel.value = String(k); ACT['fx-burn-sk'](sel);
  return num(document.getElementById('burn-d').value) === last && num(document.getElementById('burn-m').value) === attrMod(d.attrs.MAG); })()`));
check('queimadura: manual continua valendo', await ev(`(() => { const c = activeChar(); const hp = c.hp.cur = 50; document.getElementById('burn-sk').value = '';
  document.getElementById('burn-d').value = 40; document.getElementById('burn-m').value = 2; const b = document.querySelector('[data-act=fx-burn-ok]'); ACT['fx-burn-ok'](b);
  return c.hp.cur === hp - 10 && !document.getElementById('burn-d'); })()`));
check('queimadura: skill sem último dano é rolada na hora', await ev(`(() => { delete UI.lastDmg; const c = activeChar(); const b = document.createElement('b'); b.dataset.arg = '0'; b.dataset.owner = 'char'; ACT['fx-turn'](b);
  const sel = document.getElementById('burn-sk'); sel.value = '0'; ACT['fx-burn-sk'](sel); const v = num(document.getElementById('burn-d').value); closeModal();
  return v > 0 && /rolado agora/.test(document.getElementById('burn-note')?.textContent || 'rolado agora'); })()`));

// ═══ livro ═══
check('livro: seção editada não mostra EDITADO', await ev(`(() => { const ch = bookChapters(); S.db.book = { ...(S.db.book || {}), [ch[1].title]: 'texto novo' }; go('book'); return !/EDITADO/.test(document.getElementById('screen').innerHTML); })()`));
check('livro: regra da Herança de Afinidade escrita', await ev(`MT_BOOK.text.includes('Herança de Afinidade')`));

// ═══ Catedral ═══
check('câmara: holograma com "?" sem resultado', await ev(`(() => { const c = activeChar(); c.demons = []; UI.fu = null; go('demons', 'fuse'); const h = document.querySelector('.cat-holo'); return !!h && h.classList.contains('q') && h.textContent.includes('?'); })()`));
check('câmara: holograma com a imagem do resultado', await ev(`(() => { const a = own('Puck'), b = own('Nekomata'); pick(a, b); refresh(); const P = fusePlan(fuseIngs(activeChar()), activeChar());
  const h = document.querySelector('.cat-holo'); return !!h && (demonImg(P.result) ? !!h.querySelector('img') : h.classList.contains('q')); })()`));
check('consulta: VER AFINIDADES abre a grade do resultado e as candidatas', await ev(`(() => { const btn = document.querySelector('#screen [data-act=fu-aff]'); if (!btn) return 'sem botão'; btn.click();
  const m = document.getElementById('modal-root'); const ok = /AFINIDADES/.test(m.innerText) && !!m.querySelector('.ac') && /HERANÇA DE AFINIDADE/.test(m.innerText); closeModal(); return ok; })()`));
check('herança de afinidade: +1 num positivo sorteado de cada ingrediente, no log e no histórico', await ev(`(() => { const c = activeChar(); c.fusionLog = []; const [a, b] = c.demons;
  AFFS.forEach(k => { a.aff[k].v = 0; b.aff[k].v = 0; }); a.aff.Fogo.v = 2; b.aff.Gelo.v = 1; b.aff.Vento.v = 3;
  const P = fusePlan(fuseIngs(c), c); const base = normalizeDemon(deep(P.result)); __q.push(80, 1, 2); const d = fuseDo(c); if (!d) return 'não fundiu';
  const h = c.fusionLog[0]; return d.aff.Fogo.v === num(base.aff.Fogo.v) + 1 && d.aff.Vento.v === Math.min(AFF_MAX, num(base.aff.Vento.v) + 1)
    && d.fusion.affInh.length === 2 && h && h.result === d.name && h.from.length === 2 && h.affInh.length === 2 && c.fusionLog.length === 1; })()`));
check('acidente 6 (sem herança): também sem herança de afinidade', await ev(`(() => { const c = activeChar(); const a = own('Puck'), b = own('Nekomata'); a.aff.Fogo.v = 2; b.aff.Gelo.v = 2; pick(a, b);
  __q.push(3, 6); const d = fuseDo(c); return !!d && d.fusion.affInh.length === 0 && c.fusionLog.length === 2; })()`));
check('histórico de fusões na ficha (aba DEMÔNIOS) e na Catedral', await ev(`(() => { closeModal(); go('status', 'dm'); const t = document.getElementById('screen').innerText; const c = activeChar();
  const ok1 = /HISTÓRICO DE FUSÕES/.test(t) && t.includes(c.fusionLog[0].result); go('demons', 'fuse'); return ok1 && /HISTÓRICO DE FUSÕES/.test(document.getElementById('screen').innerText); })()`));
check('histórico sobrevive ao normalizeChar', await ev(`(() => { const c = activeChar(); const n = c.fusionLog.length; normalizeChar(c); return c.fusionLog.length === n && n === 2; })()`));

// ═══ compêndio: nível inicial ═══
check('compêndio: o nível é o inicial; NÍVEL ATUAL só no demônio contratado', await ev(`(() => { const d = S.compendium.find(x => !x.test) || S.compendium[0];
  d.level = 9; S.compendium.forEach(compLevelSync); UI.sub.demons = 'comp'; UI.compSel = d.id; go('demons'); const t = document.getElementById('screen').innerText;
  return d.level === d.lvInit && !/NÍVEL ATUAL/.test(t) && /NV INICIAL/.test(t); })()`));
check('compêndio: mudar o nível inicial (mestre) muda o nível de consulta', await ev(`(() => { sessionStorage.setItem('mt-master', S.settings.masterHash);
  const d = S.compendium.find(x => x.id === UI.compSel); refresh(); const inp = document.querySelector('#screen [data-bind=lvInit]'); inp.value = 4; onBound(inp);
  sessionStorage.removeItem('mt-master'); return d.lvInit === 4 && d.level === 4; })()`));
check('contrato: nasce no nível inicial ou num maior, nunca menor', await ev(`(() => { const c = activeChar(); c.demons = []; const src = S.compendium.find(x => x.id === UI.compSel);
  ACT['dm-from-comp'](); document.getElementById('dmc').value = src.id; document.getElementById('dmc-lv').value = ''; ACT['dm-from-comp-ok']();
  ACT['dm-from-comp'](); document.getElementById('dmc').value = src.id; document.getElementById('dmc-lv').value = 7; ACT['dm-from-comp-ok']();
  ACT['dm-from-comp'](); document.getElementById('dmc').value = src.id; document.getElementById('dmc-lv').value = 1; ACT['dm-from-comp-ok']();
  return c.demons.map(d => d.level).join() === '4,7,4'; })()`));

// ═══ mantras ═══
check('livro: a seção Mantras saiu do livro e virou lista própria', await ev(`!bookChapters().some(c => c.title === 'Mantras') && dbMantras().length >= 20
  && dbMantras().some(m => m.name === 'Terror' && m.skills.length === 5 && m.skills[4].ap === 14)`));
check('Grimório: aba MANTRAS lista por tier; jogador não edita', await ev(`(() => { UI.sub.demons = 'mantra'; go('demons'); const s = document.getElementById('screen');
  return /TIER 1/.test(s.innerText) && /Demônio de Batalha/.test(s.innerText) && !s.querySelector('[data-act=mantra-edit]'); })()`));
check('Atma puxa o mantra da lista (uma vez só)', await ev(`(() => { const c = activeChar(); const lin = c.lineage; c.lineage = 'Atma Avatar'; c.mantras = []; refresh();
  const b = document.querySelector('#screen [data-act=mantra-take]'); if (!b) return 'sem botão'; b.click(); ACT['mantra-take']({ dataset: { arg: b.dataset.arg } });
  const ok = c.mantras.length === 1 && c.mantras[0].skills.every(s => s.paid === 0) && !!c.mantras[0].src; c.lineage = lin; return ok; })()`));
check('ficha do Atma: + MANTRA oferece a lista do Grimório', await ev(`(() => { const c = activeChar(); c.lineage = 'Atma Avatar'; c.mantras = []; ACT['mantra-add']();
  const sel = document.getElementById('mt-src'); sel.value = sel.options[1].value; ACT['mantra-add-ok'](); const ok = c.mantras.length === 1 && c.mantras[0].src === sel.value;
  c.lineage = 'Devil Summoner'; closeModal(); return ok; })()`));
check('mestre cria e edita mantra; voltar à lista do livro', await ev(`(() => { sessionStorage.setItem('mt-master', S.settings.masterHash); refresh();
  ACT['mantra-edit']({ dataset: { arg: '' } }); document.getElementById('mte-n').value = 'Teste X'; document.getElementById('mte-t').value = 3;
  document.getElementById('mte-s').value = 'Agi (5)\\nBufu (7 AP)'; ACT['mantra-edit-ok']({ dataset: { arg: '' } });
  const m = dbMantras().find(x => x.name === 'Teste X'); const ok = m && m.tier === 3 && m.skills.map(s => s.name + s.ap).join() === 'Agi5,Bufu7';
  delete S.db.mantras; sessionStorage.removeItem('mt-master'); refresh(); return ok && !dbMantras().some(x => x.name === 'Teste X'); })()`));

// ═══ gerador ═══
check('gerador: cada função gera uma ficha nível 1 válida (sem erro no validador)', await ev(`(() => { const bad = [];
  window.__genBad = bad; GEN_ROLES.forEach(r => LINEAGES.filter(L => !L.wip).forEach(L => { const c = diceQuiet(() => genChar({ role: r.k, lin: L.n, level: 1, demons: 'auto', items: 'sim' }));
    const v = validateChar(c).filter(x => x.s === 'bad'); if (v.length) bad.push(r.k + '/' + L.n + ': ' + v.map(x => x.t).join(' | '));
    if (c.skills.filter(s => !s.vant && !/^Mantra /.test(s.from || '')).length !== startSkillsOf(L) || (L.startMantra && c.mantras.length !== 1) || c.proficiencias.length !== 5 || Object.values(c.pericias).reduce((a, b) => a + b, 0) < 12) bad.push(r.k + '/' + L.n + ' estrutura'); }));
  return bad.length ? bad.slice(0, 3).join(' // ') : true; })()`) === true, await ev(`window.__genBad`));
check('gerador: função combina (Arcano tem skill Mágica; Bastião tem armadura)', await ev(`(() => { const a = diceQuiet(() => genChar({ role: 'magico', lin: 'Thenian', level: 1 }));
  const t = diceQuiet(() => genChar({ role: 'tanque', lin: 'Thenian', level: 1, items: 'sim' }));
  return a.skills.some(s => s.category === 'Mágica') && !a.skills.some(s => s.category === 'Física') && a.attrs.MAG >= a.attrs.FOR && t.equip.some(e => /Armadura|Escudo/.test(e.t)); })()`));
check('gerador: NPC nível 12 sobe pelo LEVEL UP (histórico, sem sujar o registro) e não fica na lista', await ev(`(() => { const n = S.chars.length, logN = S.log.length;
  const c = diceQuiet(() => genChar({ role: 'fisico', lin: 'Devil Summoner', level: 12, npc: true, demons: 'sim' }));
  const v = validateChar(c).filter(x => x.s === 'bad');
  return c.level === 12 && c.history.length === 11 && c.npc && S.chars.length === n && S.log.length === logN && !v.length || v.map(x => x.t).join(' | '); })()`) === true);
check('gerador: demônios "não" e itens "não" respeitados', await ev(`(() => { const c = diceQuiet(() => genChar({ lin: 'Devil Summoner', level: 5, demons: 'nao', items: 'nao' }));
  return !c.demons.length && !c.equip.length && !c.inventory.length; })()`));
check('gerador: tela gera, registra e põe no combate', await ev(`(() => { go('gerador'); UI.gen = null; const p = genOpts(); p.role = 'cura'; p.npc = true;
  document.querySelector('#screen [data-act=pg-go]').click(); const c = UI.genC; if (!c || !/Anjo da Guarda/.test(document.getElementById('screen').innerText)) return 'sem prévia';
  const n = S.chars.length; document.querySelector('#screen [data-act=pg-keep][data-arg=foe]').click();
  return S.chars.length === n + 1 && S.activeId === c.id && cmbState().list.some(x => x.kind === 'char' && x.ref === c.id && x.side === 'foe'); })()`));

check('fusão tripla: câmara de 3 tubos; 4+: círculo com as figuras no chão; sem imagem, quadro de receita', await ev(`(() => { const c = activeChar(); c.demons = [];
  const ds = ['Puck', 'Nekomata', 'Troll', 'Tengu'].map(own); const keep = { ...MT_ASSETS.fusion }; UI.sub.demons = 'fuse';
  const q = () => document.querySelector('#screen .cat-hero'); pick(...ds.slice(0, 3)); MT_ASSETS.fusion.chamber3 = ''; MT_ASSETS.fusion.circle = ''; go('demons');
  const none = /RECEITA ESPECIAL/.test(q().innerText); MT_ASSETS.fusion.chamber3 = 'data:image/png;base64,AA=='; MT_ASSETS.fusion.circle = 'data:image/png;base64,AA=='; refresh();
  const tri = q().querySelectorAll('.cat-chamber.tri .cat-tube').length === 3; pick(...ds); refresh();
  const circ = q().querySelectorAll('.cat-chamber.circ .cat-fig').length === 4 && !!q().querySelector('.cat-chamber.circ .cat-holo');
  Object.assign(MT_ASSETS.fusion, keep); UI.fu = null; return none && tri && circ || [none, tri, circ].join(); })()`) === true);

check('ficha sem COMP: + COMP NOVO cria o aparelho (não um demônio no compêndio)', await ev(`(() => { const c = activeChar(); const k = c.comp; c.comp = null; const n = S.compendium.length;
  UI.sub.status = 'equip'; go('status'); document.querySelector('#screen [data-act=compdev-new]').click(); const ok = !!c.comp && S.compendium.length === n; c.comp = k; refresh(); return ok; })()`));
await ev(`(() => { hideDice(); S.settings.dice = 'normal'; showDice([{ label: 'teste', dice: [{ s: 6, v: 3 }], total: 3 }], { slow: false }); return true; })()`);
await sleep(7500);
check('dados ficam na tela até fechar (não somem sozinhos)', await ev(`document.getElementById('dicetray').classList.contains('show')`));
check('tocar fora fecha os dados', await ev(`(() => { document.getElementById('screen').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !document.getElementById('dicetray').classList.contains('show'); })()`));
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
