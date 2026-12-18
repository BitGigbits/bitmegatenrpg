// Teste de ponta a ponta do COMP: telas, criação, ficha, nível, demônios, combate, dados, mestre, livro, backup e celular.
//   node build.mjs && node tests/app.test.mjs [pasta-para-prints]
import fs from 'fs';
import path from 'path';
import { openApp } from './lib/app.mjs';

const shots = process.argv[2];
const app = await openApp('COMP Megami Tensei');
const { ev, check, send, mouse, sleep } = app;
async function shot(name) {
  if (!shots) return;
  await sleep(450); // deixa os dados assentarem
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, name + '.png'), Buffer.from(r.result.data, 'base64'));
}
// programas da barra: se o botão não está no modo atual (SESSÃO/PREPARO/CONSULTA), troca para o modo que o tem, como o jogador faria
const modeFor = sel => { const m = sel.match(/^\[data-act=go\]\[data-arg=([\w|]+)\]$/); return m ? `if (!document.querySelector(${JSON.stringify(sel)})) { const o = MODES.find(([id]) => modeHas(id, '${m[1]}')); if (o) document.querySelector('#cmdbar [data-act=mode][data-arg=' + o[0] + ']').click(); }` : ''; };
const click = sel => ev(`(() => { ${modeFor(sel)} const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('não achei ${sel.replace(/'/g, '')}'); e.click(); return true; })()`);
const screenErr = () => ev(`!!document.querySelector('#screen h2.rd') && document.querySelector('#screen').textContent.includes('ERRO NO PROGRAMA')`);
// clique de verdade (mouse), como um jogador: rola até o elemento e aperta no meio dele
async function realClick(sel, i = 0) {
  const r = await ev(`(() => { ${modeFor(sel)} const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
  if (!r) throw new Error('não achei ' + sel);
  await mouse.click(r[0], r[1]); await sleep(120);
}
async function typeInto(sel, text) { await realClick(sel); await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.select && e.select(); return true; })()`); await send('Input.insertText', { text }); await sleep(40); }

// regras básicas
check('modificador: 10 → 0, 11 → +1, 15 → +3, 1 → −5, 30 → +10,5', await ev(`[MT.attrMod(10), MT.attrMod(11), MT.attrMod(15), MT.attrMod(1), MT.attrMod(30)].join()`) === '0,1,3,-5,10.5');
check('livro: 5 arquétipos, 8 linhagens, 180 habilidades', await ev(`MT_BOOK.archetypes.length === 5 && LINEAGES.length === 8 && MT_BOOK.skills.length === 180`));
check('fórmula usa modificador e afinidade', await ev(`(() => { const r = MT.evalFormula('2 + MAG + Fogo', { attrs: { MAG: 15 }, aff: { Fogo: { v: 2 } } }); return r.total === 7; })()`));
check('fórmula com multiplicador 1.5*MAG', await ev(`MT.evalFormula('1.5*MAG', { attrs: { MAG: 15 }, aff: {} }).total === 4.5`));
check('arredondamento do livro: 4,4 → 4; 4,5 → 4,5; 4,6 → 5', await ev(`[roundMT(4.4), roundMT(4.5), roundMT(4.6)].join() === '4,4.5,5'`));
check('EXP zera a cada nível: 1→100, 2→350, 21→350000', await ev(`expToNext(1) === 100 && expToNext(2) === 350 && expToNext(21) === 350000`));
check('marco "35 de VIT ou MAG e 30 de AGI"', await ev(`marcoMet('35 de VIT ou MAG e 30 de AGI', { VIT: 10, MAG: 35, AGI: 30 }) && !marcoMet('35 de VIT ou MAG e 30 de AGI', { VIT: 35, MAG: 0, AGI: 29 })`));
check('SHA-256 correto ("abc")', await ev(`MT.sha256('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'`));
check('senhas do mestre e de administrador conferem', await ev(`MT.passHash('oddloop') === MASTER_HASH_DEFAULT && MT.passHash('22895142') === ADMIN_HASH && MT.passHash('x') !== MASTER_HASH_DEFAULT`));
check('Pesquisa saiu da lista fixa e tem 4 ramificações', await ev(`!PERICIAS.some(p => p.n === 'Pesquisa') && PESQUISA_AREAS.length === 4`));

