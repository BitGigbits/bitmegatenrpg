// ═══ PRIMEIRA SESSÃO: guia passo a passo para quem chega (jogador e mestre) ═══
// cada passo: o que fazer, onde fica (botão que leva lá) e o capítulo do livro; o progresso fica neste aparelho (S.settings.first)

// [chave, título, texto, [tela, sub-aba] | null, capítulo do livro | '', feito automaticamente?]
const FIRST_PLAYER = [
  ['char', 'Crie seu personagem', 'Escolha linhagem e arquétipo, distribua atributos e perícias. O assistente confere as regras a cada passo; '
    + 'se tiver pressa, o gerador monta uma ficha pronta para você ajustar.', ['create'], 'Criação de Personagem', () => playerChars().length > 0],
  ['sheet', 'Conheça a sua ficha', 'HP, MP, atributos, defesa, esquiva e perícias ficam na FICHA. Tudo que muda na mesa (dano, MP gasto, Macca) '
    + 'você altera ali mesmo.', ['status'], 'Atributos:', null],
  ['dice', 'Role os dados', 'O SIMULADOR rola qualquer dado e já soma os bônus da ficha. Clique fora da bandeja (ou Esc) para fechar.',
    ['sim', 'dados'], 'Níveis de Dados:', null],
  ['skills', 'Escolha as habilidades', 'Magias e técnicas ficam em SKILLS. O custo em MP/HP já vem ajustado pela sua afinidade com o elemento.',
    ['skills'], 'Habilidades:', null],
  ['demons', 'Conheça os demônios', 'No GRIMÓRIO ficam os seus demônios, o compêndio e a Catedral das Sombras (fusão). Para ter um demônio, '
    + 'você negocia com ele na mesa.', ['demons'], 'Negociação com Demônios:', () => (activeChar()?.demons || []).length > 0],
  ['fight', 'Entenda o combate', 'Na aba LUTAR do simulador, o mestre põe os inimigos e a ordem de iniciativa. No seu turno, escolha alvo e ação.',
    ['sim', 'lutar'], 'Sistema de Combate:', null],
  ['backup', 'Guarde uma cópia', 'Os dados ficam só neste navegador. Exporte a ficha (arquivo ou código) para não perder e para mandar ao mestre.',
    ['home'], '', null]
];
const FIRST_MASTER = [
  ['m-pass', 'Defina a senha do mestre', 'A ÁREA DO MESTRE trava a edição do livro, do compêndio e da fusão. Qualquer pessoa da mesa pode mestrar.',
    ['gm', 'pass'], '', () => !!S.settings.masterHash],
  ['m-npc', 'Prepare os NPCs', 'NPCs ficam numa lista só do mestre (ÁREA DO MESTRE → NPCs) e não poluem a lista de personagens.', ['gm', 'npc'], '', null],
  ['m-fuse', 'Ajuste a fusão', 'Tabela, Elementais, fusão tripla e receitas: ÁREA DO MESTRE → FUSÃO. A tabela de consulta fica no fim da Catedral.',
    ['gm', 'fuse'], '', null],
  ['m-pack', 'Mande o COMP aos jogadores', 'Gere o pacote com o seu compêndio e as suas regras e mande o arquivo para a mesa.', ['gm', 'pass'], '', null]
];

const firstDone = () => S.settings.first || (S.settings.first = {});
function firstStep([k, t, txt, to, book, auto], n) {
  const on = !!firstDone()[k] || !!auto?.();
  return `<li class="ps-step ${on ? 'done' : ''}"><span class="ps-n px">${on ? '✔' : n}</span><div class="grow"><b class="px">${esc(t)}</b>
    <p class="small">${esc(txt)}</p><div class="row">${to ? `<button class="btn" data-act="ps-go" data-arg="${esc(to.join('|'))}">IR LÁ</button>` : ''}
    ${book ? `<button class="btn ghost" data-act="ps-book" data-arg="${esc(book)}">LIVRO: ${esc(book.replace(/:$/, ''))}</button>` : ''}
    <label class="row tiny"><input type="checkbox" data-act-change="ps-check" data-arg="${esc(k)}" ${on ? 'checked' : ''}> feito</label></div></div></li>`;
}
function firstList(L) { return `<ol class="ps-list">${L.map((s, i) => firstStep(s, i + 1)).join('')}</ol>`; }
SCREENS.inicio = {
  title: 'PRIMEIRA SESSÃO',
  render() {
    const all = FIRST_PLAYER.concat(FIRST_MASTER); const n = all.filter(([k, , , , , a]) => firstDone()[k] || a?.()).length;
    return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">PRIMEIRA SESSÃO</h2><span class="tag ye">${n}/${all.length}</span></div>
      <p class="small dim">Um roteiro curto para a primeira mesa: cada passo leva à tela certa e ao livro. O progresso fica salvo neste aparelho.</p></div>
      <div class="grid g2"><div class="win rivet"><h2>JOGADOR</h2>${firstList(FIRST_PLAYER)}</div>
      <div class="win rivet"><h2>MESTRE</h2>${firstList(FIRST_MASTER)}
        <button class="btn ghost" data-act="ps-reset" style="margin-top:8px">RECOMEÇAR O ROTEIRO</button></div></div>`;
  }
};
ACT['ps-go'] = el => { const [s, sub] = el.dataset.arg.split('|'); go(s, sub || undefined); };
ACT['ps-book'] = el => { const ch = bookChapters().findIndex(c => c.title === el.dataset.arg); UI.bookCh = Math.max(0, ch); UI.bookQ = ''; go('book'); };
ACT['ps-check'] = el => { firstDone()[el.dataset.arg] = el.checked; saveState(); refresh(); };
ACT['ps-reset'] = () => { S.settings.first = {}; saveState(); refresh(); };
