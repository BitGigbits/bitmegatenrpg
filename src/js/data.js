// ═══ Regras do Megami Tensei System em forma de dados ═══
// O texto do livro e o que foi extraído dele (arquétipos, habilidades) vêm de book.json, embutido pelo build em MT_BOOK.
// Aqui fica o que o livro descreve em prosa e precisou ser estruturado à mão.

const ATTRS = [
  { k: 'FOR', n: 'Força' }, { k: 'VIT', n: 'Vitalidade' }, { k: 'TEC', n: 'Técnica' }, { k: 'AGI', n: 'Agilidade' },
  { k: 'INT', n: 'Inteligência' }, { k: 'MAG', n: 'Magia' }, { k: 'CAR', n: 'Carisma' }, { k: 'SOR', n: 'Sorte' }
];
const ATTR_KEYS = ATTRS.map(a => a.k);
const ATTR_MAX = 50;
const LEVEL_CAP = 30; // nível limite de personagens e demônios (o livro: "demônios podem aumentar até o nível 30 igual qualquer outro jogador")

// Tabela de modificadores do livro (1–21); acima de 21 segue +0,5 por ponto.
function attrMod(v) {
  v = Math.floor(Number(v) || 0);
  if (v <= 1) return -5;
  const low = { 2: -4, 3: -4, 4: -3, 5: -3, 6: -2, 7: -2, 8: -1, 9: -1, 10: 0 };
  if (v <= 10) return low[v];
  return (v - 9) * 0.5;
}

// 18 afinidades, na ordem da tabela (usada nas rolagens 1d11/1d14 da criação)
const AFF_GROUPS = [
  { g: 'Física', list: ['Corte', 'Impacto', 'Perfurante'] },
  { g: 'Mágica', list: ['Fogo', 'Gelo', 'Terra', 'Trovão', 'Vento', 'Psíquico', 'Luz', 'Escuridão'] },
  { g: 'Efeitos', list: ['Mente', 'Maldição', 'Nervos'] },
  { g: 'Não-Resistível', list: ['Suporte', 'Cura', 'Almighty', 'Especial'] }
];
const AFFS = AFF_GROUPS.flatMap(g => g.list);
const AFF_GROUP_OF = {}; AFF_GROUPS.forEach((g, i) => g.list.forEach(a => { AFF_GROUP_OF[a] = i; }));
// as duas linhas de 9 da ficha de demônio do autor (mesma ordem do livro)
const AFF_ROWS = [AFFS.slice(0, 9), AFFS.slice(9)];
const AFF_RESISTIBLE = AFFS.slice(0, 14); // físicas + mágicas + efeitos
const AFF_LABEL = { Trovão: 'Trovão (Elétrico)' }; // Almighty fica com o nome original (significa Todo Poderoso; ver nota no livro)
// nomes alternativos que aparecem nas fórmulas do livro
const AFF_ALIAS = {
  Blunt: 'Impacto', Strike: 'Impacto', Pierce: 'Perfurante', Slash: 'Corte', Cortante: 'Corte', Dark: 'Escuridão',
  Light: 'Luz', Elétrico: 'Trovão', Eletricidade: 'Trovão', 'Todo Poderoso': 'Almighty', Psiquico: 'Psíquico'
};
// categorias de skill com ícone próprio (passivas e automáticas)
const SKILL_CAT_ICONS = ['Passiva', 'Automática'];
const AFF_ICON = {
  Corte: '⚔', Impacto: '✊', Perfurante: '➶', Fogo: '🔥', Gelo: '❄', Terra: '⛰', Trovão: '⚡', Vento: '🌀', Psíquico: '🧠',
  Luz: '☀', Escuridão: '☾', Mente: '✺', Maldição: '☠', Nervos: '✚', Suporte: '⬆', Cura: '✙', Almighty: '✦', Especial: '★', Passiva: '◈', Automática: '⚿'
};
// Relação elemental: ordem de evolução na criação Res → Nul → Ref → Abs
const RELATIONS = [
  { k: '', n: '—', mult: 1 },
  { k: 'Fraq', n: 'Fraqueza', mult: 1.5 },
  { k: 'Res', n: 'Resistência', mult: 0.5 },
  { k: 'Nul', n: 'Nulo', mult: 0 },
  { k: 'Ref', n: 'Reflexão', mult: 0 },
  { k: 'Abs', n: 'Absorção', mult: -1 }
];
const REL_UP = { '': 'Res', Res: 'Nul', Nul: 'Ref', Ref: 'Abs', Abs: 'Abs' };

const ALIGN_LC = ['Law', 'Neutro', 'Chaos'];
const ALIGN_LD = ['Light', 'Neutro', 'Dark'];

