// Base dos testes: abre o HTML compilado num Edge/Chrome sem janela e conversa com a página.
//   const app = await openApp();          // espera o app carregar
//   await app.ev('1 + 1')                 // roda JS na página (aceita async)
//   app.check('nome', condição, detalhe)  // registra um resultado
//   await app.finish()                    // fecha e sai com código 1 se algo falhou
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const HTML = path.join(ROOT, 'MegaTen_System.html');
const BROWSERS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
];
export const sleep = ms => new Promise(r => setTimeout(r, ms));

// Resultados (também usados por testes que não abrem o navegador)
export function makeChecker(title) {
  const results = [];
  const check = (name, ok, detail) => {
    results.push({ name, ok: !!ok });
    console.log(`${ok ? '  ✔' : '  ✘'} ${name}${!ok && detail !== undefined ? `\n      → ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
  };
  const done = () => {
    const bad = results.filter(r => !r.ok).length;
    console.log(`${title}: ${results.length - bad} ok, ${bad} falha(s)`);
    return bad;
  };
  console.log(`— ${title}`);
  return { check, done };
}

// apaga o perfil; o Edge leva um instante para soltar os arquivos
async function rmProfile(p) {
  for (let i = 0; i < 20; i++) { try { fs.rmSync(p, { recursive: true, force: true, maxRetries: 3 }); return; } catch { await sleep(250); } }
}
// tamanho de uma pasta (bytes)
export function dirSize(p) {
  let t = 0; try { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); t += e.isDirectory() ? dirSize(q) : fs.statSync(q).size; } } catch { /* sumiu */ }
  return t;
}
// teto de segurança: se as sobras passarem de 2 GB algo saiu errado, e os testes param antes de encher o disco
function guardSize(root) {
  const gb = dirSize(root) / 1024 ** 3;
  if (gb > 2) throw new Error(`Perfis de teste ocupando ${gb.toFixed(1)} GB em ${root}: apague a pasta e veja o que deixou de limpar.`);
}
function sweepProfiles(root) {
  const old = Date.now() - 1800e3;
  for (const n of fs.readdirSync(root)) { const p = path.join(root, n); try { if (fs.statSync(p).mtimeMs < old) fs.rmSync(p, { recursive: true, force: true }); } catch { /* em uso */ } }
}
export async function openApp(title, { width = 1300, height = 1000, file = HTML, mobile = false } = {}) {
  if (!fs.existsSync(file)) throw new Error('Rode "node build.mjs" antes: o HTML compilado não existe.');
  const browser = BROWSERS.find(p => fs.existsSync(p));
  if (!browser) throw new Error('Nenhum Edge/Chrome encontrado.');
  const port = 9400 + Math.floor(Math.random() * 400);
  // perfis numa pasta só dos testes; sobras de execuções que caíram (mais de 30 min) são apagadas aqui
  const root = path.join(os.tmpdir(), 'bw-tests'); fs.mkdirSync(root, { recursive: true }); sweepProfiles(root); guardSize(root);
  const prof = fs.mkdtempSync(path.join(root, 'p-'));
  // a pasta de download já vem no perfil (o Edge sem janela às vezes ignora o comando do CDP e cria .tmp em Downloads)
  // o Temp do próprio Edge (pastas scoped_dir de ~400 MB) fica dentro do perfil e some junto com ele
  const edgeTmp = path.join(prof, 'tmp'); fs.mkdirSync(edgeTmp);
  const dlDir = path.join(prof, 'downloads'); fs.mkdirSync(path.join(prof, 'Default'), { recursive: true }); fs.mkdirSync(dlDir, { recursive: true });
  fs.writeFileSync(path.join(prof, 'Default', 'Preferences'), JSON.stringify({ download: { default_directory: dlDir, prompt_for_download: false, directory_upgrade: true },
    savefile: { default_directory: dlDir } }));
  const proc = spawn(browser, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--allow-file-access-from-files',
    // perfil novo do Edge baixa ~900 MB de extensões e componentes: desligado (só a página do app importa)
    '--disable-extensions', '--disable-component-update', '--disable-component-extensions-with-background-pages', '--no-first-run',
    '--no-default-browser-check', '--disable-sync', '--disable-default-apps', '--disable-features=msEdgeSidebarV2,OptimizationGuideModelDownloading,EdgeCollections',
    // sem janela, o Edge às vezes trata a página como "em segundo plano" e quase para os timers: os testes longos pareciam travados
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    // no Linux do GitHub (CI) o sandbox do Chrome não sobe
    ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore', env: { ...process.env, TEMP: edgeTmp, TMP: edgeTmp } });
  let tabs;
  for (let i = 0; i < 80 && !tabs; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); } }
  if (!tabs) { proc.kill(); throw new Error('O navegador não abriu.'); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  let seq = 0;
  const pend = new Map();
  const pageErrors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') pageErrors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400));
  };
  const send = (method, params = {}) => new Promise(r => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails));
    return r.result.result.value;
  };
  await send('Runtime.enable');
  // downloads dos testes nunca saem da página: o clique num link com "download" só anota o nome em window.__downloads
  // (o Edge sem janela ignorava a pasta pedida e largava .tmp na pasta Downloads do usuário)
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { window.__downloads = []; const c = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download')) { window.__downloads.push(this.download); return; } return c.call(this); }; })()` });
  // reserva: se algo baixar mesmo assim, vai para a pasta temporária do perfil
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dlDir });
  try { const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); const bw = new WebSocket(v.webSocketDebuggerUrl);
    await new Promise(r => { bw.onopen = r; }); bw.send(JSON.stringify({ id: 1, method: 'Browser.setDownloadBehavior', params: { behavior: 'allow', downloadPath: dlDir } }));
    await sleep(100); bw.close(); } catch { /* sem o comando do navegador: fica a preferência do perfil */ }
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: pathToFileURL(file).href });
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) { await sleep(250); try { ready = await ev(`typeof MT !== 'undefined' && !!MT.S && document.getElementById('cmdbar').children.length > 0`); } catch { } }
  if (!ready) { ws.close(); proc.kill(); throw new Error('O app não carregou.'); }
  await sleep(400);
  // a abertura (COMP BIOS) cobre a tela até sumir: toques reais antes disso caem nela
  for (let i = 0; i < 40; i++) { if (await ev(`!document.getElementById('boot')`)) break; await sleep(150); }

  const { check, done } = makeChecker(title);
  const mouse = {
    async click(x, y) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await sleep(40);
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    },
    async wheel(x, y, deltaY) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY }); }
  };
  const finish = async () => {
    check('nenhum erro de JavaScript na página', pageErrors.length === 0, pageErrors.slice(0, 3));
    // fecha o navegador pelo CDP: morto à força, o Edge deixa uma pasta scoped_dir (~400 MB) no Temp
    const gone = new Promise(r => { if (proc.exitCode !== null) r(); else proc.once('exit', r); });
    ws.send(JSON.stringify({ id: ++seq, method: 'Browser.close' })); await Promise.race([gone, sleep(5000)]);
    ws.close(); if (proc.exitCode === null) { proc.kill(); await Promise.race([gone, sleep(3000)]); }
    await rmProfile(prof);
    process.exitCode = done() ? 1 : 0;
  };
  return { ev, send, sleep, mouse, check, finish, pageErrors };
}
