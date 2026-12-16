// ═══ Núcleo: estado salvo, utilitários, dados (rolagens), banco editável, fórmulas e cálculos derivados ═══

const STORE_KEY = 'megaten.comp.v1';
const APP_VERSION = '1.1.0';
// senhas guardadas só como hash (sha256 de "mt-comp:" + senha)
const MASTER_HASH_DEFAULT = '877cb6c694926e3ff7bc4b3df89089e2445c9338eb428e4a2e9bc32a89ac36f8'; // acesso do mestre
const ADMIN_HASH = '67a1c586622ec07cde53f840b5bd8e1a6223df737cff495deca099b58e60b3c1';          // troca a senha do mestre

let S = null; // estado salvo inteiro

function freshState() {
  return {
    v: 1, chars: [], activeId: null, compendium: [], looseComps: [], log: [], combat: null, db: {}, seeded: 0,
    settings: { scan: true, font: 'retro', size: 'normal', dice: 'normal', gmNotes: '', masterHash: MASTER_HASH_DEFAULT }
  };
}
const SEED_VERSION = 1;
function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
    const j = raw ? JSON.parse(raw) : null;
    S = Object.assign(freshState(), j && typeof j === 'object' && !Array.isArray(j) ? imgResolve(j) : {}); // "idb:…" → imagens
  } catch (e) {
    // dados salvos ilegíveis: guarda uma cópia antes de começar do zero, para não perder nada
    try { localStorage.setItem(STORE_KEY + '.corrompido.' + Date.now(), raw); } catch (e2) { /* sem espaço */ }
    S = freshState(); UI.loadWarn = 'Os dados salvos estavam danificados. Uma cópia foi guardada no navegador e o COMP começou vazio.';
  }
  const fresh = freshState();
  ['chars', 'compendium', 'log', 'looseComps'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
  S.looseComps = S.looseComps.filter(p => p && typeof p === 'object').map(normalizeCompDev);
  S.chars = S.chars.filter(c => c && typeof c === 'object' && !Array.isArray(c));
  S.compendium = S.compendium.filter(d => d && typeof d === 'object');
  S.log = S.log.filter(l => l && typeof l.h === 'string');
  S.chars.forEach(c => { if (!c.id) c.id = uid(); if (typeof c.name !== 'string') c.name = String(c.name ?? 'Sem nome'); });
  if (!S.chars.some(c => c.id === S.activeId)) S.activeId = S.chars[0]?.id || null;
  if (S.combat && (typeof S.combat !== 'object' || !Array.isArray(S.combat.list))) S.combat = null;
  S.settings = Object.assign(fresh.settings, S.settings && typeof S.settings === 'object' ? S.settings : {});
  S.db = S.db && typeof S.db === 'object' ? S.db : {};
  S.chars.forEach(c => { normalizeChar(c); c.demons.forEach(normalizeDemon); }); fuseAlignMigrate();
  S.compendium.forEach(d => compLevelSync(normalizeDemon(d))); compXNormalize();
  seedCompendium(); syncBuiltinData();
  if (typeof applyPack === 'function') applyPack(); // HTML de jogadores: dados do mestre embutidos
}
// coloca no compêndio os demônios do documento do autor (uma vez por versão; não duplica nem sobrescreve edições)
function seedCompendium() {
  if (typeof MT_SEED === 'undefined' || !MT_SEED || num(S.seeded) >= SEED_VERSION) return;
  MT_SEED.demons.forEach(raw => {
    if (S.compendium.some(d => d.seedName === raw.name)) return;
    S.compendium.push(seedDemon(raw));
  });
  S.seeded = SEED_VERSION; saveState(true);
}
// assinatura dos dados que vêm dentro do arquivo (livro, habilidades e compêndio do autor)
function builtinHash() {
  let h = 0x811c9dc5; const add = s => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
  add(JSON.stringify(typeof MT_SEED !== 'undefined' ? MT_SEED : null)); add(typeof MT_BOOK !== 'undefined' ? MT_BOOK.text + JSON.stringify(MT_BOOK.skills) : '');
  // imagem nova (ou trocada) de um demônio também conta como dado novo
  const P = typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.portraits; if (P) add(Object.keys(P).map(k => k + ':' + P[k].length + P[k].slice(-24)).join('|'));
  return h.toString(36);
}
// arquivo novo com dados novos: os demônios do documento no compêndio são substituídos pela versão nova.
// Fichas de jogador, demônios contratados e demônios criados à mão (sem seedName) não mudam.
// A versão anterior do compêndio fica guardada no navegador por segurança.
function syncBuiltinData() {
  if (typeof MT_SEED === 'undefined' || !MT_SEED) return;
  const h = builtinHash(); if (S.dataHash === h) return;
  const first = !S.dataHash;
  const copy = storeStringify({ t: Date.now(), compendium: S.compendium, db: S.db });
  try { localStorage.setItem(STORE_KEY + '.antes-da-atualizacao', copy); } catch (e) { /* sem espaço: segue */ }
  MT_SEED.demons.forEach(raw => {
    const i = S.compendium.findIndex(d => d.seedName === raw.name); const fresh = seedDemon(raw);
    if (i >= 0) {
      // o que o mestre pôs no registro continua: preço de fusão, notas, token e a imagem própria (se o arquivo não trouxer uma)
      const old = S.compendium[i]; fresh.id = old.id;
      ['fusePrice', 'notes', 'token'].forEach(k => { if (old[k] !== undefined && old[k] !== '') fresh[k] = old[k]; });
      if (!fresh.img && old.img) fresh.img = old.img;
      S.compendium[i] = fresh;
    } else S.compendium.push(fresh);
  });
  S.dataHash = h; if (typeof BOOK_CHAPS !== 'undefined') BOOK_CHAPS = null; saveState(true);
  if (!first) UI.loadInfo = 'Dados novos do livro e do compêndio carregados.';
}
let _saveTimer = null;
function saveState(now) {
  clearTimeout(_saveTimer);
  const doSave = () => {
    try { const txt = storeStringify(S); localStorage.setItem(STORE_KEY, txt); storeWarnCheck(); bkAfterSave(txt); }
    catch (e) { toast('Não consegui salvar: o armazenamento está cheio. Baixe um backup e veja o que pesa em MENU → ARMAZENAMENTO.', 'bad'); }
  };
  if (now) doSave(); else _saveTimer = setTimeout(doSave, 150);
}

