// Deixa o HTML mais leve: tira do JS os comentários de linha inteira ("// ...").
// O código-fonte em src/js continua comentado; só o arquivo final sai sem eles.
// Seguro: um leitor simples acompanha strings, template strings (com ${...}), regex e comentários de bloco,
// e só apaga a linha quando ela começa um comentário FORA de qualquer texto. Depois confere:
//   · a sintaxe continua válida (vm.Script) e
//   · todos os textos (strings, templates, regex) continuam iguais e na mesma ordem e
//   · prova de cada linha: trocada por "@" no original, ela TEM que dar erro de sintaxe (dentro de um texto não daria).
// Se algo não bater, devolve o código original (nunca quebra o build por causa disso).
import vm from 'vm';

const REGEX_BEFORE = new Set([...'(,=:[!&|?{};+-*%<>~^']);
const REGEX_WORDS = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'instanceof', 'do', 'else', 'yield', 'await']);

// percorre o código; devolve as linhas de comentário (índices de início/fim) e os textos encontrados
function scan(code) {
  const drop = []; const lits = []; const stack = []; let i = 0; let lastSig = ''; let lastWord = ''; let lineStart = true;
  const n = code.length;
  const readStr = q => { const a = i; i++; while (i < n && code[i] !== q) { if (code[i] === '\\') i++; i++; } i++; lits.push(code.slice(a, i)); };
  const readRegex = () => {
    const a = i; i++; let cls = false;
    while (i < n) { const c = code[i]; if (c === '\\') { i += 2; continue; } if (c === '[') cls = true; else if (c === ']') cls = false; else if (c === '/' && !cls) break; else if (c === '\n') return; i++; }
    i++; while (i < n && /[a-z]/i.test(code[i])) i++; lits.push(code.slice(a, i));
  };
  // template: devolve quando acha a crase do fim ou um ${ (aí o código continua com a pilha marcada)
  const readTpl = () => {
    const a = i;
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { i++; lits.push(code.slice(a, i)); return; }
      if (c === '$' && code[i + 1] === '{') { i += 2; lits.push(code.slice(a, i)); stack.push(0); lastSig = '{'; return; }
      i++;
    }
  };
  while (i < n) {
    const c = code[i];
    if (c === '\n') { lineStart = true; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '/' && code[i + 1] === '/') {
      const e = code.indexOf('\n', i); const end = e < 0 ? n : e;
      if (lineStart) { let s = i; while (s > 0 && code[s - 1] !== '\n') s--; drop.push([s, end + 1]); }
      i = end; continue;
    }
    if (c === '/' && code[i + 1] === '*') { const e = code.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    lineStart = false;
    if (c === '"' || c === "'") { readStr(c); lastSig = 'a'; lastWord = ''; continue; }
    if (c === '`') { i++; readTpl(); if (code[i - 1] === '`' && code[i - 2] !== '{') lastSig = 'a'; continue; }
    if (c === '/') {
      if (!lastSig || REGEX_BEFORE.has(lastSig) || REGEX_WORDS.has(lastWord)) { readRegex(); lastSig = 'a'; lastWord = ''; continue; }
      i++; lastSig = '/'; lastWord = ''; continue;
    }
    if (c === '{' && stack.length) stack[stack.length - 1]++;
    if (c === '}' && stack.length) {
      if (stack[stack.length - 1] === 0) { stack.pop(); i++; readTpl(); lastSig = 'a'; continue; }
      stack[stack.length - 1]--;
    }
    if (/[A-Za-z_$0-9]/.test(c)) { const a = i; while (i < n && /[\w$]/.test(code[i])) i++; lastWord = code.slice(a, i); lastSig = 'a'; continue; }
    lastSig = c; lastWord = ''; i++;
  }
  return { drop, lits };
}

export function stripComments(code, name = '') {
  try {
    const { drop, lits } = scan(code);
    for (const [a, b] of drop) { try { new vm.Script(code.slice(0, a) + '@\n' + code.slice(b)); return { code, ok: false }; } catch { /* erro = estava no código */ } }
    let out = ''; let p = 0;
    for (const [a, b] of drop) { out += code.slice(p, a); p = b; }
    out += code.slice(p);
    new vm.Script(out, { filename: name });
    const again = scan(out).lits;
    if (again.length !== lits.length || again.some((l, k) => l !== lits[k])) return { code, ok: false };
    return { code: out, ok: true };
  } catch { return { code, ok: false }; }
}