// compêndio do documento do autor
check('compêndio semeado com os 19 demônios do documento', await ev(`MT.S.compendium.length === 19 && ['Cu Sith','Yama','Orc','Skeleton'].every(n => MT.S.compendium.some(d => d.name === n))`));
check('retratos e ícones vieram do documento', await ev(`MT.S.compendium.filter(d => (demonImg(d) || '').startsWith('data:image')).length >= 9 && AFFS.every(a => (iconSrc(a) || '').startsWith('data:image'))`));
check('Cu Sith: raça Beast, traços e habilidades com tier', await ev(`(() => { const d = MT.S.compendium.find(x => x.name === 'Cu Sith'); return d.sub === 'Beast' && d.traits.length > 0 && d.skills.length > 0; })()`));
check('retrato guardado como referência (não incha o armazenamento)', await ev(`MT.S.compendium.every(d => !d.img || !d.img.startsWith('data:') )`));

// todas as telas abrem
check('programas por modo: SESSÃO, PREPARO e CONSULTA', await ev(`(() => { const list = () => [...document.querySelectorAll('#cmdbar [data-act=go]')]
    .map(b => b.dataset.arg + ':' + b.textContent.replace('🔒', '').trim()).join(','); const out = {};
  for (const m of ['sessao', 'preparo', 'consulta']) { ACT.mode({ dataset: { arg: m } }); out[m] = list(); }
  return out.sessao === 'status:FICHA,sim:SIMULADOR,demons:GRIMÓRIO' && out.preparo === 'home:GRUPO,create:CRIAR PERS.,status:FICHA,demons:GRIMÓRIO,gm:ÁREA DO MESTRE'
    && out.consulta === 'skills:SKILLS,book:LIVRO,demons|comp:COMPÊNDIO'; })()`),
  await ev(`[...document.querySelectorAll('#cmdbar [data-act=go]')].map(b => b.dataset.arg + ':' + b.textContent.trim()).join(' | ')`));
for (const s of ['home', 'status', 'create', 'demons', 'skills', 'sim', 'book', 'gm']) {
  await click(`[data-act=go][data-arg=${s}]`); await sleep(60);
  check(`tela ${s} abre sem erro (sem personagem)`, !(await screenErr()));
}
check('nomes antigos levam ao Simulador e ao Menu', await ev(`(() => { go('dice'); const a = UI.screen === 'sim' && UI.sub.sim === 'dados'; go('combat'); const b = UI.screen === 'sim' && UI.sub.sim === 'lutar'; go('system'); const c = UI.screen === 'home'; return a && b && c; })()`));
check('Simulador tem DADOS e LUTAR', await ev(`(() => { go('sim'); return !!document.querySelector('[data-act=sim-tab][data-arg=dados]') && !!document.querySelector('[data-act=sim-tab][data-arg=lutar]'); })()`));
check('Menu traz backup, preferências e Sobre/Interpretações recolhidos', await ev(`(() => { go('home'); const f = [...document.querySelectorAll('#screen details.fold')]; return f.length >= 2 && f.every(d => !d.open) && /BACKUP/i.test(document.getElementById('screen').textContent) && /PREFER/i.test(document.getElementById('screen').textContent) && !document.querySelector('#screen [data-act=sys-wipe]'); })()`));
check('Skills tem a lista de itens para consulta', await ev(`(() => { go('skills'); UI.sub.skills = 'items'; refresh(); const t = document.getElementById('screen').textContent; const ok = /Soco Inglês/.test(t) && /ARMAS DE FOGO/.test(t) && !document.querySelector('[data-act=item-ref-edit]'); UI.sub.skills = 'db'; return ok; })()`));
check('Sistema: Habilidades explica as regras sem listar cada skill', await ev(`(() => { const ch = bookChapters().find(c => c.title === 'Habilidades:'); return /Custo e Afinidade/.test(ch.text) && /BANCO DE HABILIDADES/.test(ch.text) && !/Agilao/.test(ch.text); })()`));
await click('[data-act=go][data-arg=gm]');
check('área do mestre trancada sem senha', await ev(`!!document.querySelector('.lockbox #mpw') && !document.getElementById('gen-lv')`));
await shot('01-gm-lock');
await click('[data-act=go][data-arg=home]');
await shot('02-home');