// Perícias: atributo e o que exige treino (resumo do livro)
const PERICIAS = [
  { n: 'Aeróbico', a: 'FOR' }, { n: 'Impulsão', a: 'FOR' }, { n: 'Fortitude', a: 'VIT' }, { n: 'Acrobacia', a: 'AGI' },
  { n: 'Iniciativa', a: 'AGI' }, { n: 'Furtividade', a: 'TEC' }, { n: 'Prestidigitação', a: 'TEC' },
  { n: 'Sobrenatural', a: 'INT', trained: true }, { n: 'Demonologia', a: 'INT', trained: true }, { n: 'Cura', a: 'INT', trained: true },
  { n: 'Investigação', a: 'INT' }, { n: 'Engenho', a: 'INT' }, { n: 'História', a: 'MAG' }, { n: 'Local', a: 'MAG' },
  { n: 'Percepção', a: 'MAG' }, { n: 'Sobrevivência', a: 'MAG' }, { n: 'Lábia', a: 'CAR' }, { n: 'Enganação', a: 'CAR' },
  { n: 'Intimidação', a: 'CAR' }, { n: 'Psicologia', a: 'CAR' }, { n: 'Intuição', a: 'SOR' }
];
const PERICIA_MAX = 4;          // nível máximo; cada nível dá +2 no teste
const PERICIA_START = [1, 1, 2, 2, 3, 3];
// Pesquisa: "uma perícia de pesquisa" por área; INT ou MAG conforme a área; só treinada; o nível vira título acadêmico
const PESQUISA_TITLES = ['', 'Entusiasta', 'Bacharel', 'Mestre', 'Doutor'];
const PESQUISA_AREAS = [
  { n: 'Biólogo', d: 'Vida e organismos, compostos químicos, remédios. Desenvolver remédios e estudar seres vivos, até os sobrenaturais.' },
  { n: 'Botânico', d: 'Fauna e flora, vida vegetal. Procurar, cultivar e usar plantas; antídotos e até armas biológicas.' },
  { n: 'Forense', d: 'Cadáveres e cenas de crime: vestígios físicos e biológicos, causa mortis e circunstâncias do óbito.' },
  { n: 'Outro', d: 'Área definida com o mestre até o sistema ficar pronto.' }
];

const PROFICIENCIAS = [
  { n: 'Armas Versáteis', w: 1 }, { n: 'Armas Leves', w: 1 }, { n: 'Armas Pesadas', w: 1 }, { n: 'Armas Marciais', w: 1 },
  { n: 'Armas de Longo Alcance', w: 1 }, { n: 'Armas de Fogo', w: 1 }, { n: 'Artilharia', w: 1 }, { n: 'Arremesso', w: 1 },
  { n: 'Armas Improvisadas', w: 1 }, { n: 'Escudo' }, { n: 'Armaduras Pesadas' }, { n: 'Idiomas', multi: true },
  { n: 'Avaliação' }, { n: 'Montar', d: 'Animais e criaturas de montaria.' }, { n: 'Dirigir', d: 'Veículos terrestres.' }, { n: 'Pilotar', d: 'Aeronaves.' },
  { n: 'Navegar', d: 'Embarcações.' }, { n: 'Domesticação' }, { n: 'Estratégia', d: 'Táticas de combate, planos e leitura do campo de batalha.' }
];
// fichas antigas: "Pilotar" valia para os três tipos de veículo
const PROF_OLD_PILOT = ['Dirigir', 'Pilotar', 'Navegar'];

// ── Equipamento em efeito ao mesmo tempo: 2 armas (escudo conta como arma), 1 armadura, 2 acessórios ──
const EQUIP_LIMITS = { arma: 2, armadura: 1, acessorio: 2 };
const EQUIP_SLOT_NAMES = { arma: 'Armas', armadura: 'Armadura', acessorio: 'Acessórios' };
function equipSlot(e) {
  const t = String(e?.t || '');
  if (/^Armas|^Escudo/i.test(t)) return 'arma';
  if (/^Armadura/i.test(t)) return 'armadura';
  if (/^Acess/i.test(t)) return 'acessorio';
  return null; // consumíveis e outros não ficam "equipados": vão para o COMP
}