// ── utilitários ──
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d = 0) => { if (v === null || v === undefined || v === '') return d; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
const sign = n => (n > 0 ? '+' + fmt(n) : fmt(n));
const fmt = n => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10).replace('.', ','));
const deep = o => JSON.parse(JSON.stringify(o));
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Arredondamento do livro: 0,1–0,4 para baixo; 0,5 fica; 0,6–0,9 para cima
function roundMT(x) {
  const neg = x < 0; x = Math.abs(x);
  const f = Math.floor(x), fr = Math.round((x - f) * 100) / 100;
  const r = fr < 0.5 ? f : fr === 0.5 ? f + 0.5 : f + 1;
  return neg ? -r : r;
}

// SHA-256 (para as senhas; síncrono e sem depender de HTTPS)
function sha256(str) {
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const bytes = new TextEncoder().encode(str); const l = bytes.length; const nBlk = ((l + 9 + 63) >> 6);
  const w = new Uint32Array(nBlk * 16);
  for (let i = 0; i < l; i++) w[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  w[l >> 2] |= 0x80 << (24 - (l % 4) * 8); w[nBlk * 16 - 1] = l * 8;
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const r = (x, n) => (x >>> n) | (x << (32 - n)); const W = new Uint32Array(64);
  for (let b = 0; b < nBlk; b++) {
    for (let t = 0; t < 64; t++) {
      if (t < 16) W[t] = w[b * 16 + t];
      else { const s0 = r(W[t - 15], 7) ^ r(W[t - 15], 18) ^ (W[t - 15] >>> 3), s1 = r(W[t - 2], 17) ^ r(W[t - 2], 19) ^ (W[t - 2] >>> 10); W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0; }
    }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + W[t]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const passHash = p => sha256('mt-comp:' + p);
// senha do mestre trocada pelo app: sal aleatório + muitas voltas de SHA-256. Quem pega o arquivo e tenta adivinhar
// a senha no próprio computador gasta ~40.000× mais tempo por tentativa (a senha padrão e a de administrador seguem no formato antigo).
const PASS_ROUNDS = 40000;
const PASS_MIN = 10;
const randHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
function passStretch(p, salt, rounds = PASS_ROUNDS) {
  let h = sha256(salt + ':' + p);
  for (let i = 1; i < rounds; i++) h = sha256(h + salt);
  return h;
}
function masterCheck(pw) {
  const k = S.settings.masterKdf;
  return (k?.salt ? passStretch(pw, k.salt, num(k.rounds, PASS_ROUNDS)) : passHash(pw)) === S.settings.masterHash;
}
function masterSet(pw) {
  const salt = randHex(16);
  S.settings.masterKdf = { salt, rounds: PASS_ROUNDS };
  S.settings.masterHash = passStretch(pw, salt);
}
// força da senha nova: tamanho e variedade (só um aviso; o mínimo é PASS_MIN caracteres)
function passStrength(p) {
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^\w]/].filter(r => r.test(p)).length + (/\s/.test(p) ? 1 : 0);
  const score = p.length >= 16 ? 3 : p.length >= 12 ? 2 : p.length >= PASS_MIN ? 1 : 0;
  return Math.min(3, score + (kinds >= 3 && score ? 1 : 0));
}
const isDefaultPass = () => S.settings.masterHash === MASTER_HASH_DEFAULT;

// ── dados ──
// rnd: sorteio puro (não aparece na bandeja). die/rollDice/d50: dados de verdade, mostrados na bandeja animada.
function rnd(n) {
  if (n <= 1) return 1;
  const a = new Uint32Array(1); const lim = Math.floor(0xFFFFFFFF / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return (a[0] % n) + 1;
}
const DICE = { batch: null, cur: null, quiet: 0, depth: 0 };
const MAX_DICE = 200; // limite de dados por termo de fórmula (evita travar com "999999d6")
function diceCap(n, v) {
  if (DICE.quiet || !DICE.batch) return;
  let g = DICE.cur; if (!g) { g = { label: '', dice: [] }; DICE.batch.push(g); DICE.cur = g; }
  g.dice.push({ s: n, v });
}
// abre um grupo com rótulo; os próximos dados entram nele. Retorna o grupo para marcar total/destaques.
function diceGroup(label, extra = {}) {
  if (!DICE.batch || DICE.quiet) return {};
  const g = Object.assign({ label, dice: [] }, extra); DICE.batch.push(g); DICE.cur = g; return g;
}
function diceQuiet(fn) { DICE.quiet++; try { return fn(); } finally { DICE.quiet--; } }
function die(n) { const v = rnd(n); diceCap(n, v); return v; }
function rollDice(count, sides) { const r = []; for (let i = 0; i < count; i++) r.push(die(sides)); return r; }
const d50 = () => die(50);
// "Rolagem Extra": joga todas as tentativas e fica com a maior
// rolagem extra (vantagem): até 2 extras, fica o maior; −1 = desvantagem: role 2, fica o menor (rules/combat.js)
function rollBest(sides, extra = 0) {
  const e = extraClamp(extra); const r = rollDice(1 + Math.abs(e), sides);
  return { best: e < 0 ? Math.min(...r) : Math.max(...r), all: r };
}

// ── banco de dados do jogo (o mestre pode editar; o padrão vem do livro e do documento do compêndio) ──
function dbSkills() { return S.db.skills || MT_BOOK.skills; }
function dbItems() { return S.db.items || ITEMS; }
function dbSkillsEditable() { if (!S.db.skills) S.db.skills = deep(MT_BOOK.skills); return S.db.skills; }
function dbItemsEditable() { if (!S.db.items) S.db.items = deep(ITEMS); return S.db.items; }
function findSkill(name) { const f = fold(name); return dbSkills().find(s => fold(s.name) === f) || dbSkills().find(s => fold(s.alias) === f) || null; }
function raceInfo(sub) { return (S.db.races && S.db.races[sub]) || (typeof MT_SEED !== 'undefined' && MT_SEED?.races?.[sub]) || null; }
function raceGroupOf(sub) { return DEMON_RACES.find(r => r.subs.includes(sub))?.g || 'Outros'; }
function iconSrc(a) { return S.db.icons?.[a] || (typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.icons?.[a]) || ''; }
function demonImg(d) {
  if (!d?.img) return '';
  if (d.img.startsWith('seed:')) return (typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.portraits?.[d.img.slice(5)]) || '';
  return d.img;
}

// ── fórmulas do livro: "5d6 + 1.5*MAG + Fogo", "2d8 + 2*FOR + Perfurante", "Cura + Cura (Perícia)" ──
function canonAff(w) {
  if (AFFS.includes(w)) return w;
  if (AFF_ALIAS[w]) return AFF_ALIAS[w];
  const f = AFFS.find(a => a.toLowerCase() === String(w).toLowerCase());
  return f || null;
}
function parseFormula(expr) {
  // "--3" = +3, "+-2" = −2: junta sinais seguidos antes de separar os termos
  const src = String(expr || '').replace(/\[|\]/g, '').replace(/−/g, '-').replace(/[+-](?:\s*[+-])+/g, m => ((m.match(/-/g) || []).length % 2 ? '-' : '+')).trim();
  const terms = []; const re = /([+-])?\s*([^+-]+)/g; let m;
  while ((m = re.exec(src))) {
    const sg = m[1] === '-' ? -1 : 1; let t = m[2].trim();
    if (!t) continue;
    let mult = 1; const mm = t.match(/^(\d+(?:[.,]\d+)?)\s*[*×x]\s*(.+)$/);
    if (mm) { mult = num(mm[1]); t = mm[2].trim(); }
    const dm = t.match(/^(\d*)d(\d+)$/i);
    if (dm) { terms.push({ type: 'dice', n: Math.min(MAX_DICE, dm[1] === '' ? 1 : +dm[1]), s: +dm[2], sg, mult, capped: (dm[1] === '' ? 1 : +dm[1]) > MAX_DICE }); continue; }
    if (/^\d+(?:[.,]\d+)?$/.test(t)) { terms.push({ type: 'n', v: num(t) * mult, sg }); continue; }
    const per = t.match(/^(.+?)\s*\(Perícia\)$/i);
    if (per) { terms.push({ type: 'per', k: per[1].trim(), sg, mult }); continue; }
    const at = t.toUpperCase();
    if (ATTR_KEYS.includes(at)) { terms.push({ type: 'attr', k: at, sg, mult }); continue; }
    const af = canonAff(t);
    if (af) { terms.push({ type: 'aff', k: af, sg, mult }); continue; }
    if (/^nv|^nível/i.test(t)) { terms.push({ type: 'lvl', sg, mult }); continue; }
    terms.push({ type: 'unk', k: t, sg });
  }
  return terms;
}
// subject: ficha ou demônio (attrs, aff, pericias, level). Retorna total e explicação.
function evalFormula(expr, subject, opts = {}) {
  const terms = parseFormula(expr); let total = 0; const parts = []; const dice = []; const rolls = [];
  for (const t of terms) {
    let v = 0, label = '';
    if (t.type === 'dice') {
      const r = t.s >= 1 ? rollDice(t.n, Math.min(t.s, 1e6)) : [];
      r.forEach(x => { dice.push(x); rolls.push({ s: t.s, v: x, m: t.mult * t.sg * (opts.mult || 1) }); });
      v = r.reduce((a, b) => a + b, 0) * t.mult; label = `${t.n}d${t.s}[${r.length > 20 ? r.slice(0, 20).join(',') + ',…' : r.join(',')}]${t.mult !== 1 ? '×' + fmt(t.mult) : ''}${t.capped ? ' (máx. ' + MAX_DICE + ' dados)' : ''}`;
    } else if (t.type === 'n') { v = t.v; label = fmt(t.v); }
    else if (t.type === 'attr') { v = attrMod(subject?.attrs?.[t.k]) * t.mult; label = `${t.mult !== 1 ? fmt(t.mult) + '×' : ''}${t.k}(${sign(attrMod(subject?.attrs?.[t.k]))})`; }
    else if (t.type === 'aff') { v = num(subject?.aff?.[t.k]?.v) * t.mult; label = `${t.k}(${sign(num(subject?.aff?.[t.k]?.v))})`; }
    else if (t.type === 'per') { v = num(subject?.pericias?.[t.k]) * 2 * t.mult; label = `${t.k} perícia(${sign(v)})`; }
    else if (t.type === 'lvl') { v = num(subject?.level, 1) * t.mult; label = `Nv(${fmt(v)})`; }
    else { label = `${t.k}(?)`; }
    v *= t.sg; total += v; parts.push((t.sg < 0 ? '− ' : parts.length ? '+ ' : '') + label);
  }
  if (opts.mult && opts.mult !== 1) total *= opts.mult;
  total = roundMT(total);
  return { total, text: parts.join(' '), dice, rolls, unknown: terms.filter(t => t.type === 'unk').map(t => t.k) };
}

// ── personagem ──
function blankAff() { const o = {}; AFFS.forEach(a => { o[a] = { v: 0, rel: '' }; }); return o; }
function blankAttrs(v = 0) { const o = {}; ATTR_KEYS.forEach(k => { o[k] = v; }); return o; }
function newChar() {
  return normalizeChar({
    id: uid(), name: 'Novo Personagem', player: '', level: 1, exp: 0, lineage: 'Devil Summoner', archetype: 'Polímata',
    alignLC: 'Neutral', alignLD: 'Neutral', appearance: '', story: '', notes: '', portrait: '', token: '',
    attrs: blankAttrs(10), hp: { cur: 10, max: 10 }, mp: { cur: 10, max: 10 }, magn: { cur: 0, max: 0 }, macca: 0,
    created: Date.now()
  });
}
function normalizeChar(c) {
  c.attrs = Object.assign(blankAttrs(0), c.attrs || {});
  c.aff = Object.assign(blankAff(), c.aff || {});
  AFFS.forEach(a => { if (typeof c.aff[a] !== 'object') c.aff[a] = { v: num(c.aff[a]), rel: '' }; });
  ATTR_KEYS.forEach(k => { c.attrs[k] = num(c.attrs[k]); });
  c.alignLC = alignCanon(c.alignLC); c.alignLD = alignCanon(c.alignLD); // "Neutro" antigo → Neutral
  AFFS.forEach(a => { c.aff[a].v = num(c.aff[a].v); if (!RELATIONS.some(r => r.k === c.aff[a].rel)) c.aff[a].rel = ''; });
  ['hp', 'mp', 'magn'].forEach(k => { const o = c[k] && typeof c[k] === 'object' ? c[k] : {}; c[k] = { ...o, cur: num(o.cur), max: Math.max(0, num(o.max)) }; });
  c.macca = Math.max(0, num(c.macca)); // Macca nunca fica negativa
  c.res = Object.assign({ SP: 0, EL: 0, SAN: 100, AP: 0 }, c.res || {});
  c.pericias = c.pericias || {}; c.proficiencias = c.proficiencias || []; c.profNotes = c.profNotes || '';
  // Pesquisa: cada área é uma perícia própria ("Pesquisa: Biólogo"). Fichas antigas tinham "Pesquisa" + área em texto.
  c.pesquisa = c.pesquisa || [];
  if (num(c.pericias.Pesquisa) > 0) {
    const area = PESQUISA_AREAS.find(a => fold(a.n) === fold(c.pesquisaArea)) ? c.pesquisaArea : 'Outro';
    if (!c.pesquisa.some(p => p.area === area)) c.pesquisa.push({ area, name: area === 'Outro' ? (c.pesquisaArea || '') : '', lv: num(c.pericias.Pesquisa), attr: 'INT' });
    delete c.pericias.Pesquisa;
  }
  c.skills = c.skills || []; c.vantagens = c.vantagens || []; c.vantFx = c.vantFx && typeof c.vantFx === 'object' ? c.vantFx : {}; c.poder = c.poder || { name: '', cat: 'Ultimates', text: '' };
  c.equip = c.equip || []; c.inventory = Array.isArray(c.inventory) ? invMerge(c.inventory) : []; /* repetidos viram um item com quantidade */
  // o COMP é um aparelho: aplicativos, memória, notas e o registro de demônios vão com ele (o personagem pode perder ou trocar).
  // c.comp === null: sem COMP. Fichas antigas tinham os aplicativos na ficha: viram o COMP dela.
  if (c.comp === undefined) c.comp = newCompDev(c.name, c.compApps, c.compMemory, c.compNotes);
  delete c.compApps; delete c.compMemory; delete c.compNotes;
  if (c.comp) normalizeCompDev(c.comp);
  c.mail = c.mail || [];
  c.effects = c.effects || []; c.buffs = Object.assign({ taru: 0, maka: 0, raku: 0, suku: 0 }, c.buffs || {});
  c.death = Object.assign({ down: false, succ: 0, fail: 0, rounds: 0, falls: 0, noSelf: false, stable: false, dead: false }, c.death || {});
  c.demons = c.demons || []; c.keys = c.keys || []; c.traits = c.traits || []; c.mantras = c.mantras || [];
  c.bonus = Object.assign({ def: 0, esq: 0, pp: 0, move: 0, init: 0, crit: 0, rd: 0 }, c.bonus || {});
  // dados de identidade da ficha impressa
  ['sexo', 'peso', 'altura', 'arcana', 'tracos', 'antecedente', 'vinculos', 'ideais'].forEach(k => { if (typeof c[k] !== 'string') c[k] = c[k] == null ? '' : String(c[k]); });
  // "Pilotar" antigo valia para todo veículo: vira Dirigir, Pilotar e Navegar (uma vez só)
  if (!c.profSplit) { if (c.proficiencias.includes('Pilotar')) c.proficiencias = [...new Set([...c.proficiencias, ...PROF_OLD_PILOT])]; c.profSplit = true; }
  // veículos com nome explícito: Dirigir → Automóveis, Pilotar → Aeronaves/Dirigíveis (uma vez só)
  if (!c.profVeh) { c.proficiencias = [...new Set(c.proficiencias.map(n => PROF_VEH_RENAME[n] || n))]; c.profVeh = true; }
  // no máximo 2 armas, 1 armadura e 2 acessórios em efeito; o resto volta para o COMP; itens sem tipo de equipamento também
  { const used = { arma: 0, armadura: 0, acessorio: 0 }; c.equip.forEach(e => { if (!e.equipped) return; const k = equipSlot(e); if (!k || used[k] >= EQUIP_LIMITS[k]) e.equipped = false; else used[k]++; }); }
  c.atmaDelta = Object.assign(blankAttrs(0), c.atmaDelta || {}); c.atmaForm = !!c.atmaForm;
  // estado das ferramentas de linhagem (recargas, contadores, bênçãos); ver lineage.js
  c.lin = Object.assign({ elCd: 0, boltCd: 0, gaze: null, gazeCd: 0, keyOn: '', atmaRounds: 0, atmaImmune: 0, atmaHp: 0, atmaMp: 0, sanDay: 0, apDay: 0, sanClock: 0, mantraOn: '', blessings: [], temp: null, raceTraits: '' }, c.lin || {});
  c.dtraits = Array.isArray(c.dtraits) ? c.dtraits : [];
  if (!Array.isArray(c.keys)) c.keys = []; c.keys = c.keys.filter(k => k && typeof k === 'object');
  c.keys.forEach(k => { k.id = k.id || uid(); k.traits = k.traits || []; k.skills = (k.skills || []).map(s => ({ name: s.name, magn: num(s.magn), learned: !!s.learned })); k.dupes = num(k.dupes); k.lv = num(k.lv, 1); });
  c.mantras = (c.mantras || []).filter(m => m && typeof m === 'object'); c.mantras.forEach(m => { m.id = m.id || uid(); m.skills = (m.skills || []).map(s => ({ name: s.name, ap: num(s.ap), paid: num(s.paid) })); });
  c.history = c.history || []; // registro de subidas de nível
  c.fusionLog = Array.isArray(c.fusionLog) ? c.fusionLog.filter(h => h && Array.isArray(h.from)) : []; // fusões na Catedral
  c.growth = c.growth ?? 0; c.start = c.start ?? 0; c.bonusChoice = c.bonusChoice ?? null;
  c.level = Math.max(1, num(c.level, 1)); c.exp = Math.max(0, num(c.exp));
  return c;
}
function newCompDev(owner, apps, memory, notes) {
  return normalizeCompDev({ id: uid(), name: '', apps: apps || COMP_APPS.filter(a => a.std).map(a => a.n), memory: memory || COMP_MEMORY, notes: notes || '', reg: [] });
}
function normalizeCompDev(p) {
  p.id = p.id || uid(); p.name = typeof p.name === 'string' ? p.name : 'COMP'; p.apps = Array.isArray(p.apps) ? p.apps : [];
  p.memory = Math.max(1, num(p.memory, COMP_MEMORY)); p.notes = p.notes || '';
  // registro do aplicativo Compêndio de Demônios: { id do compêndio, nível em que foi registrado }
  p.reg = (Array.isArray(p.reg) ? p.reg : []).filter(r => r && r.id).map(r => ({ id: r.id, lv: clamp(num(r.lv, 1), 1, 99) }));
  return p;
}
// nome vazio = automático ("COMP de <personagem>"); ao sair da mão do dono o nome fica gravado
const compName = c => c?.comp ? (c.comp.name || `COMP de ${c.name}`) : '';
const compApps = c => c?.comp?.apps || [];
const compMem = c => c?.comp ? num(c.comp.memory, COMP_MEMORY) : 0;
const hasCompendiumApp = c => compApps(c).some(a => /^Compêndio de Demônios/.test(a));
function activeChar() { return S.chars.find(c => c.id === S.activeId) || null; }
function lineageOf(c) { return LINEAGES.find(l => l.n === c.lineage) || LINEAGES[2]; }
function archetypeOf(c) { return MT_BOOK.archetypes.find(a => a.name === c.archetype) || MT_BOOK.archetypes[0]; }
// todas as perícias roláveis da ficha (as fixas + cada área de Pesquisa)
function periciaList(c) {
  const base = PERICIAS.map(p => ({ n: p.n, a: p.a, alt: p.alt, trained: p.trained, lv: perLvl(c, p.n) }));
  (c.pesquisa || []).forEach((p, i) => base.push({ n: pesquisaName(p), a: p.attr || 'INT', alt: p.attr === 'MAG' ? 'INT' : 'MAG', trained: true, lv: num(p.lv), pesq: i }));
  return base;
}
const pesquisaName = p => `Pesquisa: ${p.area === 'Outro' ? (p.name || 'Outro') : p.area}`;

// atributos efetivos (forma Atma soma os deltas)
function effAttrs(c) {
  const a = { ...c.attrs };
  if (c.atmaForm) ATTR_KEYS.forEach(k => { a[k] = num(a[k]) + num(c.atmaDelta[k]); });
  return a;
}
function slotCount(c) {
  const L = lineageOf(c), lv = c.level, s = { ...L.slots };
  (L.grow || []).forEach(([k, every]) => { s[k] += Math.floor(lv / every); });
  if (L.growAt) Object.entries(L.growAt).forEach(([k, lvls]) => { s[k] += lvls.filter(x => lv >= x).length; });
  if (compApps(c).includes('Espaço de Habilidade')) s.A += 1;
  return s;
}
function magnMaxOf(c) { const L = lineageOf(c); return L.magn ? L.magn[0] + L.magn[1] * (c.level - 1) : null; }
function spMaxOf(c) {
  const top = ATTR_KEYS.map(k => num(c.attrs[k])).sort((a, b) => b - a).slice(0, 3);
  return Math.round(top.reduce((a, b) => a + b, 0) / 3) + 2 * (c.level - 1);
}
function elMaxOf(c) { return 6 + (c.level - 1); }
function demonLimits(c) {
  const L = lineageOf(c); if (!L.demons) return null;
  const stock = L.demons.stock + (L.demons.stockAt || []).filter(x => c.level >= x).length;
  return { summoned: L.demons.summoned, stock };
}
function keySlots(c) { const L = lineageOf(c); return L.keys ? L.keys[0] + Math.floor(c.level / L.keys[1]) : 0; }
function equipTotals(c) {
  const t = { def: 0, esq: 0, move: 0, rd: [], armor: null };
  c.equip.filter(e => e.equipped).forEach(e => {
    t.def += num(e.def); t.esq += num(e.esq); t.move += num(e.move); if (/Armadura de Ferro/.test(e.n)) t.move -= 1;
    if (e.armor) t.rd.push(String(e.armor));
    if (equipSlot(e) === 'armadura') t.armor = e;
  });
  return t;
}
function equipCount(c) { const n = { arma: 0, armadura: 0, acessorio: 0 }; c.equip.forEach(e => { const k = equipSlot(e); if (e.equipped && k) n[k]++; }); return n; }
// Redução de Dano: o valor da armadura (ex.: "1d4", "1") + bônus manual
function rdText(c) { const eq = equipTotals(c); const b = num(c.bonus.rd) + vantRd(c); const parts = [...eq.rd, ...(b ? [String(b)] : [])]; return parts.length ? parts.join(' + ') : '0'; }
// foto e token: transformado (Atma) usa os da forma, se houver
const charPic = c => (c.atmaForm && (c.atmaPortrait || c.atmaToken)) || c.portrait || c.token || '';
const charTok = c => (c.atmaForm && (c.atmaToken || c.atmaPortrait)) || c.token || c.portrait || '';
function perLvl(c, n) { return num(c.pericias[n]); }
function derived(c) {
  const a = effAttrs(c), m = {}; ATTR_KEYS.forEach(k => { m[k] = attrMod(a[k]); });
  const ar = archetypeOf(c), L = lineageOf(c), eq = equipTotals(c);
  const sk = buffMods(c);
  return {
    attrs: a, mod: m,
    def: ar.def + m.VIT + eq.def + c.bonus.def + sk.coef,
    esq: ar.esq + m.AGI + eq.esq + c.bonus.esq + sk.coef,
    pp: L.pp + m.MAG + c.bonus.pp,
    move: 4 + Math.floor(a.AGI / 12) + Math.floor(a.FOR / 8) + eq.move + c.bonus.move,
    init: m.AGI + perLvl(c, 'Iniciativa') * 0.5 + c.bonus.init,
    critFrom: 50 - critBonus(c),
    slots: slotCount(c), magnMax: magnMaxOf(c), spMax: spMaxOf(c), elMax: elMaxOf(c),
    memUsed: c.inventory.reduce((s, i) => s + num(i.size, 1) * Math.max(1, num(i.qty, 1)), 0) + c.equip.filter(e => !e.equipped).reduce((s, e) => s + num(e.size, 1), 0),
    hit: sk.hit, rd: rdText(c), armor: eq.armor
  };
}
function buffMods(c) { const s = num(c.buffs?.suku); return { hit: 4 * s, coef: 2 * s }; }
// coeficientes de demônio: base da ficha do compêndio + modificador (como os personagens)
function demonCoef(d) {
  const m = k => attrMod(num(d.attrs?.[k], 10));
  return { def: num(d.defBase, 22) + m('VIT'), esq: num(d.esqBase, 25) + m('AGI'), pp: num(d.ppBase, 24) + m('MAG') };
}

// Marcos: "20 de FOR", "35 de FOR e 35 de TEC", "35 de VIT ou MAG e 30 de AGI"
function marcoMet(req, attrs) {
  return req.split(/\s+e\s+/).every(part => {
    const m = part.match(/(\d+)\s+de\s+(.+)/); if (!m) return false;
    const need = +m[1]; const keys = m[2].split(/\s+ou\s+/).map(s => s.trim().toUpperCase());
    return keys.some(k => num(attrs[k]) >= need);
  });
}
function marcosOf(c) {
  const a = effAttrs(c);
  return archetypeOf(c).marcos.map(x => ({ ...x, met: marcoMet(x.req, a) }));
}
function critBonus(c) {
  let b = num(c.bonus.crit);
  marcosOf(c).forEach(x => { if (x.met && /chance de dano crítico em \+1/.test(x.text)) b += 1; });
  return b;
}

// ── registro do COMP (log) ──
function logLine(html, kind = '') {
  if (UI.batch) return; // gerador: dezenas de subidas de nível sem encher o registro
  S.log.push({ t: Date.now(), h: html, k: kind });
  if (S.log.length > 300) S.log.splice(0, S.log.length - 300);
  saveState(); renderLog();
}
