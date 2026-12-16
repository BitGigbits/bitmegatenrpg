// Carrega os arquivos de src/js/rules/ no Node (sem navegador) e devolve as funções e constantes declaradas neles.
//   const R = loadRules();  R.affCostMult(2)  → 0.85
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { ROOT } from './paths.mjs';

export const RULES_DIR = path.join(ROOT, 'src', 'js', 'rules');
export const RULE_FILES = ['costs.js', 'effects.js', 'fusion.js', 'levelai.js', 'rest.js', 'combat.js', 'progress.js', 'report.js'];

export function loadRules() {
  const code = RULE_FILES.map(f => fs.readFileSync(path.join(RULES_DIR, f), 'utf8')).join('\n');
  // nomes declarados no topo (function / const / let): viram as "exportações"
  const names = [...code.matchAll(/^(?:function\s+([A-Za-z_$][\w$]*)|(?:const|let)\s+([A-Za-z_$][\w$]*))/gm)].map(m => m[1] || m[2]);
  const ctx = vm.createContext({});
  vm.runInContext(`${code}\n;globalThis.__R = { ${names.join(', ')} };`, ctx, { filename: 'rules' });
  return ctx.__R;
}