// ── Limitação de skills por nível. O Guardião vem extraído do texto (a.limits); as dos outros arquétipos estão aqui,
// no mesmo molde: categoria principal [1,1,4,8,14,18] (chega ao tier 6), secundária [1,3,8,14,21,—],
// média [2,5,10,16,24,—], fraca [3,6,10,18,26,—]. O texto do livro traz as mesmas tabelas. O mestre pode editar (S.db.limits). ──
const LIM_MAIN = [1, 1, 4, 8, 14, 18], LIM_SEC = [1, 3, 8, 14, 21, null], LIM_MID = [2, 5, 10, 16, 24, null], LIM_WEAK = [3, 6, 10, 18, 26, null];
const ARCH_LIMITS_BOOK = {
  // guerreiro versátil: físicas se destacam; magia e suporte "até certo ponto"
  'Polímata': { 'Física': LIM_MAIN, 'Mágica': LIM_SEC, 'Efeito': LIM_WEAK, 'Suporte': LIM_SEC },
  // explorador furtivo (AGI/SOR): golpes físicos e efeitos para emboscar; frágil e pouco mágico
  'Batedor': { 'Física': LIM_SEC, 'Mágica': LIM_WEAK, 'Efeito': LIM_SEC, 'Suporte': LIM_MID },
  // magias de mundo e dano elemental explosivo
  'Feiticeiro': { 'Física': LIM_WEAK, 'Mágica': LIM_MAIN, 'Efeito': LIM_SEC, 'Suporte': LIM_MID },
  // magias de mundo focadas em efeitos de status e debuffs
  'Trapaceiro': { 'Física': LIM_WEAK, 'Mágica': LIM_SEC, 'Efeito': LIM_MAIN, 'Suporte': LIM_MID }
};
// tabela em uso: edição do mestre > livro
function archLimits(a) {
  const ov = typeof S !== 'undefined' && S?.db?.limits?.[a.name];
  if (ov) return { lim: ov, src: 'mestre' };
  if (a.limits) return { lim: a.limits, src: 'livro' };
  if (ARCH_LIMITS_BOOK[a.name]) return { lim: ARCH_LIMITS_BOOK[a.name], src: 'livro' };
  return { lim: null, src: '' };
}

// ── Subir de nível: o que cada nível traz ──
const AFF_MAX = 10;                  // afinidade vai de −10 a +10
const LV_VANT_LEVELS = [10, 20];     // vantagem extra de qualquer arquétipo
const LV_HPMP_LEVELS = [10, 20, 30]; // +10% de HP e MP máximos
const LV_ARCH_SWAP = 10;             // a partir daqui pode trocar o arquétipo base
function levelGains(nl) {
  return { per: nl % 4 === 0, aff: nl % 2 === 0, vant: LV_VANT_LEVELS.includes(nl), arch: nl === LV_ARCH_SWAP, pct: LV_HPMP_LEVELS.includes(nl) };
}
const vantSlotsAt = lv => LV_VANT_LEVELS.filter(x => lv >= x).length; // vantagens extras que o nível já liberou
const affLevelPoints = (lv, from = 1) => Math.floor(lv / 2) - Math.floor(from / 2); // +1 a cada nível par

// EXP para o próximo nível (zera a cada nível); depois do 20 cresce 100 mil por nível
const EXP_NEXT = [0, 100, 350, 900, 2100, 3900, 6000, 10700, 16000, 23000, 31000, 40000, 50000, 61000, 73000, 86000, 100000, 120000, 150000, 190000, 250000];
function expToNext(level) { return level < EXP_NEXT.length ? EXP_NEXT[level] : 250000 + (level - 20) * 100000; }
// EXP base de um demônio pelo nível inicial
const EXP_BASE = [0, 50, 90, 190, 325, 550, 850, 1100, 1800, 2900, 4200, 7500, 9200, 12000, 15000, 18610, 24500, 27500, 31495, 35000, 42000];
const EXP_MAXDIFF = d => (d >= 3 ? 1.5 : d === 2 ? 1.25 : 1);
const EXP_DIFFICULTY = [{ n: 'Fácil', m: 1 }, { n: 'Razoável', m: 1.1 }, { n: 'Difícil', m: 1.25 }, { n: 'Desafiador', m: 1.5 }];

// Níveis de dado (lido de cima para baixo, da esquerda para a direita)
const DICE_LEVELS = ['1', '1d2', '1d4', '1d6', '1d8', '1d10', '1d12', '2d6+1d4', '3d6', '3d6+1d4', '4d6', '5d6', '5d8', '6d8', '7d8', '8d8', '9d8', '10d8', '11d8', '12d8'];

const TDC_BOOK = [
  ['Ataque Básico', '0'], ['Perícia', '+4'], ['Deslocamento', '0'], ['Falar rapidamente', '+3'], ['Falar', '-1'],
  ['Magias tier 1 e 2', '0'], ['Magias tier 3 e 4', '-1'], ['Magias AoE', '-1'], ['Passivas', '+4'], ['Buffs, Debuffs e Cura', '0.5'],
  ['Skills Físicas', '0'], ['Skills Físicas AoE', '-2'], ['Efeitos de Status', '0'], ['Efeitos de Status AoE', '-2']
];

