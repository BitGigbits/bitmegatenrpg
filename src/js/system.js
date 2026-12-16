// ═══ SISTEMA: backup, importação, preferências e avisos sobre o livro ═══

// pontos do livro que o app precisou interpretar (para o autor revisar)
const BOOK_NOTES = [
  'Atributos: o texto diz "7 atributos (6 para uma certa classe)", mas a criação usa 8 (FOR, VIT, TEC, AGI, INT, MAG, CAR, SOR). O app usa 8.',
  'Experiência: a tabela foi lida como EXP para subir a partir do nível atual (zera a cada nível). Como total acumulado, do nível 12 em diante subiria com menos de um demônio derrotado.',
  'Fórmulas: "+FOR", "+MAG", "+VIT" usam o modificador da tabela; o valor completo só onde o livro diz "Total" ou "valor completo".',
  'Tiers ausentes: Agi, Maragi, Agilao, Maragion, Kouha e Kouga foram deduzidos pelo padrão das outras famílias (marcados com "?"). Outras habilidades ficam "sem tier" até o mestre definir na tela SKILLS.',
  'Star Summoner não tem MAGn base escrito; Persona User está "em atualização".',
  'Demônios: o compêndio do autor só define o crescimento de HP/MP da raça Beast (1d12 + VIT / 1d10 + MAG). As outras raças usam a regra padrão até o mestre preencher na aba RAÇAS.',
  'Coeficientes dos demônios: quando a ficha do compêndio não traz ESQ/DEF/PP base, o app usa 25/22/24 + modificador (AGI/VIT/MAG). Os modificadores entre parênteses no documento nem sempre batem com a tabela; o app recalcula.',
  'Compêndio e ícones de elementos: vieram do documento "Compêndio de Demônios" do autor. Demônios sem texto no documento não foram inventados.',
  'Tamanho dos itens no COMP (1 a 7): o livro só dá o exemplo da espada curta (3). Os valores dos itens do livro no app são sugestões.',
  'Defesa: "se a rolagem for igual, bloqueia 50%; se for maior, a armadura absorve completamente" foi lido como: ataque menor que a DEF = tudo na armadura; igual = 50%; maior = dano cheio.',
  'Efeitos de status: "compare com a chance jogada pelo adversário" foi lido como d100 + atributo + afinidade − resistência ≥ 101 − chance%.',
  'Fortitude: "No nível 3 e 4, respectivamente, recebe 1 teste gratuito" foi lido como 1 sucesso grátis no nível 3 e 2 no nível 4.',
  'Almighty: o nome original foi mantido. Almighty significa "Todo Poderoso": dano que ninguém resiste, anula, reflete ou absorve.',
  'Nível máximo do demônio: o "nível máximo" da ficha é o nível em que ele aprende a última habilidade, não o limite. Demônios sobem até o nível 30, como qualquer personagem. O app chama esse campo de "última skill".',
  'Afinidades negativas aleatórias "ignorando os travados" e fraquezas que caem no elemento protegido ou numa resistência: o app rola de novo.'
];
// ── partes do MENU: preferências, backups, sobre/interpretações (com recolher) ──
function prefsHTML() {
  const st = S.settings;
  const sel = (key, opts) => `<select data-bind="settings.${key}" data-scope="state" data-after="prefs">${opts.map(([v, l]) => `<option value="${v}" ${st[key] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return `<div class="win rivet"><h2>PREFERÊNCIAS</h2>
        <div class="form2">
          <label>Letra do texto ${sel('font', [['retro', 'Retrô (VT323)'], ['clean', 'Limpa (mais legível)']])}</label>
          <label>Tamanho do texto ${sel('size', [['normal', 'Normal'], ['big', 'Grande'], ['huge', 'Enorme']])}</label>
          <label>Animação dos dados ${sel('dice', [['normal', 'Normal'], ['slow', 'Calma (sempre)'], ['off', 'Desligada']])}</label>
        </div>
        <label class="row"><input type="checkbox" ${st.scan !== false ? 'checked' : ''} data-act-change="sys-scan"> Linhas de tela (CRT)</label></div>`;
}
function aboutHTML() {
  return `<div class="win rivet"><details class="fold"><summary><h2>SOBRE</h2></summary><p class="small">COMP · Megami Tensei System ${APP_VERSION}. Ficha, criação, demônios, combate e livro do seu sistema, num único arquivo HTML que funciona sem internet.</p>
        <p class="small">${S.chars.length} personagem(ns) · ${S.chars.reduce((s, c) => s + c.demons.length, 0)} demônio(s) contratado(s) · ${S.compendium.length} no grimório · ${dbSkills().length} habilidades no banco.</p>
        <p class="tiny dim">Senha do mestre: fica guardada só como resumo (hash) neste navegador. É uma tranca para a mesa, não segurança de verdade: quem abrir o código do arquivo consegue contornar.</p>
        <p class="tiny dim">Fontes Press Start 2P e VT323 (licença SIL Open Font License); a letra "limpa" usa a fonte do sistema. Ícones dos elementos e retratos: documento do autor.</p></details>
      <details class="fold"><summary><h2>INTERPRETAÇÕES DO LIVRO</h2></summary><p class="tiny dim">Onde o texto estava ambíguo ou incompleto, o app seguiu estas leituras:</p>
        ${BOOK_NOTES.map(n => `<p class="small">• ${esc(n)}</p>`).join('')}</details></div>`;
}
function backupHTML() {
  return `<div class="win rivet"><h2>BACKUP RÁPIDO</h2>
        <p class="small">Para todos: baixe e carregue fichas, demônios e os dados do livro sem mexer no resto. Carregar <b>soma</b> ao que já existe (fichas e demônios entram como novos).</p>
        <table class="t qbk"><tbody>
          <tr><td><b class="lg">FICHAS</b><div class="tiny dim">${S.chars.length} personagem(ns), com os demônios de cada um</div></td>
            <td class="nowrap">${activeChar() ? `<button class="btn" data-act="sys-export-char">SÓ ${esc(activeChar().name.toUpperCase())}</button>` : ''}<button class="btn ghost" data-act="qb-export" data-arg="chars" ${S.chars.length ? '' : 'disabled'}>TODAS</button></td></tr>
          <tr><td><b class="lg">DEMÔNIOS</b><div class="tiny dim">${activeChar() ? `${activeChar().demons.length} contratado(s) por ${esc(activeChar().name)}; ao carregar, entram no COMP dele` : 'Escolha um personagem para carregar demônios'}</div></td>
            <td class="nowrap"><button class="btn ghost" data-act="qb-export" data-arg="demons" ${activeChar()?.demons.length ? '' : 'disabled'}>BAIXAR</button></td></tr>
          <tr><td><b class="lg">LIVRO</b><div class="tiny dim">Compêndio, banco de habilidades e itens, raças, ícones e capítulos editados pelo mestre</div></td>
            <td class="nowrap"><button class="btn ghost" data-act="qb-export" data-arg="book">BAIXAR</button></td></tr>
        </tbody></table>
        <div class="row" style="margin-top:8px"><label class="btn grn" style="display:inline-block">CARREGAR ARQUIVO<input type="file" accept=".json,application/json" data-act-change="sys-import" hidden></label></div>
        <hr class="sep"><h2>BACKUP COMPLETO</h2>
        <p class="small">Tudo fica salvo neste navegador, preso a este arquivo. Para trocar de computador ou de navegador, baixe um backup e carregue do outro lado.</p>
        <div class="row"><button class="btn big grn" data-act="sys-export">BAIXAR BACKUP (.json)</button>
          <label class="btn big" style="display:inline-block">CARREGAR BACKUP<input type="file" accept=".json,application/json" data-act-change="sys-import" hidden></label></div>
        <p class="tiny dim">Qualquer um baixa e carrega. No modo mestre, carregar substitui tudo; sem ele, entram só as fichas do backup (o livro e o compêndio continuam os do mestre).</p></div>`;
}
// ── HTML para os jogadores: cópia deste arquivo com os dados do mestre dentro (livro editado, compêndio, fusão, senha e, se quiser, as fichas) ──
// O arquivo é guardado como estava ao abrir (antes de qualquer tela), e os dados entram no script de id mt-pack (index.html).
let PRISTINE_HTML = '';
const PACK_OPEN = '<script id="mt-' + 'pack">', PACK_CLOSE = '</' + 'script>';
function packHTML() {
  const p = typeof MT_PACK !== 'undefined' && MT_PACK;
  return `<div class="win rivet"><h2>HTML PARA OS JOGADORES</h2>
    <p class="small">Baixa uma cópia deste programa com os seus dados já dentro: livro e banco editados, compêndio (com imagens e preços), tabela de fusão, receitas e a senha do mestre. O jogador só abre o arquivo; não precisa carregar backup.</p>
    <label class="row small"><input type="checkbox" id="pack-chars" checked> Incluir as fichas dos personagens (${S.chars.length}), com os demônios e o COMP de cada um</label>
    <div class="row" style="margin-top:6px"><button class="btn big grn" data-act="pack-export">BAIXAR HTML DOS JOGADORES</button></div>
    <p class="tiny dim">Quando você mudar algo, gere de novo e mande o arquivo novo. Ao abrir a versão nova, o livro, o compêndio e a fusão do jogador são trocados pelos seus; as fichas que ele já tem no navegador não são apagadas (fichas novas do arquivo entram). Cada navegador guarda o seu: o que o jogador muda fica só no navegador dele.</p>
    <hr class="sep"><h2>SITE (GITHUB PAGES)</h2>
    <p class="small">Os dados do mestre que o site mostra para todos: livro, compêndio, fusão e senha, <b>sem as fichas</b> (o site é público).
      Baixe e rode <code>node tools/publicar.mjs</code> (veja PUBLICAR.md).</p>
    <div class="row"><button class="btn" data-act="site-export">BAIXAR DADOS DO SITE (.json)</button></div>
    ${p ? `<p class="tiny ye">Este arquivo já é um HTML de jogadores (gerado em ${esc(new Date(p.t).toLocaleString('pt-BR'))}).</p>` : ''}</div>`;
}
function packData(withChars) {
  const st = S.settings;
  const pack = { id: uid(), t: Date.now(), v: APP_VERSION, db: deep(S.db), compendium: deep(S.compendium), masterHash: st.masterHash, masterKdf: st.masterKdf || null };
  if (withChars) { pack.chars = deep(S.chars); pack.looseComps = deep(S.looseComps); }
  return pack;
}
// o mesmo arquivo, com os dados no lugar do pacote anterior
function packBuild(pack) {
  const src = PRISTINE_HTML; const a = src.indexOf(PACK_OPEN); const b = a < 0 ? -1 : src.indexOf(PACK_CLOSE, a);
  if (a < 0 || b < 0) return null;
  const json = JSON.stringify(pack).replace(/<\/(script)/gi, '<\\/$1').replace(/[\u2028\u2029]/g, ' ');
  return src.slice(0, a) + PACK_OPEN + 'const MT_PACK = ' + json + ';' + src.slice(b);
}
ACT['pack-export'] = el => {
  if (!isMaster()) { toast('Só o mestre gera o HTML dos jogadores.', 'bad'); return; }
  // senha padrão: quem conhece a senha padrão entraria como mestre no arquivo dos jogadores
  if (isDefaultPass() && !el?.dataset?.force) {
    openModal(`<h2>SENHA PADRÃO</h2><p class="small">Você ainda usa a senha padrão do mestre. Quem a conhecer entra como mestre no HTML dos jogadores.</p>
      <p class="small">Troque em <b>ÁREA DO MESTRE → SENHA E DADOS</b> (uma frase longa, que você não usa em outro lugar) e gere de novo.</p>
      <div class="row"><button class="btn grn" data-act="modal-close">VOU TROCAR</button>
        <button class="btn ghost" data-act="pack-export" data-force="1">GERAR ASSIM MESMO</button></div>`);
    return;
  }
  closeModal();
  const html = packBuild(packData(!!document.getElementById('pack-chars')?.checked));
  if (!html) { toast('Não achei o lugar dos dados neste arquivo. Recompile com node build.mjs.', 'bad'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = `MegaTen_System-jogadores-${stamp()}.html`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  logLine(`${L_ok('HTML dos jogadores')} gerado.`); toast('HTML dos jogadores baixado. Mande esse arquivo para eles.', 'ok');
};
// dados do site público: o pacote sem fichas; com a senha padrão, qualquer um entraria como mestre no site, então recusa
const SITE_FILE = 'site-pacote.json';
ACT['site-export'] = () => {
  if (!isMaster()) { toast('Só o mestre gera os dados do site.', 'bad'); return; }
  if (isDefaultPass()) { toast('O site é público: troque a senha do mestre (ÁREA DO MESTRE → SENHA E DADOS) antes de publicar.', 'bad'); return; }
  download(SITE_FILE, JSON.stringify({ app: 'megaten-comp', site: true, pack: packData(false) }));
  logLine(`${L_ok('Dados do site')} gerados.`); toast(`${SITE_FILE} baixado. Agora rode node tools/publicar.mjs.`, 'ok');
};
// ao abrir um HTML de jogadores com pacote novo: livro, compêndio, fusão e senha vêm do mestre; fichas do arquivo entram se ainda não existirem
function applyPack() {
  const p = typeof MT_PACK !== 'undefined' && MT_PACK; if (!p || !p.id || S.packId === p.id) return;
  const copy = storeStringify({ t: Date.now(), db: S.db, compendium: S.compendium });
  try { localStorage.setItem(STORE_KEY + '.antes-do-pacote', copy); } catch (e) { /* sem espaço: segue */ }
  S.db = deep(p.db || {}); S.compendium = (p.compendium || []).map(d => compLevelSync(normalizeDemon(deep(d))));
  if (p.masterHash) { S.settings.masterHash = p.masterHash; S.settings.masterKdf = p.masterKdf || null; }
  let n = 0;
  (p.chars || []).forEach(raw => { if (S.chars.some(c => c.id === raw.id)) return; const c = normalizeChar(deep(raw)); c.demons.forEach(normalizeDemon); S.chars.push(c); n++; });
  (p.looseComps || []).forEach(x => { if (!S.looseComps.some(y => y.id === x.id) && !S.chars.some(c => c.comp?.id === x.id)) S.looseComps.push(normalizeCompDev(deep(x))); });
  if (!S.chars.some(c => c.id === S.activeId)) S.activeId = S.chars[0]?.id || null;
  S.packId = p.id; S.dataHash = builtinHash(); if (typeof BOOK_CHAPS !== 'undefined') BOOK_CHAPS = null; saveState(true);
  UI.loadInfo = `Dados do mestre carregados (${new Date(p.t).toLocaleDateString('pt-BR')})${n ? `: ${n} ficha(s) nova(s)` : ''}.`;
}
// zona de perigo (Área do Mestre): voltar o livro ao padrão e apagar tudo
function dangerHTML() {
  return `<div class="win rivet"><h2 class="rd">ZONA DE PERIGO</h2>
    <p class="small">Voltar ao padrão: desfaz as edições do livro, do banco e do grimório e recoloca os dados que vêm no arquivo. Não apaga fichas de jogador, nem os demônios contratados, nem os demônios criados à mão no grimório.</p>
    <button class="btn red" data-act="qb-reset">VOLTAR AO PADRÃO</button>
    <hr class="sep"><p class="small">Apagar tudo: personagens, demônios, grimório, banco editado e registros. A senha do mestre continua.</p>
    <button class="btn red" data-act="sys-wipe">APAGAR TUDO</button></div>`;
}
// telas antigas: SISTEMA virou parte do MENU; DADOS e LUTAR viraram o SIMULADOR
const SCREEN_ALIAS = { system: ['home'], dice: ['sim', 'dados'], combat: ['sim', 'lutar'] };
SCREENS.sim = {
  render() {
    const tab = UI.sub.sim || 'dados'; const sc = tab === 'lutar' ? SCREENS.combat : SCREENS.dice;
    return `<div class="tabs"><button class="tab ${tab === 'dados' ? 'on' : ''}" data-act="sim-tab" data-arg="dados">DADOS</button><button class="tab ${tab === 'lutar' ? 'on' : ''}" data-act="sim-tab" data-arg="lutar">LUTAR</button></div>${sc.render()}`;
  },
  after() { const sc = (UI.sub.sim || 'dados') === 'lutar' ? SCREENS.combat : SCREENS.dice; sc.after?.(); }
};
ACT['sim-tab'] = el => { UI.sub.sim = el.dataset.arg; refresh(); };
function download(name, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const stamp = () => new Date().toISOString().slice(0, 10);
ACT['sys-export'] = () => { download(`comp-megaten-${stamp()}.json`, JSON.stringify({ app: 'megaten-comp', v: 2, data: S }, null, 1)); logLine(`${L_ok('Backup')} gerado.`); };
ACT['sys-export-char'] = () => { const c = activeChar(); download(`${c.name.replace(/[^\wÀ-ú-]+/g, '_')}-${stamp()}.json`, JSON.stringify({ app: 'megaten-comp', v: 2, char: c }, null, 1)); };
ACT['sys-import'] = el => {
  const f = el.files[0]; if (!f) return; const rd = new FileReader();
  rd.onload = () => {
    let j; try { j = JSON.parse(rd.result); } catch (e) { toast('Arquivo inválido (não é JSON).', 'bad'); return; }
    if (j.app !== 'megaten-comp') { toast('Este arquivo não é um backup do COMP Megami Tensei.', 'bad'); return; }
    if (j.char || Array.isArray(j.chars)) { importChars(j.char ? [j.char] : j.chars); return; }
    if (Array.isArray(j.demons)) { importDemons(j.demons); return; }
    if (j.book && typeof j.book === 'object') { importBook(j.book); return; }
    if (j.compX) { importCompX(j); return; }
    if (!j.data || !Array.isArray(j.data.chars)) { toast('Backup sem personagens.', 'bad'); return; }
    if (!isMaster()) { importPlayerBackup(j.data); return; }
    askConfirm(`Substituir tudo o que está neste COMP pelo backup (${j.data.chars.length} personagem(ns))?`, 'SUBSTITUIR', () => {
      const keepHash = S.settings.masterHash, keepKdf = S.settings.masterKdf || null;
      S = Object.assign(freshState(), j.data);
      S.settings = Object.assign(freshState().settings, j.data.settings || {}, { masterHash: keepHash, masterKdf: keepKdf });
      S.db = S.db || {}; S.compendium = S.compendium || []; S.looseComps = (Array.isArray(S.looseComps) ? S.looseComps : []).map(normalizeCompDev);
      S.chars.forEach(c => { normalizeChar(c); c.demons.forEach(normalizeDemon); }); S.compendium.forEach(d => compLevelSync(normalizeDemon(d)));
      seedCompendium(); WIZ = null; BOOK_CHAPS = null;
      saveState(true); toast('Backup carregado.', 'ok'); renderAll();
    });
  };
  rd.readAsText(f); el.value = '';
};
// ── backup rápido: fichas, demônios e dados do livro (para todos) ──
const fileSafe = s => String(s || 'arquivo').replace(/[^\wÀ-ú-]+/g, '_').slice(0, 40);
ACT['qb-export'] = el => {
  const k = el.dataset.arg; const c = activeChar();
  if (k === 'chars') download(`fichas-${stamp()}.json`, JSON.stringify({ app: 'megaten-comp', v: 2, chars: S.chars }, null, 1));
  else if (k === 'demons') { if (!c) return; download(`demonios-${fileSafe(c.name)}-${stamp()}.json`, JSON.stringify({ app: 'megaten-comp', v: 2, demons: c.demons }, null, 1)); }
  else if (k === 'book') download(`livro-${stamp()}.json`, JSON.stringify({ app: 'megaten-comp', v: 2, book: { db: S.db, compendium: S.compendium } }, null, 1));
  logLine(`${L_ok('Backup rápido')}: ${k === 'chars' ? 'fichas' : k === 'demons' ? 'demônios' : 'livro'}.`);
};
// um demônio só: o arquivo entra em DEMÔNIOS DO USUÁRIO (IMPORTAR DEMÔNIO)
ACT['dm-import'] = el => {
  const f = el.files[0]; if (!f) return; const rd = new FileReader();
  rd.onload = () => { let j; try { j = JSON.parse(rd.result); } catch (e) { toast('Arquivo inválido (não é JSON).', 'bad'); return; }
    const list = j?.app === 'megaten-comp' ? (Array.isArray(j.demons) ? j.demons : j.demon ? [j.demon] : null) : null;
    if (!list) { toast('Este arquivo não é um demônio do COMP.', 'bad'); return; } importDemons(list); };
  rd.readAsText(f); el.value = '';
};
ACT['dm-export'] = el => { const d = findDemon(el.dataset.arg); if (!d) return; download(`demonio-${fileSafe(d.name)}-${stamp()}.json`, JSON.stringify({ app: 'megaten-comp', v: 2, demons: [d] }, null, 1)); };
function importChars(list) {
  const ok = list.filter(x => x && typeof x === 'object' && !Array.isArray(x));
  if (!ok.length) { toast('Nenhuma ficha no arquivo.', 'bad'); return; }
  ok.forEach(raw => { const c = normalizeChar(deep(raw)); if (!c.id || S.chars.some(x => x.id === c.id)) c.id = uid(); if (c.comp && (S.chars.some(x => x.comp?.id === c.comp.id) || S.looseComps.some(p => p.id === c.comp.id))) c.comp.id = uid(); c.demons.forEach(d => { normalizeDemon(d); if (findDemon(d.id)) d.id = uid(); }); S.chars.push(c); S.activeId = c.id; });
  saveState(true); toast(ok.length === 1 ? `${S.chars[S.chars.length - 1].name} importado.` : `${ok.length} fichas importadas.`, 'ok'); renderAll();
}
// jogador carregando um backup completo (ex.: trocou de celular): só as fichas e os COMPs soltos entram; livro, compêndio e senha
// continuam os do mestre. Ficha com o mesmo id é trocada pela do backup (é uma restauração, não uma cópia).
function importPlayerBackup(data) {
  const list = (data.chars || []).filter(x => x && typeof x === 'object' && !Array.isArray(x));
  if (!list.length) { toast('Backup sem personagens.', 'bad'); return; }
  const same = list.filter(x => S.chars.some(c => c.id === x.id)).length;
  const msg = `Carregar ${list.length} ficha(s) deste backup?${same ? ` ${same} que já existe(m) aqui volta(m) a ser como no backup.` : ''}`
    + ' O livro e o compêndio continuam os do mestre.';
  askConfirm(msg, 'CARREGAR', () => {
    list.forEach(raw => {
      const c = normalizeChar(deep(raw)); c.demons.forEach(normalizeDemon);
      const i = S.chars.findIndex(x => x.id === c.id); if (i >= 0) S.chars[i] = c; else S.chars.push(c);
    });
    const known = id => S.looseComps.some(y => y.id === id) || S.chars.some(c => c.comp?.id === id);
    (data.looseComps || []).forEach(x => { if (x && !known(x.id)) S.looseComps.push(normalizeCompDev(deep(x))); });
    S.activeId = list[0].id; saveState(true); toast(`${list.length} ficha(s) carregada(s) do backup.`, 'ok'); renderAll();
  }, false);
}
function importDemons(list) {
  const c = activeChar(); if (!c) { toast('Escolha um personagem para receber os demônios.', 'bad'); return; }
  const ok = list.filter(x => x && typeof x === 'object' && !Array.isArray(x));
  if (!ok.length) { toast('Nenhum demônio no arquivo.', 'bad'); return; }
  ok.forEach(raw => { const d = normalizeDemon(deep(raw)); d.id = uid(); d.summoned = false; c.demons.push(d); UI.demonSel = d.id; });
  saveState(true); toast(`${ok.length} demônio(s) no COMP de ${c.name}.`, 'ok'); renderAll();
}
function importBook(b) {
  const db = b.db && typeof b.db === 'object' && !Array.isArray(b.db) ? b.db : null; const comp = Array.isArray(b.compendium) ? b.compendium.filter(d => d && typeof d === 'object') : null;
  if (!db && !comp) { toast('Arquivo do livro vazio.', 'bad'); return; }
  askConfirm(`Carregar os dados do livro deste arquivo?${db ? ' As edições do livro, do banco de habilidades e itens, raças e ícones daqui serão substituídas.' : ''}${comp ? ` O compêndio passa a ter os ${comp.length} registros do arquivo (os criados aqui que não estão no arquivo continuam).` : ''} Fichas não mudam.`, 'CARREGAR', () => {
    if (db) { S.db = deep(db); BOOK_CHAPS = null; }
    if (comp) {
      const mine = S.compendium.filter(d => !d.seedName && !comp.some(x => x.id === d.id));
      S.compendium = [...comp.map(d => normalizeDemon(deep(d))), ...mine]; S.compendium.forEach(compLevelSync);
    }
    saveState(true); toast('Dados do livro carregados.', 'ok'); renderAll();
  }, false);
}
// voltar ao padrão: tira as edições do livro/banco/compêndio; não toca em fichas nem em demônios feitos à mão
ACT['qb-reset'] = () => isMaster() && askConfirm('Voltar o livro, o banco de habilidades e itens, as raças, os ícones e o compêndio ao que vem no arquivo? Fichas de jogador, demônios contratados e demônios criados à mão no compêndio continuam.', 'VOLTAR AO PADRÃO', () => {
  S.db = {}; BOOK_CHAPS = null;
  const custom = S.compendium.filter(d => !d.seedName);
  S.compendium = [...(typeof MT_SEED !== 'undefined' && MT_SEED ? MT_SEED.demons.map(seedDemon) : []), ...custom];
  S.dataHash = builtinHash(); saveState(true); logLine(`${L_c('Livro')} de volta ao padrão.`); toast('Livro e compêndio de volta ao padrão.', 'ok'); renderAll();
});
ACT.prefs = () => applyPrefs();
ACT['sys-scan'] = el => { S.settings.scan = el.checked; applyPrefs(); saveState(); };
ACT['sys-wipe'] = () => {
  if (!isMaster()) return;
  askConfirm('Apagar TODOS os personagens, demônios, compêndio, banco editado e registros deste COMP? A senha do mestre continua a mesma. Isso não pode ser desfeito.', 'APAGAR TUDO', () => {
    const keepHash = S.settings.masterHash, keepKdf = S.settings.masterKdf || null;
    S = freshState(); S.settings.masterHash = keepHash; S.settings.masterKdf = keepKdf;
    WIZ = null; BOOK_CHAPS = null; seedCompendium(); saveState(true); renderAll();
  });
};