// criação: cliques e digitação de verdade (era aqui que o personagem não chegava ao COMP)
await realClick('[data-act=go][data-arg=create]');
await realClick('[data-act=wiz-next]');
check('passo 1 sem nome: não deixa avançar e mostra pendência', await ev(`WIZ.step === 0 && !!document.querySelector('.blockbox')`));
await typeInto('input[data-bind="c.name"]', 'Kaito');
await realClick('[data-act=wiz-next]');
check('digitar o nome e clicar AVANÇAR avança de primeira', await ev(`WIZ.step === 1 && WIZ.c.name === 'Kaito'`), await ev(`WIZ.step`));
await realClick('[data-act=wiz-next]');
check('passo 2 sem rolar: AVANÇAR bloqueado', await ev(`WIZ.step === 1 && !!document.querySelector('.blockbox .okmaster')`));
await realClick('.okmaster input');
await realClick('[data-act=wiz-next]');
check('com a caixinha "o mestre autorizou" o passo libera', await ev(`WIZ.step === 2`));
await realClick('[data-act=wiz-prev]');
await realClick('.okmaster input');
check('desmarcar a autorização volta a travar', await ev(`!WIZ.override[1]`));
await ev(`(() => { WIZ.c.lineage = 'Devil Summoner'; WIZ.c.archetype = 'Polímata'; saveState(); refresh(); return true; })()`);
await realClick('[data-act=wiz-roll]');
check('8 valores de atributo entre 2 e 12', await ev(`WIZ.vals.length === 8 && WIZ.vals.every(v => v >= 2 && v <= 12)`));
check('bandeja mostra os 40 d6 com calma', await ev(`(() => { const t = document.getElementById('dicetray'); return t.classList.contains('show') && t.classList.contains('slow') && t.querySelectorAll('.die3.d6').length === 40 && t.querySelectorAll('.die3.drop').length === 24; })()`));
await shot('03-wizard-dice');
for (let i = 0; i < 8; i++) { await realClick(`[data-act=wiz-pickval][data-arg="${i}"]`); await realClick('[data-act=wiz-assign]', i); }
check('atribuição por toque: 8 atributos com valor', await ev(`Object.keys(WIZ.assign).length === 8`));
for (const k of ['FOR', 'VIT', 'TEC', 'AGI', 'INT']) await typeInto(`input[data-bind="points.${k}"]`, '5');
await realClick('[data-act=wiz-next]');
check('passo 3 alcançado', await ev(`WIZ.step === 2`));
check('25 pontos distribuídos pelos campos (o último confirma ao clicar AVANÇAR)', await ev(`ATTR_KEYS.reduce((s, k) => s + num(WIZ.points[k]), 0) === 25`));
check('aumento do arquétipo mostra atributo e modificador antes → depois', await ev(`document.querySelectorAll('.bopt .bchg').length > 0 && !!document.querySelector('.attrprev tr.chg')`));
await realClick('[data-act=wiz-hp]');
check('HP inicial rolado', await ev(`WIZ.hpDice.total > 0 && WIZ.mpDice.total > 0`));
await shot('04-wizard-arch');
await ev(`(() => { WIZ.c.vantagens = ['Arauto do Crítico']; saveState(); refresh(); return true; })()`);
await realClick('[data-act=wiz-next]');
await ev(`(() => { const c = WIZ.c; c.pericias = { 'Aeróbico': 1, 'Fortitude': 1, 'Lábia': 2, 'Percepção': 2, 'Iniciativa': 3 }; c.proficiencias = ['Armas Versáteis','Armas de Fogo','Escudo','Idiomas','Avaliação']; saveState(); refresh(); return true; })()`);
await ev(`(() => { document.getElementById('pesq-new').value = 'Forense'; return true; })()`);
await realClick('[data-act=pesq-add]');
await ev(`(() => { WIZ.c.pesquisa[0].lv = 3; saveState(); refresh(); return true; })()`);
check('Pesquisa: área Forense como perícia própria', await ev(`MT.periciaList(WIZ.c).some(p => p.n === 'Pesquisa: Forense')`));
check('passo 4 sem pendências', await ev(`wizProblems(3).length === 0`), await ev(`wizProblems(3)`));
await realClick('[data-act=wiz-next]');
await ev(`(() => { WIZ.aff.prot = 'Fogo'; return true; })()`);
await click('[data-act=wiz-aff-phys]'); await click('[data-act=wiz-aff-count]'); await click('[data-act=wiz-aff-res]'); await click('[data-act=wiz-aff-weak]');
check('relação elemental: resistência e fraqueza aplicadas', await ev(`Object.values(WIZ.c.aff).some(a => a.rel && a.rel !== 'Fraq') && Object.values(WIZ.c.aff).some(a => a.rel === 'Fraq')`));
check('fraqueza nunca no elemento protegido', await ev(`WIZ.c.aff.Fogo.rel !== 'Fraq'`));
await ev(`(() => { ['Fogo','Gelo','Terra'].forEach(n => { WIZ.aff.posPick.push(n); }); wizApplyAff(); refresh(); return true; })()`);
await click('[data-act=wiz-aff-pos]');
await ev(`(() => { ['Luz','Escuridão'].forEach(n => WIZ.aff.negPick.push(n)); wizApplyAff(); refresh(); return true; })()`);
await click('[data-act=wiz-aff-neg]');
check('afinidade travada (+2) não foi reduzida', await ev(`WIZ.aff.negRoll.every(r => !WIZ.aff.posPick.includes(r.el))`));
await shot('05-wizard-aff');
await realClick('[data-act=wiz-next]');
check('seletor de habilidade da criação tem busca (lista de sugestões)', await ev(`document.getElementById('wsk').tagName === 'INPUT' && document.querySelectorAll('#wsk-list option').length > 10`));
await ev(`(() => { document.getElementById('wsk').value = 'ag'; return true; })()`);
await realClick('[data-act=wiz-skill-add]');
check('busca por parte do nome não adivinha (precisa escolher da lista)', await ev(`WIZ.c.skills.length === 0`));
await ev(`(() => { document.getElementById('wsk').value = wizSkillLabel(wizSkillPool()[0]); return true; })()`);
await realClick('[data-act=wiz-skill-add]');
check('limite de habilidades da linhagem: 1/1 trava o botão', await ev(`WIZ.c.skills.length === 1 && document.querySelector('[data-act=wiz-skill-add]').disabled`));
await realClick('[data-act=wiz-next]');
check('revisão sem pendências', await ev(`wizProblems().length === 0`), await ev(`wizProblems()`));
await realClick('[data-act=wiz-finish]');
check('personagem registrado e ativo', await ev(`MT.S.chars.length === 1 && activeChar().name === 'Kaito'`));
check('personagem continua lá depois de salvar', await ev(`(() => { saveState(true); return JSON.parse(localStorage.getItem(STORE_KEY)).chars[0].name === 'Kaito'; })()`));
check('Devil Summoner começa com 1000 de MAGn', await ev(`activeChar().magn.max === 1000 && activeChar().magn.cur === 1000`));
check('DEF/ESQ = base do Polímata + modificador', await ev(`(() => { const c = activeChar(), d = derived(c); return d.def === 24 + attrMod(c.attrs.VIT) && d.esq === 25 + attrMod(c.attrs.AGI); })()`));
await shot('06-status');