// Efeitos de status (tabela do livro)
const EFFECTS_BOOK = [
  { n: 'Geladura', g: 'Nervos', hit: 'SOR', res: 'VIT', exit: 'SOR + MAG', d: 'Impede reações e ações bônus. Diminui o dano causado em 25%.' },
  { n: 'Paralisia', g: 'Nervos', hit: 'SOR', res: 'VIT', exit: 'SOR + MAG', note: 'Se falhar no teste do turno, a ação é pulada.', d: 'Teste de VIT para se livrar; se falhar, a ação é pulada. Vantagem para acertar o alvo.' },
  { n: 'Queimadura', g: 'Nervos', hit: 'SOR', res: 'VIT', exit: 'SOR + MAG', d: 'Dano por turno: 20% do dano da skill que causou + MAG.' },
  { n: 'Veneno', g: 'Nervos', hit: 'SOR', res: 'VIT', exit: 'SOR + MAG', lim: 0, note: 'Rola para sair todo turno, mas não acaba sozinho depois de 3 rodadas.', d: '10% do HP máximo por turno, no fim do turno, até ser removido.' },
  { n: 'Lentidão', g: 'Nervos', hit: 'SOR', res: 'FOR', exit: 'SOR + MAG', d: 'Deslocamento pela metade e −1 de TdC em todas as ações.' },
  { n: 'Aprisionamento', g: 'Nervos', hit: 'SOR', res: 'FOR', exit: 'SOR + INT', d: 'Sem Esquiva, deslocamento 0 e sem Zona de Ameaça.' },
  { n: 'Atordoamento', g: 'Nervos', hit: 'SOR ou FOR', res: 'VIT', exit: 'SOR ou FOR + MAG ou FOR', note: 'Não age na rodada em que se livra.', d: 'Sem ações; todo ataque acerta (sem dano bônus). Não age na rodada em que sai.' },
  { n: 'Confusão', g: 'Mente', hit: 'SOR', res: 'INT', exit: 'SOR + INT', d: '1d4: 1 age normal, 2 foge, 3 ataca aliado, 4 joga um item no chão. Para defender, 1d4 e tirar 1 ou 2.' },
  { n: 'Charme', g: 'Mente', hit: 'MAG', res: 'INT', exit: 'SOR + MAG', note: 'Se não for removido por magia, perde a ação da rodada em que se livra.', d: '1d4: 1 nada, 2 ataca aliado, 3 dá suporte ao inimigo, 4 obedece quem deu o charme.' },
  { n: 'Adormecer', g: 'Mente', hit: 'SOR', res: 'VIT', exit: 'SOR + INT', lim: 0, note: 'Dura até acordar (sem limite de rodadas).', d: 'Sem ações até acordar. Ataque nele é crítico com +100% de dano, mas acorda.' },
  { n: 'Felicidade', g: 'Mente', hit: 'SOR', res: 'INT', exit: 'SOR + MAG', d: '50% de cancelar cada ação (1d100 acima de 50, sem SOR).' },
  { n: 'Fúria', g: 'Mente', hit: 'SOR', res: 'INT', exit: 'SOR + MAG', d: 'Só ataques básicos. Causa +25% de dano e recebe +50%.' },
  { n: 'Angústia', g: 'Mente', hit: 'SOR', res: 'MAG', exit: 'SOR + MAG', d: 'Não causa críticos; recebe crítico com 47–50. Causa 25% a menos de dano.' },
  { n: 'Medo', g: 'Mente', hit: 'SOR', res: 'INT', exit: 'SOR + INT', d: 'Não ataca quem deu o Medo; a até 3 m dele, desvantagem em tudo.' },
  { n: 'Moléstia', g: 'Maldição', hit: 'SOR', res: 'SOR', exit: 'SOR + MAG', d: 'Não regenera HP/MP. Modificadores pela metade (menos CAR e SOR).' },
  { n: 'Inibição', g: 'Maldição', hit: 'SOR', res: 'MAG', exit: 'SOR + MAG', d: 'Nenhuma habilidade nem poder único (exceto de linhagem). Passivas desativadas.' },
  { n: 'Petrificação', g: 'Maldição', hit: '—', res: '—', exit: 'Só skills/itens', lim: 0, noRoll: true, note: 'Não há teste para sair: só habilidades (Petradi) ou itens.', d: 'Sem consciência. Dano físico pela metade; a 0 de HP danos permanentes, mais um ataque e morre. Petradi remove.' },
  { n: 'Possessão', g: 'Maldição', hit: 'MAG', res: 'MAG', exit: 'MAG', lim: 0, note: 'Resistido enquanto o demônio possuir alguém (sem limite de rodadas).', d: 'Só demônios usam. Controla os movimentos do possuído.' },
  { n: 'Ilusão', g: 'Maldição', hit: 'SOR', res: 'MAG', exit: 'SOR + MAG', d: '−5 de acerto e sem reações.' },
  { n: 'Transformação', g: 'Maldição', hit: 'SOR', res: 'VIT ou MAG', exit: 'SOR + VIT ou MAG', d: 'Vira outra criatura; depende da habilidade.' }
];
// o mestre pode reescrever a tabela de efeitos e a de TdC (S.db.effects / S.db.tdc); sem edição vale a do livro
function dbEffects() { return (typeof S !== 'undefined' && S?.db?.effects) || EFFECTS_BOOK; }
function dbTdc() { return (typeof S !== 'undefined' && S?.db?.tdc) || TDC_BOOK; }
const EFFECT_MAX_ROUNDS = 3;     // ninguém fica preso no mesmo efeito por mais de 3 rodadas (salvo exceções)
const EFFECT_EASE_PER_ROUND = 6;  // a dificuldade para sair cai 6 por rodada
const EFFECT_MIN_DIFF = 25;
const effectDef = n => dbEffects().find(e => e.n === n) || null;
// o que alguns efeitos rolam ou causam a cada turno (botão no chip do efeito)
const EFFECT_TURN = {
  'Veneno': { btn: '−10% HP', tip: 'Fim do turno: perde 10% do HP máximo', kind: 'pct', pct: 10 },
  'Queimadura': { btn: 'QUEIMAR', tip: 'Dano por turno: 20% do dano da skill que causou + MAG', kind: 'burn' },
  'Confusão': { btn: '1d4', tip: 'Início do turno: 1 age normal, 2 foge, 3 ataca aliado, 4 joga um item no chão', kind: 'die', die: 4, out: ['age normalmente', 'foge', 'ataca um aliado', 'joga um item no chão'] },
  'Charme': { btn: '1d4', tip: 'Início do turno: 1 nada, 2 ataca aliado, 3 dá suporte ao inimigo, 4 obedece quem deu o charme', kind: 'die', die: 4, out: ['nada acontece', 'ataca um aliado', 'dá suporte ao inimigo', 'obedece quem deu o charme'] },
  'Felicidade': { btn: '1d100', tip: 'Cada ação: acima de 50 a ação é cancelada (sem SOR)', kind: 'cancel' }
};
// limite de rodadas do efeito (0 = sem limite)
const effectLimit = e => (e && e.lim !== undefined ? e.lim : EFFECT_MAX_ROUNDS);
// soma de uma expressão do livro como "SOR + MAG" ou "SOR ou FOR + MAG ou FOR" (em "ou" vale o maior)
function attrExprSum(expr, attrs) {
  return String(expr || '').split('+').reduce((tot, part) => {
    const ks = part.split(/\bou\b/).map(s => s.trim()).filter(k => ATTR_KEYS.includes(k));
    return tot + (ks.length ? Math.max(...ks.map(k => Number(attrs?.[k]) || 0)) : 0);
  }, 0);
}
// dificuldade para sair: atributos de "Dificuldade para Sair" do lançador (valor total) + nível, mínimo 25
// dificuldade para sair = nível do lançador + afinidade dele no elemento do efeito + atributos de "sair" (totais), mínimo 25
function effectExitDiff(e, casterAttrs, casterLevel, casterAff = 0) {
  return Math.max(EFFECT_MIN_DIFF, attrExprSum(e?.exit, casterAttrs) + (Number(casterLevel) || 0) + (Number(casterAff) || 0));
}
// afinidade de alguém no elemento (grupo) do efeito: Nervos, Mente ou Maldição
const effectAffOf = (e, o) => Number(o?.aff?.[e?.g]?.v) || 0;
// dificuldade na rodada atual: cai 6 por rodada já passada, nunca abaixo de 25
const effectDiffNow = (diff, age) => Math.max(EFFECT_MIN_DIFF, (Number(diff) || EFFECT_MIN_DIFF) - EFFECT_EASE_PER_ROUND * (Number(age) || 0));
// atributo de resistência do alvo para sair (valor total; em "ou" vale o maior)
const effectResistVal = (e, attrs) => attrExprSum(e?.res, attrs);
// bônus do alvo para sair: d50 + nível do alvo + afinidade dele no elemento + resistência (total)
const effectEscapeBonus = (e, attrs, level, aff) => effectResistVal(e, attrs) + (Number(level) || 0) + (Number(aff) || 0);
// ao aplicar, cada +1 de afinidade no elemento vale 2% (2 pontos no d100), para quem aplica e para quem resiste
const EFFECT_AFF_APPLY = 2;

