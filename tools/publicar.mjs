// Publica o site: pega os dados do mestre baixados (site-pacote.json), confere build e testes, faz o commit e envia ao GitHub.
// O GitHub monta e publica o site sozinho em ~1 minuto (.github/workflows/site.yml).
//   node tools/publicar.mjs                 → usa o site-pacote*.json mais novo da pasta Downloads (se houver)
//   node tools/publicar.mjs caminho.json    → usa esse arquivo
//   node tools/publicar.mjs --so-codigo     → publica só as mudanças do programa, sem dados novos
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { readSitePack } from './site.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEST = path.join(ROOT, 'publicar', 'pacote.json');
const GIT_DIRS = ['C:\\Program Files\\Git\\cmd', 'C:\\Program Files (x86)\\Git\\cmd'];
const args = process.argv.slice(2);

const fail = msg => { console.error('✘ ' + msg); process.exit(1); };
const run = (cmd, a, opts = {}) => execFileSync(cmd, a, { cwd: ROOT, stdio: opts.quiet ? 'pipe' : 'inherit', encoding: 'utf8' });
const gitExe = () => {
  const dir = GIT_DIRS.find(d => fs.existsSync(path.join(d, 'git.exe')));
  return dir ? path.join(dir, 'git.exe') : 'git';
};
const git = (a, quiet = true) => run(gitExe(), a, { quiet });

// o arquivo de dados: o indicado, ou o site-pacote*.json mais novo da pasta Downloads
function findPack() {
  const given = args.find(a => !a.startsWith('--'));
  if (given) return path.resolve(given);
  const dl = path.join(os.homedir(), 'Downloads');
  if (!fs.existsSync(dl)) return null;
  const files = fs.readdirSync(dl).filter(f => /^site-pacote.*\.json$/i.test(f)).map(f => path.join(dl, f));
  return files.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] || null;
}

function takePack() {
  if (args.includes('--so-codigo')) { console.log('· Só o programa (sem dados novos do mestre).'); return; }
  const file = findPack();
  if (!file) { console.log('· Nenhum site-pacote.json em Downloads: publico só o programa.'); return; }
  const pack = readSitePack(file);
  fs.mkdirSync(path.dirname(DEST), { recursive: true });
  fs.writeFileSync(DEST, JSON.stringify(pack));
  console.log(`· Dados do mestre: ${file} (${new Date(pack.t).toLocaleString('pt-BR')}, ${(pack.compendium || []).length} no compêndio).`);
}

// https://github.com/USUARIO/REPO(.git) → https://usuario.github.io/REPO/
function siteUrl(remote) {
  const m = String(remote).trim().match(/github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?$/i);
  return m ? `https://${m[1].toLowerCase()}.github.io/${m[2]}/` : null;
}

function main() {
  let remote = '';
  try { remote = git(['remote', 'get-url', 'origin']); } catch { /* sem remoto */ }
  if (!remote) fail('Este projeto ainda não está ligado ao GitHub. Siga os passos de PUBLICAR.md (uma vez só).');
  takePack();
  console.log('· Compilando e conferindo as regras…');
  run(process.execPath, ['build.mjs']);
  run(process.execPath, ['tests/todos.mjs', '--rapido']);
  run(process.execPath, ['tools/site.mjs']);
  git(['add', '-A']);
  const changed = git(['status', '--porcelain']).trim();
  if (changed) git(['commit', '-q', '-m', `Publicar ${new Date().toLocaleString('pt-BR')}`]);
  else console.log('· Nada novo para salvar; envio o que já estava salvo.');
  console.log('· Enviando ao GitHub (na 1ª vez abre o navegador para você entrar na sua conta)…');
  try { git(['push', '-u', 'origin', 'main'], false); } catch {
    fail('O envio não foi. Se pediu login e não abriu nada, rode este comando num terminal seu (PowerShell ou o do VS Code), não pelo Claude: '
      + 'a janela de login do GitHub só abre num terminal em que você pode digitar.');
  }
  const url = siteUrl(remote);
  console.log(`\n✔ Enviado. O GitHub publica em ~1 minuto${url ? `: ${url}` : '.'}`);
  console.log('  Acompanhe na aba "Actions" do repositório; se algo falhar lá, o site continua na versão anterior.');
}
main();