// abas da ficha
for (const t of ['resumo', 'aff', 'per', 'skills', 'equip', 'lin', 'notes']) {
  await click(`[data-act=sheet-tab][data-arg=${t}]`); await sleep(40);
  check(`aba ${t} da ficha sem erro`, !(await screenErr()));
  if (t === 'aff') { check('tabela de afinidades: 2 linhas de 9 com ícone', await ev(`[...document.querySelectorAll('.afft .affrow')].map(r => r.querySelectorAll('.ac img.ai').length).join() === '9,9'`)); await shot('07-aff'); }
  if (t === 'per') check('ficha mostra a Pesquisa: Forense', await ev(`document.querySelector('#screen').textContent.includes('Forense')`));
  if (t === 'skills') await shot('08-skills');
  if (t === 'lin') await shot('08b-lineage');
  if (t === 'notes') await shot('08c-perfil');
}
await click('[data-act=sheet-tab][data-arg=resumo]');
await ev(`(() => { const i = document.querySelector('input[data-bind="attrs.FOR"]'); i.value = 20; i.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
check('editar atributo pela ficha salva no estado', await ev(`activeChar().attrs.FOR === 20`));
check('marco "20 de FOR" do Polímata liberado', await ev(`marcosOf(activeChar()).find(m => m.req === '20 de FOR').met`));

// usar habilidade
await ev(`(() => { const c = activeChar(); c.skills.push({ ...MT_BOOK.skills.find(s => s.name === 'Agi'), slot: 'A' }); c.mp.cur = 30; c.mp.max = 30; saveState(); return true; })()`);
const mpBefore = await ev(`activeChar().mp.cur`);
await ev(`(() => { const c = activeChar(); MT.useSkill(c, c.skills.find(s => s.name === 'Agi')); return true; })()`);
check('usar Agi gasta 6 de MP (25% volta só em crítico)', await ev(`activeChar().mp.cur`) - mpBefore <= -4);
check('o registro mostra a execução', await ev(`MT.S.log.some(l => l.h.includes('Agi'))`));

// subir de nível
await ev(`(() => { activeChar().exp = 150; return true; })()`);
await click('[data-act=levelup]');
await click('[data-act=lv-pick][data-arg=AGI]'); await click('[data-act=lv-pick][data-arg=AGI]');
await click('[data-act=lv-random]'); await click('[data-act=lv-hp]');
// nível par: +1 de afinidade num elemento à escolha
await ev(`(() => { const s = document.querySelector('[data-act-change=lv-aff]'); s.value = 'Fogo'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
await shot('09-levelup');
const agi = await ev(`activeChar().attrs.AGI`);
await sleep(1300); await click('[data-act=lv-ok]');
check('nível 2, EXP zerou para 50', await ev(`activeChar().level === 2 && activeChar().exp === 50`));
check('AGI subiu pelo menos 2', (await ev(`activeChar().attrs.AGI`)) >= agi + 2);
check('MAGn máximo do Devil Summoner no nível 2 = 1500', await ev(`activeChar().magn.max === 1500`));

// porta da morte
await ev(`(() => { const c = activeChar(); c.hp.cur = -2; applyHpState(c); saveState(); refresh(); return true; })()`);
check('HP negativo deixa caído', await ev(`activeChar().death.down === true`));
await click('[data-act=death-round]');
check('início da rodada: teste + sangramento', await ev(`activeChar().hp.cur < -2 || activeChar().death.stable`));
await ev(`(() => { const c = activeChar(); c.hp.cur = -c.hp.max; applyHpState(c); return true; })()`);
check('chegar a −HP máximo mata', await ev(`activeChar().death.dead === true`));
await click('[data-act=death-reset]');

// mestre: senha
await click('[data-act=go][data-arg=gm]');
await ev(`(() => { document.getElementById('mpw').value = 'errada'; return true; })()`);
await click('.lockbox button[type=submit]');
check('senha errada não libera', await ev(`!MT.isMaster() && !!document.querySelector('.lockbox')`));
await ev(`(() => { document.getElementById('mpw').value = 'oddloop'; return true; })()`);
await click('.lockbox button[type=submit]');
check('senha "oddloop" libera a área do mestre', await ev(`MT.isMaster() && !!document.getElementById('gen-lv')`));

// demônios
await ev(`(() => { hideDice(); document.getElementById('gen-lv').value = 4; return true; })()`);
await click('[data-act=gen-go]');
check('gerador cria demônio nível 4 com skills', await ev(`UI.genOut.level === 4 && UI.genOut.skills.length > 0 && UI.genOut.hp.max > 0 && UI.genOut.defBase === 22`));
check('gerador não enche a bandeja de dados', await ev(`!document.getElementById('dicetray').classList.contains('show')`));
await shot('10-gm');
await click('[data-act=gen-save][data-arg=char]');
await click('[data-act=gen-save][data-arg=comp]');
check('compêndio agora com 20', await ev(`MT.S.compendium.length === 20`));
for (const t of ['items', 'icons', 'races', 'pass']) { await click(`[data-act=gm-tab][data-arg=${t}]`); check(`aba ${t} do mestre abre`, !(await screenErr())); if (t === 'icons') await shot('11-gm-icons'); }
// trocar a senha exige a de administrador
await ev(`(() => { pw = id => document.getElementById(id); pw('pw-admin').value = 'errada'; pw('pw-new').value = 'nova123'; pw('pw-new2').value = 'nova123'; return true; })()`);
await click('[data-act-submit=pass-change] button[type=submit]');
check('sem a senha de administrador a senha não muda', await ev(`MT.S.settings.masterHash === MASTER_HASH_DEFAULT`));
await ev(`(() => { pw('pw-admin').value = '22895142'; pw('pw-new').value = 'nova123'; pw('pw-new2').value = 'nova123'; return true; })()`);
await click('[data-act-submit=pass-change] button[type=submit]');
check('senha nova curta (menos de 10) é recusada', await ev(`MT.S.settings.masterHash === MASTER_HASH_DEFAULT`));
const LONG = 'caveira azul come pão';
await ev(`(() => { pw('pw-admin').value = '22895142'; pw('pw-new').value = '${LONG}'; pw('pw-new2').value = '${LONG}'; return true; })()`);
await click('[data-act-submit=pass-change] button[type=submit]');
check('com a senha de administrador a senha muda (sal + voltas) e o mestre continua logado', await ev(`(() => { const st = MT.S.settings;
  return st.masterKdf?.salt?.length === 32 && st.masterKdf.rounds === PASS_ROUNDS && st.masterHash !== MT.passHash('${LONG}') && st.masterHash === passStretch('${LONG}', st.masterKdf.salt) && MT.isMaster(); })()`));
check('a senha nova entra; parecida (sem acento) não', await ev(`(() => { setMaster(false); const ok = masterLogin('${LONG}'); setMaster(false);
  const wrong = masterLogin('caveira azul come pao'); setMaster(true); return ok && !wrong; })()`));
check('senha forte: cada volta custa (a conta leva tempo de propósito, mas menos de 2 s)', await ev(`(() => { const t = performance.now(); passStretch('x', 'ab'); const ms = performance.now() - t; return ms > 5 && ms < 2000; })()`));
await ev(`(() => { MT.S.settings.masterHash = MASTER_HASH_DEFAULT; MT.S.settings.masterKdf = null; sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT); saveState(true); return true; })()`);
check('APAGAR TUDO e VOLTAR AO PADRÃO ficam na Área do Mestre', await ev(`(() => { go('gm', 'pass'); return !!document.querySelector('#screen [data-act=sys-wipe]') && !!document.querySelector('#screen [data-act=qb-reset]'); })()`));
check('mestre vê EDITAR na lista de itens das Skills', await ev(`(() => { go('skills'); UI.sub.skills = 'items'; refresh(); const ok = !!document.querySelector('[data-act=item-ref-edit]'); UI.sub.skills = 'db'; return ok; })()`));

await ev(`(() => { UI.sub.demons = 'stock'; return true; })()`); // a CONSULTA lembra a aba do compêndio
await click('[data-act=go][data-arg=demons]');
check('demônio no estoque do personagem', await ev(`activeChar().demons.length === 1`));
await ev(`(() => { const d = activeChar().demons[0]; d.magnCost = 100; d.maccaCost = 0; saveState(); refresh(); return true; })()`);
await click('[data-act=dm-summon]');
check('invocar paga MAGn', await ev(`activeChar().demons[0].summoned && activeChar().magn.cur === 1400`));
check('grupo mostra o demônio invocado', await ev(`document.querySelectorAll('#party .slot:not(.empty)').length === 2`));
await click('[data-act=dm-level]');
await click('[data-act=dlv-roll]'); await click('[data-act=dlv-pick][data-arg=FOR]'); await click('[data-act=dlv-hpmp]');
if (await ev(`!!document.querySelector('[data-act=dlv-d4]')`)) await click('[data-act=dlv-d4]'); // dois iguais: 1d4 (3 ou 4 = mutação)
const needMut = await ev(`dlvMutN(UI.dlv) > 0`);
if (needMut) { await click('[data-act=dlv-mut]'); if (await ev(`!!document.querySelector('[data-act=dlv-mut]')`)) await click('[data-act=dlv-mut]'); }
// mutação sorteada que pede escolhas (atributos, habilidade…) deixa o OK travado: aqui troca por uma sem escolhas (6, evolução); as escolhas têm teste próprio
await ev(`(() => { const ok = document.querySelector('[data-act=dlv-ok]'); if (ok?.disabled && UI.dlv.muts?.length) { UI.dlv.muts = UI.dlv.muts.map(() => mutRoll(activeChar().demons[0], { fixed: 6 })); renderDemonLevel(); } return true; })()`);
await sleep(1300); await click('[data-act=dlv-ok]');
check('demônio subiu de nível', await ev(`activeChar().demons[0].level === 5`), await ev(`[activeChar().demons[0].name, activeChar().demons[0].level, document.getElementById('modal-root').innerText.slice(0, 600)]`));
await click('[data-act=dm-tab][data-arg=comp]');
check('compêndio abre', !(await screenErr()));
const cuId = await ev(`MT.S.compendium.find(d => d.name === 'Cu Sith').id`);
await click(`[data-act=comp-sel][data-arg="${cuId}"]`);
check('mestre edita o compêndio', await ev(`!document.querySelector('.dsheet fieldset.plain').disabled`));
await shot('12-compendium-master');
await click('[data-act=master-logout]');
await click('[data-act=go][data-arg=demons]'); await click('[data-act=dm-tab][data-arg=comp]'); await click(`[data-act=comp-sel][data-arg="${cuId}"]`);
check('jogador vê o compêndio, mas sem editar', await ev(`document.querySelector('.dsheet fieldset.plain').disabled && document.querySelector('.dsheet').textContent.includes('Cu Sith') && !document.querySelector('[data-act=comp-new]')`));
check('editar o compêndio por fora do mestre não tem efeito', await ev(`(() => { const d = MT.S.compendium.find(x => x.name === 'Cu Sith'); const lv = d.level; const i = document.querySelector('.dsheet input[data-bind=lvInit]'); i.disabled = false; i.value = 17; i.dispatchEvent(new Event('change', { bubbles: true })); return d.level === lv && d.lvInit === lv; })()`));
await shot('13-compendium-player');
await click('[data-act=go][data-arg=gm]');
check('saiu do modo mestre: área trancada de novo', await ev(`!!document.querySelector('.lockbox')`));

// combate
await ev(`(go('combat'), true)`);
await click('[data-act=cmb-add]');
await ev(`(() => { document.getElementById('q-n').value = 2; return true; })()`);
await click('[data-act=cmb-quick]');
check('3 combatentes', await ev(`MT.S.combat.list.length === 3`));
await click('[data-act=cmb-init]');
check('iniciativa rolada e ordenada', await ev(`MT.S.combat.list.every(x => x.init !== null) && MT.S.combat.list.every((x, i, a) => !i || a[i - 1].init >= x.init)`));
check('iniciativa aparece na bandeja (d20)', await ev(`document.querySelectorAll('#dicetray .die3.d20').length >= 3`));
await ev(`(() => { const foe = MT.S.combat.list.find(x => x.kind === 'npc'); foe.aff.Gelo.rel = 'Fraq'; foe.hp.cur = 50; foe.hp.max = 50; const r = MT.applyDamage(null, foe, 10, 'Gelo'); window.__r = r; return true; })()`);
check('fraqueza: 10 → 15 e Mais Um!', await ev(`__r.final === 15 && __r.oneMore === true`));
await ev(`(() => { const foe = MT.S.combat.list.find(x => x.kind === 'npc'); foe.guard = true; window.__r = MT.applyDamage(null, foe, 10, 'Gelo'); return true; })()`);
check('Guard evita a fraqueza e reduz 25% + mod VIT', await ev(`__r.final === 7.5 && !__r.oneMore`));
await ev(`(() => { const foe = MT.S.combat.list.find(x => x.kind === 'npc'); foe.aff.Fogo.rel = 'Abs'; const before = foe.hp.cur; MT.applyDamage(null, foe, 8, 'Fogo'); window.__abs = foe.hp.cur - before; return true; })()`);
check('absorção cura', await ev(`__abs === 8`));
await ev(`(() => { const me = MT.S.combat.list.find(x => x.kind === 'char'); document.querySelector('[data-act=cmb-act][data-arg="' + me.id + '"]').click(); return true; })()`);
await click('[data-act=cmb-act-ok]');
check('ação de combate resolvida no registro', await ev(`MT.S.log.slice(-4).some(l => /esquivou|bloqueou|dano|Acerto|Ataque/.test(l.h))`));
check('ação de combate sem toast de erro', await ev(`![...document.querySelectorAll('#toasts > *')].some(t => /^Erro/.test(t.textContent))`));
await click('[data-act=cmb-next]'); await click('[data-act=cmb-round]');
await shot('14-combat');
check('combate sem erro', !(await screenErr()));

// dados
await ev(`(go('dice'), true)`);
await click('[data-act=dz-test]');
check('teste aparece na bandeja como d50', await ev(`document.querySelectorAll('#dicetray .die3.d50').length >= 1 && !document.getElementById('dicetray').classList.contains('slow')`));
await click('[data-act=dz-effect]'); await click('[data-act=dz-dmg]'); await click('[data-act=dz-free][data-arg="50"]');
check('dados geram comando do Roll20', await ev(`/^\\/r /.test(UI.lastRoll)`));
await click('[data-act=dz-free][data-arg="8"]');
check('d8 com formato próprio', await ev(`!!document.querySelector('#dicetray .die3.d8 polygon')`));
await shot('15-dice');
await ev(`(() => { MT.S.settings.dice = 'off'; return true; })()`);
await ev(`hideDice(); true`); await click('[data-act=dz-free][data-arg="20"]');
check('animação desligada nas preferências: sem bandeja', await ev(`!document.getElementById('dicetray').classList.contains('show')`));
await ev(`(() => { MT.S.settings.dice = 'normal'; saveState(); return true; })()`);
check('registro fica à direita da tela', await ev(`(() => { const l = document.getElementById('logwin').getBoundingClientRect(), s = document.getElementById('screen').getBoundingClientRect(); return l.left > s.right - 2; })()`));

// livro: capítulos separados e busca
await click('[data-act=go][data-arg=book]');
check('livro dividido em capítulos', await ev(`MT.bookChapters().length >= 10 && document.querySelectorAll('.bookbody').length === 1`));
const ch0 = await ev(`document.querySelector('.chap').textContent`);
await click('.booknav [data-act=book-ch]');
check('próximo capítulo troca o conteúdo', await ev(`document.querySelector('.chap').textContent`) !== ch0);
await ev(`(() => { document.getElementById('bookq').value = 'Magnetita'; return true; })()`);
await click('[data-act-submit=book-search] button[type=submit]');
check('busca lista capítulos e marca resultados', await ev(`document.querySelectorAll('.hit').length > 1 && document.querySelectorAll('.book mark').length > 0`));
await shot('16-book');

// skills: adicionar do banco
await click('[data-act=go][data-arg=skills]');
await ev(`(() => { UI.skf.q = 'Bufu'; refresh(); return true; })()`);
await click('[data-act=sk-add]');
check('Bufu adicionada do banco', await ev(`activeChar().skills.some(s => s.name === 'Bufu')`));
for (const t of ['fx', 'ref', 'limits']) { await click(`[data-act=sk-tab][data-arg=${t}]`); check(`referência ${t} abre`, !(await screenErr())); }

// persistência e preferências
check('estado salvo no localStorage', await ev(`(() => { saveState(true); const j = JSON.parse(localStorage.getItem(STORE_KEY)); return j.chars[0].name === 'Kaito' && j.chars[0].demons.length === 1; })()`));
await ev(`(go('system'), true)`);
check('Menu não tem APAGAR TUDO (fica na Área do Mestre)', await ev(`!document.querySelector('[data-act=sys-wipe]')`));
await ev(`(() => { const s = document.querySelector('select[data-bind="settings.font"]'); s.value = 'clean'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
await sleep(60);
check('letra limpa aplicada', await ev(`document.body.classList.contains('font-clean') && MT.S.settings.font === 'clean'`));
await shot('17-system-clean');
await click('[data-act=go][data-arg=status]');
await shot('18-status-clean');
await ev(`(() => { MT.S.settings.font = 'retro'; saveState(); renderAll(); return true; })()`);
check('textos com acento e símbolo não quebram a tela', await ev(`(() => { const c = activeChar(); c.name = '<img src=x onerror=alert(1)> "Ä"'; saveState(); renderAll(); return !document.querySelector('#screen img:not(.ai):not(.thumb):not(.pt), #topbar img:not(.brand-jp)'); })()`));
await ev(`(() => { activeChar().name = 'Kaito'; saveState(); renderAll(); return true; })()`);

// celular (390 × 844)
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await sleep(200);
for (const s of ['home', 'status', 'create', 'demons', 'skills', 'sim', 'book', 'gm']) {
  await click(`[data-act=go][data-arg=${s}]`); await sleep(80);
  const w = await ev(`document.documentElement.scrollWidth`);
  check(`celular: ${s} sem rolagem lateral`, w <= 392, w);
  if (s === 'status') { await click('[data-act=sheet-tab][data-arg=aff]'); await shot('19-mobile-aff'); const w2 = await ev(`document.documentElement.scrollWidth`); check('celular: afinidades cabem', w2 <= 392, w2); }
  if (s === 'book') await shot('20-mobile-book');
}
await ev(`(go('dice'), true)`); await click('[data-act=dz-free][data-arg="20"]');
await shot('21-mobile-dice');
check('celular: botões com área de toque ≥ 36px', await ev(`[...document.querySelectorAll('#screen .btn')].filter(b => b.offsetParent).every(b => b.getBoundingClientRect().height >= 36)`));

await app.finish();