// Buffs/debuffs de combate (acumulam até 2)
const BUFFS = [
  { k: 'taru', n: 'Taru', up: 'Tarukaja', down: 'Tarunda', d: '±25% de dano físico causado' },
  { k: 'maka', n: 'Maka', up: 'Makakaja', down: 'Makanda', d: '±25% de dano mágico causado' },
  { k: 'raku', n: 'Raku', up: 'Rakukaja', down: 'Rakunda', d: '∓25% de dano recebido' },
  { k: 'suku', n: 'Suku', up: 'Sukukaja', down: 'Sukunda', d: '±4 de acerto e ±2 em ESQ/DEF' }
];

// Linhagens (o texto completo de cada uma está em MT_BOOK.lineageText)
const LINEAGES = [
  {
    n: 'Persona User', wip: true, pp: 24, slots: { A: 4, P: 2, Au: 1 }, res: [],
    note: 'Linhagem em processo de atualização no livro: os números são provisórios, combine com o mestre.'
  },
  {
    n: 'Star Summoner', pp: 25, slots: { A: 4, P: 2, Au: 1 }, grow: [['A', 4], ['P', 6]],
    res: [{ k: 'SP', n: 'Star Power', calc: 'sp' }], magn: null, demons: { summoned: 1, stock: 3 },
    note: 'SP = média dos 3 maiores atributos + 2 por nível. Melhorar skill: 5 SP × tier. Invocar: (Nível/2)+1 de SP por 4 horas.'
  },
  {
    n: 'Devil Summoner', pp: 24, slots: { A: 2, P: 3, Au: 2 }, grow: [['P', 5]], magn: [1000, 500],
    res: [], demons: { summoned: 3, stock: 5, stockAt: [8, 16] },
    note: 'Só aprende habilidades por Cartas de Habilidade ou eventos. Não começa com demônios. Custos de MAGn a cada 1 hora invocado.'
  },
  {
    n: 'Demon Gazer', pp: 27, slots: { A: 7, P: 2, Au: 1 }, grow: [['A', 5], ['P', 5]], magn: [700, 350],
    res: [], keys: [6, 8],
    note: 'Demon Keys: 6 slots (+1 a cada nível múltiplo de 8). Gazer Bolt: 4d6 (+1d6 a cada 4 níveis), custo 30 + 5×nível + dano em MAGn.'
  },
  {
    n: 'Elysium Traveler', pp: 24, slots: { A: 6, P: 3, Au: 1 }, grow: [['A', 6], ['P', 6]], magn: null,
    res: [{ k: 'EL', n: 'Él', calc: 'el' }],
    note: 'Sem MAGn: usa Él (6 + 1 por nível). Descanso longo recupera 3 Él (+1 a cada 3 níveis). Bênção de Elysium nos níveis 5, 10 e 15.'
  },
  {
    n: 'Atma Avatar', pp: 24, slots: { A: 7, P: 4, Au: 1 }, grow: [['A', 7]], magn: [1000, 250],
    res: [{ k: 'SAN', n: 'Sanidade', max: 100 }, { k: 'AP', n: 'Pontos de Atma' }], atma: true,
    note: 'Transformar: 35 + 7×nível de MAGn e 5 de Sanidade. A partir da 2ª rodada: 5 + 3×nível de MAGn e 2 de Sanidade por rodada.'
  },
  {
    n: 'Demi-Fiend', pp: 26, slots: { A: 6, P: 5, Au: 1 }, growAt: { A: [6, 12, 18, 24], P: [8, 18] }, magn: [450, 225],
    res: [], demons: { summoned: 1, stock: 4 }, extraAttr: 5,
    note: '+5 pontos de atributo aleatórios no nível 1. Defende com o próprio corpo. Custo dos demônios a cada 3 horas.'
  },
  {
    n: 'Thenian', pp: 27, slots: { A: 4, P: 2, Au: 1 }, grow: [['A', 5]], magn: [950, 315],
    res: [], traits: 4, races: ['Canídeo', 'Felídeo', 'Ave', 'Leporídeo'],
    note: '4 slots de características raciais de demônios: 10 × nível do demônio + 60 de MAGn por característica.'
  }
];
const LINEAGE_TEXT_KEY = { 'Elysium Traveler': 'Elysium Travelers' };

