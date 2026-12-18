// ═══ Site sempre na versão nova ═══
// O GitHub Pages deixa o navegador guardar a página por até 10 minutos, e quem abria logo depois de uma publicação via a versão
// velha (só Ctrl+F5 resolvia). A montagem do site (tools/site.mjs) grava a etiqueta da versão na página (MT_SITE_VER) e num
// arquivinho ao lado (versao.json). Ao abrir, o app lê o arquivinho sem cache:
// · versão diferente logo ao abrir → recarrega sozinho num endereço novo (?v=…), que o cache não tem;
// · versão nova saindo com o app já em uso → aviso com ATUALIZAR (não recarrega de surpresa no meio da sessão).
// No arquivo baixado (HTML dos jogadores, file://) não existe MT_SITE_VER: nada acontece.
const SITE_VER = typeof MT_SITE_VER === 'string' ? MT_SITE_VER : '';
const siteVerOn = () => !!SITE_VER && /^https?:$/.test(location.protocol);
const siteVerUrl = v => `${location.pathname}?v=${encodeURIComponent(v)}${location.hash}`;
let siteVerLast = 0, siteVerTold = '';

async function siteVerFetch() {
  const r = await fetch(`versao.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) return ''; const j = await r.json(); return typeof j?.v === 'string' ? j.v : '';
}
// first: a checagem da abertura (pode recarregar); depois, só avisa
async function siteVerCheck(first = false) {
  if (!siteVerOn() || Date.now() - siteVerLast < (first ? 0 : 5 * 60e3)) return;
  siteVerLast = Date.now(); let v = '';
  try { v = await siteVerFetch(); } catch { return; }     // sem internet: segue com o que tem
  if (!v || v === SITE_VER) return;
  const tried = `mt-upd-${v}`;                            // uma tentativa por versão: se o cache insistir, não entra em laço
  if (first && !sessionStorage.getItem(tried)) { sessionStorage.setItem(tried, '1'); saveState?.(true); location.replace(siteVerUrl(v)); return; }
  siteVerBar(v);
}
function siteVerBar(v) {
  if (siteVerTold === v || document.getElementById('verbar')) return; siteVerTold = v;
  const bar = document.createElement('div'); bar.id = 'verbar'; bar.setAttribute('role', 'status');
  bar.innerHTML = `<span>Saiu uma versão nova do COMP.</span><button class="btn grn" data-act="ver-up" data-arg="${esc(v)}">ATUALIZAR</button>
    <button class="btn ghost" data-act="ver-later" aria-label="Depois">depois</button>`;
  document.body.appendChild(bar);
}
ACT['ver-up'] = el => { saveState?.(true); location.replace(siteVerUrl(el.dataset.arg)); };
ACT['ver-later'] = () => document.getElementById('verbar')?.remove();

addEventListener('load', () => siteVerCheck(true));
// voltou para a aba (celular desbloqueado, outra janela): confere de novo, no máximo a cada 5 minutos
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') siteVerCheck(); });
