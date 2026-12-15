// Ficha principal (retrato, skills com custo pela afinidade, armas, RD), limites de equipamento, proficiências,
// ficha impressa, ícone Perfurante, edições do mestre (efeitos, TdC, limites), imagens e capítulos novos no livro,
// modelo de demônio e limites propostos dos arquétipos.
//   node build.mjs && node tests/ficha.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · ficha e mestre');
const { ev, check, mouse, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
async function realClick(sel, i = 0) {
  const r = await ev(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  if (!r) throw new Error('não achei ' + sel);
  await mouse.click(r[0], r[1]); await sleep(160);
}
await ev(`(() => { window.__errs = []; const ce = console.error; console.error = function (...a) { __errs.push(a.map(String).join(' ').slice(0, 300)); return ce.apply(this, a); }; return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Kai'; c.archetype = 'Feiticeiro'; c.lineage = 'Devil Summoner'; c.mp = { cur: 50, max: 50 }; c.portrait = 'data:image/png;base64,iVBORw0KGgo='; S.chars.push(c); S.activeId = c.id; saveState(); return true; })()`);

// ═══ custo pela afinidade ═══
check('multiplicador: +1 nada, +2 −15%, +10 −75%, −1 +15%, −3 +45%', await ev(`affCostMult(1) === 1 && Math.abs(affCostMult(2) - 0.85) < 1e-9 && Math.abs(affCostMult(10) - 0.25) < 1e-9 && Math.abs(affCostMult(-1) - 1.15) < 1e-9 && Math.abs(affCostMult(-3) - 1.45) < 1e-9 && affCostMult(0) === 1`));
check('Agi (6 MP) com Fogo +4 custa 4; com Fogo −2 custa 8', await ev(`(() => { const c = activeChar(); const s = findSkill('Agi'); c.aff.Fogo.v = 4; const a = skillCost(c, s).mp; c.aff.Fogo.v = -2; const b = skillCost(c, s).mp; c.aff.Fogo.v = 0; return s.mp == 6 && a === 4 && b === 8; })()`));
check('USAR paga o custo já reduzido', await ev(`(() => { const c = activeChar(); c.aff.Fogo.v = 4; c.skills = [{ ...deep(findSkill('Agi')), slot: 'A' }]; c.mp.cur = 50; const o = useSkill(c, c.skills[0]); hideDice(); return c.mp.cur === 46 + (o.hit && o.hit.crit ? 1 : 0); })()`)); // crítico devolve 25% do custo
check('demônio também paga menos pela afinidade (e a ficha mostra)', await ev(`(() => { const c = activeChar(); const d = normalizeDemon(deep(S.compendium[0])); d.id = uid(); d.skills = [{ ...deep(findSkill('Agi')), slot: 'A' }]; d.aff.Fogo = { v: 10, rel: '' }; c.demons.push(d); UI.demonSel = d.id; UI.sub.demons = 'stock'; go('demons');
  const shown = [...document.querySelectorAll('.dsheet .skill .hd .ye span')].map(x => x.textContent); return skillCost(d, d.skills[0]).mp === 2 && shown.includes('MP 2'); })()`));

// ═══ ficha principal ═══
await ev(`(() => { go('status', 'resumo'); return true; })()`);
check('retrato aparece no topo da ficha', await ev(`document.querySelector('.hero-img img')?.getAttribute('src') === activeChar().portrait`));
check('skills na ficha: ícone, nome, custo calculado, TdC e rolar', await ev(`(() => { const r = document.querySelector('table.qsk tbody tr'); return !!r && !!r.querySelector('.qic img, .qic .ico, .qic span') && /Agi/.test(r.textContent) && /MP 4/.test(r.textContent) && !!r.querySelector('[data-act=skill-use]'); })()`));
const logN = await ev(`S.log.length`);
await realClick('table.qsk [data-act=skill-use]');
await ev(`(() => { hideDice(); return true; })()`);
check('⚡ ROLAR da ficha rola acerto e dano', await ev(`S.log.slice(${logN}).some(l => /Acerto/.test(l.h)) && S.log.slice(${logN}).some(l => /Agi/.test(l.h) && /dano/.test(l.h)) || S.log.slice(${logN}).some(l => /Falha|FALHA/.test(l.h))`));
check('Poder Único aparece na ficha principal', await ev(`/PODER ÚNICO/.test(document.getElementById('screen').textContent)`));

// ═══ equipamento: limites, RD, durabilidade, ataque rápido ═══
const addItem = n => `(() => { go('status', 'equip'); const s = document.getElementById('eq-pick'); s.value = ${JSON.stringify(n)}; ACT['eq-add'](); return true; })()`;
for (const n of ['Katana', 'Kotetsu', 'Punhal']) await ev(addItem(n));
check('3ª arma não fica equipada (máx. 2)', await ev(`(() => { const e = activeChar().equip; return e.length === 3 && e[0].equipped && e[1].equipped && !e[2].equipped && equipCount(activeChar()).arma === 2; })()`));
check('marcar a 3ª arma é recusado', await ev(`(() => { const box = document.querySelectorAll('[data-act-change=eq-toggle]')[2]; box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); return !activeChar().equip[2].equipped && !box.checked; })()`));
await ev(addItem('Armadura de Couro')); await ev(addItem('Roupa Revestida'));
check('só 1 armadura em efeito', await ev(`(() => { const e = activeChar().equip; return e[3].equipped && !e[4].equipped; })()`));
await ev(addItem('Tênis de Corrida')); await ev(addItem('Brinco de Aquarius')); await ev(addItem('Colar de Proteção'));
check('2 acessórios em efeito; o 3º fica guardado', await ev(`(() => { const e = activeChar().equip; return e[5].equipped && e[6].equipped && !e[7].equipped; })()`));
await ev(addItem('Pedra de Vida'));
check('consumível não fica equipado (checkbox desativada)', await ev(`(() => { const e = activeChar().equip; const box = document.querySelectorAll('[data-act-change=eq-toggle]')[8]; return !e[8].equipped && box.disabled; })()`));
check('fichas antigas com equipamento demais são corrigidas ao abrir', await ev(`(() => { const c = deep(activeChar()); c.equip.forEach(e => { e.equipped = true; }); normalizeChar(c); const n = equipCount(c); return n.arma === 2 && n.armadura === 1 && n.acessorio === 2 && !c.equip[8].equipped; })()`));
check('RD e durabilidade da armadura nos coeficientes', await ev(`(() => { go('status', 'resumo'); const t = document.getElementById('screen').textContent; const d = derived(activeChar()); return d.rd === '1d4' && /Redução de Dano/.test(t) && /Durabilidade/.test(t) && /150\\/150/.test(t); })()`));
check('ESQ e deslocamento dos acessórios entram nos coeficientes', await ev(`(() => { const c = activeChar(); const d = derived(c); const A = archetypeOf(c); return d.esq === A.esq + d.mod.AGI + 2 && d.move === 4 + Math.floor(d.attrs.AGI / 12) + Math.floor(d.attrs.FOR / 8) + 1; })()`));
check('bônus manual de RD soma', await ev(`(() => { const c = activeChar(); c.bonus.rd = 2; const ok = derived(c).rd === '1d4 + 2'; c.bonus.rd = 0; return ok; })()`));
check('painel EQUIPADO lista as armas com ATACAR', await ev(`document.querySelectorAll('[data-act=weapon-use]').length === 2 && /Armas 2\\/2/.test(document.getElementById('screen').textContent)`));
const logW = await ev(`S.log.length`);
await realClick('[data-act=weapon-use]');
await ev(`(() => { hideDice(); return true; })()`);
check('ATACAR com a Katana rola acerto (TEC) e dano', await ev(`(() => { const l = S.log.slice(${logW}).map(x => x.h).join(' '); return /Acerto · Katana \\(TEC\\)/.test(l) && (/Katana.*dano/.test(l) || /Falha|FALHA/.test(l)); })()`));
check('arma de punho acerta com FOR', await ev(`weaponHitAttr({ t: 'Armas de Punho' }) === 'FOR' && weaponHitAttr({ t: 'Armas Versáteis' }) === 'TEC' && weaponHitAttr({ t: 'Armas Leves', hit: 'AGI' }) === 'AGI'`));

// ═══ proficiências ═══
check('Montar, Automóveis, Aeronaves/Dirigíveis, Navegar e Estratégia existem', await ev(`['Montar', 'Automóveis', 'Aeronaves/Dirigíveis', 'Navegar', 'Estratégia'].every(n => PROFICIENCIAS.some(p => p.n === n)) && !PROFICIENCIAS.some(p => p.opts)`));
check('"Pilotar" antigo vira os três veículos', await ev(`(() => { const c = newChar(); delete c.profSplit; delete c.profVeh; c.proficiencias = ['Pilotar']; normalizeChar(c);
  return ['Automóveis', 'Aeronaves/Dirigíveis', 'Navegar'].every(n => c.proficiencias.includes(n)) && c.proficiencias.length === 3; })()`));
check('"Dirigir" já separado vira Automóveis', await ev(`(() => { const c = newChar(); delete c.profVeh; c.proficiencias = ['Dirigir']; normalizeChar(c); return c.proficiencias.join() === 'Automóveis'; })()`));
check('aba PERÍCIAS mostra as proficiências novas', await ev(`(() => { go('status', 'per'); const t = document.getElementById('screen').textContent; return /Montar/.test(t) && /Navegar/.test(t) && /Estratégia/.test(t); })()`));

// ═══ ficha impressa ═══
check('PERFIL tem sexo, peso, altura, arcana e traços', await ev(`(() => { go('status', 'notes'); return ['sexo', 'peso', 'altura', 'arcana', 'tracos', 'antecedente', 'vinculos', 'ideais'].every(k => !!document.querySelector('[data-bind=' + k + ']')); })()`));
check('ficha impressa: identidade, 8 atributos, 5 secundários e 18 elementos com ícone', await ev(`(() => { const c = activeChar(); c.sexo = 'M'; c.arcana = 'Torre'; c.tracos = 'Calmo'; const box = document.createElement('div'); box.innerHTML = printSheetHTML(c);
  const t = box.textContent; return /Kai/.test(t) && /Torre/.test(t) && /Calmo/.test(t) && box.querySelectorAll('.ps-at').length === 8 && box.querySelectorAll('.ps-sec').length === 5 && box.querySelectorAll('.ps-el').length === 18 && box.querySelectorAll('.ps-eli img').length === 18 && /RD/.test(t) && !!box.querySelector('.ps-pic img'); })()`));
check('IMPRIMIR monta a ficha e chama a impressão', await ev(`(async () => { let called = false; const p = window.print; window.print = () => { called = true; }; ACT.print(); ACT['print-go'](); await new Promise(r => setTimeout(r, 300)); window.print = p;
  const ok = called && document.body.classList.contains('print-sheet') && !!document.querySelector('#printsheet .ps'); window.dispatchEvent(new Event('afterprint')); return ok && !document.body.classList.contains('print-sheet'); })()`));

// ═══ ícone Perfurante sem fundo ═══
check('ícone Perfurante tem o canto transparente', await ev(`new Promise(r => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const a = g.getImageData(1, 1, 1, 1).data[3], mid = g.getImageData(im.width / 2, im.height / 2, 1, 1).data[3]; r(a === 0 && mid === 255); }; im.onerror = () => r(false); im.src = MT_ASSETS.icons.Perfurante; })`));

// ═══ limites propostos ═══
check('todos os arquétipos têm tabela do livro', await ev(`MT_BOOK.archetypes.every(a => { const x = archLimits(a); return x.src === 'livro' && ['Física', 'Mágica', 'Efeito', 'Suporte'].every(k => x.lim[k].length === 6); })`));
check('cada arquétipo tem a sua categoria principal (tier 6)', await ev(`archLimits({ name: 'Polímata' }).lim['Física'][5] === 18 && archLimits({ name: 'Feiticeiro' }).lim['Mágica'][5] === 18 && archLimits({ name: 'Trapaceiro' }).lim['Efeito'][5] === 18 && archLimits({ name: 'Batedor' }).lim['Mágica'][0] === 3`));
check('validador aplica a tabela do Feiticeiro', await ev(`(() => { const c = activeChar(); c.skills = [{ name: 'Agidyne', category: 'Mágica', tier: 4, slot: 'A' }, { name: 'X', category: 'Física', tier: 2, slot: 'A' }]; const r = validateChar(c); return r.some(x => x.s === 'bad' && /Feiticeiro/.test(x.t) && /X \\(Física T2/.test(x.t)); })()`));
check('aba LIMITE POR NÍVEL mostra as 5 tabelas', await ev(`(() => { go('skills'); UI.sub.skills = 'limits'; refresh(); return document.querySelectorAll('#screen table').length === 5 && !/PROPOSTA/.test(document.getElementById('screen').textContent); })()`));

// ═══ mestre ═══
check('sem senha não edita efeitos', await ev(`(() => { const o = scopeObj(Object.assign(document.createElement('div'), { innerHTML: '<i data-scope="effectdb:0"><b></b></i>' }).querySelector('b')); return o === null; })()`));
await ev(`(() => { go('gm'); document.getElementById('mpw').value = 'oddloop'; return true; })()`);
await realClick('.lockbox button[type=submit]'); await sleep(300);
check('mestre entra', await ev(`isMaster()`));
check('mestre edita um efeito de status (vale na ficha)', await ev(`(() => { UI.sub.gm = 'effects'; refresh(); const inp = document.querySelector('[data-scope="effectdb:3"] [data-bind=lim]'); inp.value = 5; inp.dispatchEvent(new Event('change', { bubbles: true }));
  return effectLimit(effectDef('Veneno')) === 5 && !!S.db.effects && dbEffects()[3].lim === 5; })()`));
check('mestre edita a tabela de TdC', await ev(`(() => { UI.sub.gm = 'tdc'; refresh(); const inp = document.querySelector('[data-scope="tdcdb:0"] [data-bind="1"]'); inp.value = '+1'; inp.dispatchEvent(new Event('change', { bubbles: true })); return dbTdc()[0][1] === '+1' && TDC_BOOK[0][1] === '0'; })()`));
check('mestre edita os limites (vira tabela do mestre)', await ev(`(() => { UI.sub.gm = 'limits'; refresh(); const inp = document.querySelector('[data-scope="limitdb:Feiticeiro"] [data-bind="Física.1"]'); inp.value = 4; inp.dispatchEvent(new Event('change', { bubbles: true }));
  const x = archLimits({ name: 'Feiticeiro' }); return x.src === 'mestre' && x.lim['Física'][1] === 4 && x.lim['Mágica'][5] === 18; })()`));
check('itens: o mestre define RD, ESQ e atributo de acerto', await ev(`(() => { UI.sub.gm = 'items'; refresh(); return !!document.querySelector('[data-scope^=itemdb] [data-bind=armor]') && !!document.querySelector('[data-scope^=itemdb] [data-bind=hit]') && !!document.querySelector('[data-scope^=itemdb] [data-bind=esq]'); })()`));
check('desfazer as tabelas volta ao livro', await ev(`(() => { ACT['limdb-reset']({ dataset: { arg: 'Feiticeiro' } }); delete S.db.effects; delete S.db.tdc; return archLimits({ name: 'Feiticeiro' }).src === 'livro' && effectLimit(effectDef('Veneno')) === 0; })()`));

// ═══ livro: imagens e capítulos novos ═══
check('linha ![legenda](link) vira imagem no livro', await ev(`(() => { const b = bookBlocks('Intro do capítulo bem comprida para ser parágrafo.\\n\\n![Um mapa](https://exemplo.com/m.png)'); return b.some(x => x.t === 'img' && x.src === 'https://exemplo.com/m.png' && x.v === 'Um mapa'); })()`));
check('+ IMAGEM: o mestre prende uma imagem numa seção', await ev(`(() => { go('book'); const ch = bookChapters().find(c => c.name === 'Sistema de Combate'); UI.bookCh = ch.i; refresh(); ACT['bimg-add']({ dataset: { arg: String(ch.i) } });
  document.getElementById('bi-at').value = 'Morte'; document.getElementById('bi-cap').value = 'Caído'; document.getElementById('bi-url').value = 'https://exemplo.com/morte.png'; ACT['bimg-url']({ dataset: { arg: String(ch.i) } });
  const sec = [...document.querySelectorAll('.book .bsec')].find(s => s.querySelector('.bsh').textContent === 'Morte'); return !!sec?.querySelector('figure.bimg img[src="https://exemplo.com/morte.png"]') && /Caído/.test(sec.querySelector('figcaption').textContent); })()`));
check('enviar arquivo de imagem (reduzido) funciona', await ev(`(async () => { const ch = bookChapters()[UI.bookCh]; ACT['bimg-add']({ dataset: { arg: String(ch.i) } }); const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1200; cv.getContext('2d').fillRect(0, 0, 50, 50);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')); const f = new File([blob], 'x.png', { type: 'image/png' }); const inp = document.querySelector('[data-act-change=bimg-file]'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  for (let i = 0; i < 30 && bookImgs(ch.title).length < 2; i++) await new Promise(r => setTimeout(r, 100)); const im = bookImgs(ch.title)[1]; return !!im && /^data:image/.test(im.src) && im.at === ''; })()`));
check('mestre tira a imagem', await ev(`(() => { const ch = bookChapters()[UI.bookCh]; const id = bookImgs(ch.title)[0].id; ACT['bimg-del']({ dataset: { arg: ch.title + '|' + id } }); document.querySelector('[data-act=confirm-yes]').click(); return bookImgs(ch.title).length === 1; })()`));
check('jogador não vê os botões de imagem', await ev(`(() => { const m = S.master; S.master = false; const fn = window.isMaster; refresh(); const ok = !isMaster() ? !document.querySelector('[data-act=bimg-add]') && !document.querySelector('.bimg-del') : true; S.master = m; refresh(); return ok; })()`));
check('novo capítulo pelo modelo entra dentro do pai', await ev(`(() => { ACT['book-new'](); document.getElementById('bn-title').value = 'Facções'; document.getElementById('bn-parent').value = 'Sobre o Mundo:'; document.getElementById('bn-tpl').checked = true; ACT['book-new-ok']();
  const chs = bookChapters(); const ch = chs.find(c => c.name === 'Facções'); const pi = chs.findIndex(c => c.title === 'Sobre o Mundo:');
  closeModal(); return !!ch && ch.custom && ch.parent === 'Sobre o Mundo:' && ch.i > pi && chs[ch.i - 1].title === 'Sobre o Mundo:' || chs[ch.i - 1]?.parent === 'Sobre o Mundo:'; })()`));
check('o modelo mostra cada formato do livro', await ev(`(() => { const ch = bookChapters().find(c => c.name === 'Facções'); const t = ch.blocks.map(b => b.t); return ['h3', 'opt', 'stats', 'li', 'perk', 'table', 'img'].every(k => t.includes(k)) && ch.blocks.find(b => b.t === 'perk').peso === 1; })()`));
check('editar o capítulo novo (título e texto)', await ev(`(() => { const ch = bookChapters().find(c => c.name === 'Facções'); ACT['book-edit']({ dataset: { arg: String(ch.i) } }); document.getElementById('bk-title').value = 'Facções de Tóquio'; document.getElementById('bk-text').value = 'Texto novo.';
  ACT['book-save']({ dataset: { arg: String(ch.i) } }); const n = bookChapters().find(c => c.name === 'Facções de Tóquio'); return !!n && n.text === 'Texto novo.'; })()`));
check('apagar o capítulo novo', await ev(`(() => { const ch = bookChapters().find(c => c.name === 'Facções de Tóquio'); ACT['book-del']({ dataset: { arg: String(ch.i) } }); document.querySelector('[data-act=confirm-yes]').click(); return !bookChapters().some(c => c.name === 'Facções de Tóquio') && !(S.db.bookNew || []).length; })()`));

// ═══ modelo de demônio ═══
check('+ DO MODELO cria um demônio de exemplo com o roteiro', await ev(`(() => { UI.sub.demons = 'comp'; go('demons'); const n = S.compendium.length; document.querySelector('[data-act=comp-template]').click(); const d = S.compendium[S.compendium.length - 1];
  return S.compendium.length === n + 1 && /MODELO DE DEMÔNIO/.test(d.notes) && d.skills.length >= 2 && d.skills.every(s => s.learn) && d.aff.Gelo.rel === 'Fraq' && /MODELO DE DEMÔNIO/.test(document.querySelector('.dsheet [data-bind=notes]').value); })()`));
check('regras novas no texto do livro (custo, proficiências, itens, limites, nível)', await ev(`(() => { const tx = n => bookChapters().find(c => c.title === n).text; return /Custo e Afinidade/.test(tx('Habilidades:')) && /Estratégia/.test(tx('Proficiências')) && /Navegar/.test(tx('Proficiências')) && /Equipamento em uso/.test(tx('Equipamentos')) && !/Soco Inglês|Sig Sauer/.test(tx('Equipamentos')) && !/Agilao|Bufula/.test(tx('Habilidades:')) && /SKILLS → ITENS/.test(tx('Itens')) && /Tiers e Limite por Nível/.test(tx('Habilidades:')) && /Redução de Dano \\(RD\\)/.test(tx('Armaduras')) && ['Polímata', 'Batedor', 'Feiticeiro', 'Trapaceiro', 'Guardião'].every(a => /Limitações de Skills/.test(tx(a))) && /nível par/.test(tx('Aumentando de nível')) && /No nível 20/.test(tx('Aumentando de nível')) && !/ADENDO|app/i.test(tx('Aumentando de nível')); })()`));

check('telas sem NaN/undefined', await ev(`(() => { const bad = []; for (const s of ['home', 'status', 'demons', 'skills', 'dice', 'combat', 'book', 'gm', 'system']) { go(s); const t = document.getElementById('screen').innerText; const m = t.match(/\\bNaN\\b|undefined|\\[object Object\\]/); if (m) bad.push(s + ': ' + t.slice(Math.max(0, m.index - 40), m.index + 20)); } for (const k of ['resumo', 'equip', 'per', 'notes', 'skills']) { go('status', k); const t = document.getElementById('screen').innerText; const m = t.match(/\\bNaN\\b|undefined|\\[object Object\\]/); if (m) bad.push(k + ': ' + t.slice(Math.max(0, m.index - 40), m.index + 20)); } return bad.length ? bad : true; })()`) === true, await ev(`(() => { const bad = []; for (const k of ['resumo', 'equip', 'per', 'notes', 'skills']) { go('status', k); const t = document.getElementById('screen').innerText; const m = t.match(/\\bNaN\\b|undefined|\\[object Object\\]/); if (m) bad.push(k + ': ' + t.slice(Math.max(0, m.index - 60), m.index + 20)); } return bad; })()`));
check('nenhum erro de console', (await ev(`__errs`)).length === 0, await ev(`__errs`));
await app.finish();