// Mutação de demônio (1d6)
const MUTATIONS = [
  '+15% de HP e MP permanentes, +1 de DEF, ESQ e PP.',
  '+3 pontos de atributo à escolha.',
  'Melhoria +2 numa habilidade (como no Star Summoner: nome +2, tier +2, o mestre anota o que melhora) e +1 na afinidade do tipo dela.',
  'Resistência a um elemento aleatório (+1 de afinidade). Já resiste → Nulo → Absorção → +4 de afinidade.',
  'Uma habilidade aleatória vira outra sorteada do banco inteiro, se o demônio quiser.',
  'Permite evolução: evolui 2 níveis depois deste.'
];

// Raças de demônios (grupos e sub-raças)
const DEMON_RACES = [
  { g: 'Deity', subs: ['Deity', 'Megami', 'Amatsu', 'Enigma'] },
  { g: 'Kishin', subs: ['Kishin', 'Fury', 'Vile', 'Lady'] },
  { g: 'Fiend', subs: ['Fiend', 'Tyrant', 'Fallen', 'Genma', 'Night', 'Fairy', 'Yoma'] },
  { g: 'Beast', subs: ['Beast', 'Avatar', 'Wilder', 'Avian', 'Raptor'] },
  { g: 'Dragon', subs: ['Dragon', 'Snake', 'Drake'] },
  { g: 'Fouls', subs: ['Foul', 'Vermin', 'Haunt', 'Machine', 'Undead'] },
  { g: 'Oni', subs: ['Touki', 'Brute', 'Femme', 'Jaki', 'Jirae'] },
  { g: 'Elements', subs: ['Element', 'Mitama'] },
  { g: 'Outros', subs: ['Bit'] }
];

