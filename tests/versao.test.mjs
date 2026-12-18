// Site sempre na versão nova (src/js/versao.js + tools/site.mjs): página velha no cache recarrega sozinha ao abrir;
// versão nova saindo com o app aberto mostra o aviso ATUALIZAR; cache teimoso não vira laço de recarga.
//   node build.mjs && node tests/versao.test.mjs
import fs from 'fs';
import http from 'http';
import { openApp, HTML, sleep } from './lib/app.mjs';
import { injectVersion } from '../tools/site.mjs';

const base = fs.readFileSync(HTML, 'utf8');
const page = { aaa: injectVersion(base, 'aaa'), bbb: injectVersion(base, 'bbb') };
// o "GitHub Pages" de mentira: versao.json diz a versão publicada; a página entregue é a pedida em ?v= (ou a velha, se stale)
const srv = { live: 'bbb', stale: false, hits: 0 };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/versao.json') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ v: srv.live })); return; }
  if (u.pathname === '/') srv.hits += 1; const want = u.searchParams.get('v');
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(!srv.stale && page[want] ? page[want] : page.aaa);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const app = await openApp('COMP · site sempre atualizado');
const { ev, check, send } = app;
const open = async u => { await send('Page.navigate', { url: u }); await sleep(600);
  for (let i = 0; i < 40; i++) { try { if (await ev(`typeof SITE_VER === 'string' && !document.getElementById('boot') && document.readyState === 'complete'`)) break; } catch { /* trocando de página */ } await sleep(150); }
  await sleep(500); };
try {
  await open(url);
  check('abriu a página velha (cache): recarrega sozinho na versão publicada', await ev(`MT_SITE_VER === 'bbb' && location.search === '?v=bbb' && !document.getElementById('verbar')`),
    await ev(`[MT_SITE_VER, location.search]`));

  srv.live = 'ccc';
  check('versão nova saindo com o app aberto: aviso ATUALIZAR, sem recarregar no meio da sessão', await ev(`(async () => { siteVerLast = 0; await siteVerCheck();
    return !!document.querySelector('#verbar [data-act=ver-up][data-arg=ccc]') && MT_SITE_VER === 'bbb'; })()`));
  await ev(`(() => { ACT['ver-later'](); return true; })()`);
  check('"depois" fecha o aviso', await ev(`!document.getElementById('verbar')`));

  srv.stale = true; srv.live = 'ddd'; await ev(`(() => { sessionStorage.clear(); return true; })()`);
  const before = srv.hits; await open(url);
  check('cache teimoso (continua vindo a velha): tenta uma vez só e mostra o aviso, sem laço', srv.hits - before <= 2
    && await ev(`!!document.getElementById('verbar')`), { hits: srv.hits - before });

  srv.stale = false; srv.live = 'aaa'; await ev(`(() => { sessionStorage.clear(); return true; })()`); await open(url);
  check('página já na versão publicada: nada acontece', await ev(`location.search === '' && !document.getElementById('verbar')`));
  check('arquivo aberto do computador (sem etiqueta de versão): não confere nada', !base.includes('const MT_SITE_VER =') && await ev(`typeof siteVerOn === 'function'`));
} finally {
  server.close();
}
await app.finish();