// Aplicativos do COMP
const COMP_APPS = [
  { n: 'Inventário de Dados', std: true, d: 'Guarda itens em forma digital (memória de 30, itens ocupam 1 a 7).' },
  { n: 'Telecomunicador', std: true, d: 'E-mail criptografado entre IDs registrados mutuamente.' },
  { n: 'Mapper v.1', std: true, d: 'Mapeia por onde o grupo passou e avisa de Ninhos de Demônio.' },
  { n: 'Mapper v.2', d: 'Também mostra a entrada do ninho e como entrar.' },
  { n: 'Áudio', d: 'Envia e recebe mensagens de voz.' },
  { n: 'Registrador de Terminais', d: 'Registra terminais e teletransporta entre eles.' },
  { n: 'Compêndio de Demônios', d: 'Registra tudo o que viu os demônios usarem; re-invocação na Catedral das Sombras.' },
  { n: 'Compêndio de Demônios v.2', d: 'Ação Padrão: analisa um demônio e descobre fraquezas e resistências.' },
  { n: 'Compêndio de Demônios v.3', d: 'Invoca direto do compêndio, por um preço maior (requer v.2).' },
  { n: 'Transferência de Magnetita', d: 'Passa MAGn para quem também tem o aplicativo.' },
  { n: 'Transferência de Magnetita v.2', d: 'Absorve MAGn de corpos de demônio (requer Absorção de Demônios).' },
  { n: 'Absorção de Demônios', d: 'Transforma corpos de demônio em Materiais.' },
  { n: 'Espaço de Habilidade', d: 'COMP-Arma: +1 slot de habilidade (até 2).' }
];
const COMP_MEMORY = 30;

// Equipamentos e itens do livro
const ITEMS = [
  { n: 'Pedra de Vida', t: 'Restauração', d: 'Restaura 30% do HP máximo.', size: 1 },
  { n: 'Medicamento', t: 'Restauração', d: 'Restaura 15 de HP.', size: 1 },
  { n: 'Gota da Alma', t: 'Restauração', d: 'Restaura 10 de MP.', size: 1 },
  { n: 'Kit de Primeiros Socorros', t: 'Restauração', d: '5 usos. Restaura Cura + Cura (Perícia). Estabiliza HP negativo.', size: 2 },
  { n: 'Soco Inglês', t: 'Armas de Punho', dmg: '1d4 + FOR + Impacto', d: 'Não pode ser usado para defesa.', size: 1 },
  { n: 'Sig Sauer P322', t: 'Armas de Fogo', dmg: '1d10 + Perfurante', dur: 15, d: 'Pente de 21. AE 7 m / AD 14 m.', size: 2 },
  { n: 'Springfield Echelon 4.5F', t: 'Armas de Fogo', dmg: '1d8 + Perfurante', dur: 15, d: 'Pente de 17. AE 9 m / AD 14 m.', size: 2 },
  { n: 'Korth Mongoose', t: 'Armas de Fogo', dmg: '3d4 + Perfurante', dur: 25, d: 'Revólver, 6 munições. AE 9 m / AD 12 m.', size: 2 },
  { n: 'Staccato HD P4', t: 'Armas de Fogo', dmg: '1d8 + Perfurante', d: 'Pode usar como ação bônus. Pente de 15. AE 7 m / AD 14 m.', size: 2 },
  { n: 'Machado de Pedregulho', t: 'Armas Versáteis', dmg: '1d4 + FOR + Impacto', dur: 90, size: 3 },
  { n: 'Kotetsu', t: 'Armas Versáteis', dmg: '1d6 + FOR + Corte', dur: 50, size: 3 },
  { n: 'Katana', t: 'Armas Versáteis', dmg: '1d10 + FOR + Corte', dur: 65, d: 'Duas mãos (uma mão com 20 de TEC e FOR).', size: 4 },
  { n: 'Kiku-Ichimonji', t: 'Armas Versáteis', dmg: '2d8 + TEC + Corte', d: 'Ou 1d10 + FOR + Impacto.', size: 4 },
  { n: 'Gladius', t: 'Armas Versáteis', dmg: '1d12 + FOR + Corte', dur: 75, d: '+1d6 em todas as habilidades físicas.', size: 3 },
  { n: 'Espada Grande', t: 'Armas Pesadas', dmg: '1d12 + FOR + Corte', dur: 100, d: 'Duas mãos (−10 com uma; 35 de FOR permite uma).', size: 6 },
  { n: 'Grande Machado', t: 'Armas Pesadas', dmg: '2d6 + FOR + Corte', dur: 80, d: 'Duas mãos (−10 com uma; 35 de FOR sem penalidade).', size: 6 },
  { n: 'Marreta de Pedra', t: 'Armas Pesadas', dmg: '2d6 + FOR + Impacto', dur: 80, d: 'Uma mão só com 30 de FOR.', size: 6 },
  { n: 'Alabarda dos Thenians', t: 'Armas Pesadas', dmg: '3d6 + FOR + Corte', dur: 80, d: 'Duas mãos (−10 com uma).', size: 6 },
  { n: 'Cajado de Madeira', t: 'Armas Marciais', dmg: '1d2 + FOR + Impacto', dur: 50, size: 4 },
  { n: 'Tonfa Básica', t: 'Armas Marciais', dmg: '1d4 + FOR + Impacto', dur: 75, def: 2, size: 2 },
  { n: 'Rapieira', t: 'Armas Marciais', dmg: '1d6 + FOR + Perfurante', dur: 50, size: 3 },
  { n: 'Foice Longa', t: 'Armas Marciais', dmg: '2d6 + FOR + Corte', dur: 60, d: 'Com duas mãos o dano vira 2d8.', size: 5 },
  { n: 'Jacknife', t: 'Armas Leves', dmg: '1d2 + FOR + Corte', dur: 20, d: 'Também é arma de arremesso.', size: 1 },
  { n: 'Punhal', t: 'Armas Leves', dmg: '1d4 + TEC + Perfurante', size: 1 },
  { n: 'Butterfly Knife', t: 'Armas Leves', dmg: '1d2 + AGI + Corte', size: 1 },
  { n: 'Karambit', t: 'Armas Leves', dmg: '1d4 + TEC + Corte', dur: 40, size: 1 },
  { n: 'Arco Recurvado', t: 'Armas de Longo Alcance', dmg: '1d8 + TEC + Perfurante', dur: 10, d: 'AE 12 m / AD 18 m.', size: 5 },
  { n: 'Besta de Uma Mão', t: 'Armas de Longo Alcance', dmg: '1d6 + TEC + Perfurante', dur: 15, d: 'AE 8 m / AD 10 m.', size: 3 },
  { n: 'Besta de Duas Mãos', t: 'Armas de Longo Alcance', dmg: '1d10 + TEC + Perfurante', dur: 30, d: '−5 corpo a corpo. AE 8 m / AD 12 m.', size: 5 },
  { n: 'Restos de Madeira', t: 'Armas Improvisadas', dmg: '1d4 + FOR + Impacto', dur: 20, d: 'Perde 1 de durabilidade por golpe.', size: 3 },
  { n: 'Escudo de Madeira', t: 'Escudos', dmg: 'FOR + Impacto', dur: 100, def: 2, size: 4 },
  { n: 'Escudo de Sucata', t: 'Escudos', dmg: '1d2 + FOR + Impacto', dur: 125, def: 3, size: 4 },
  { n: 'Escudo de Ferro', t: 'Escudos', dmg: '1d8 + FOR + Impacto', dur: 200, def: 4, size: 5 },
  { n: 'Trapos Improvisados', t: 'Armaduras', def: 1, dur: 100, size: 2 },
  { n: 'Roupa Revestida', t: 'Armaduras', def: 2, dur: 150, size: 3 },
  { n: 'Armadura de Couro', t: 'Armaduras', def: 2, armor: '1d4', dur: 150, size: 4 },
  { n: 'Colete Kevlar', t: 'Armaduras', def: 1, dur: 100, d: 'Reduz 50% do dano de armas de fogo.', size: 3 },
  { n: 'Armadura de Ferro', t: 'Armaduras', heavy: true, def: 5, armor: '1', esq: -5, dur: 350, d: '−1 de deslocamento.', size: 7 },
  { n: 'Armadura de Samurai', t: 'Armaduras', heavy: true, def: 5, armor: '1d6', dur: 300, size: 7 },
  { n: 'Tênis de Corrida', t: 'Acessórios', move: 1, size: 1 },
  { n: 'Brinco de Aquarius', t: 'Acessórios', esq: 2, size: 1 },
  { n: 'Colar de Proteção', t: 'Acessórios', d: 'Resistência a um elemento ou efeito (aumenta a afinidade um estágio).', size: 1 },
  { n: 'Bolsa de Facas', t: 'Outros', d: 'Guarda até 4 facas ou armas de arremesso.', size: 2 },
  { n: 'Kit de Disfarce', t: 'Outros', d: 'Tinta para 5 usos.', size: 2 },
  { n: 'Caixa de Munição para Pistola', t: 'Outros', d: '20 munições.', size: 1 },
  { n: 'Caixa de Munição para Revólver', t: 'Outros', d: '8 munições.', size: 1 },
  { n: 'Caixa de Munição para Fuzil', t: 'Outros', d: '40 munições.', size: 1 }
];
