// ═══ Inicialização: abertura do COMP e primeira tela ═══

const BOOT_LINES = [
  ['COMP BIOS ' + APP_VERSION, ''], ['Verificando memória .......... OK', 'ok'], ['Identificando usuário ........', ''],
  ['Carregando Demon Summoning Program.', ''], ['Carregando banco de habilidades.', ''], ['Pronto.', 'ok']
];
function boot() {
  const box = document.getElementById('boot'), lines = document.getElementById('boot-lines');
  const fast = sessionStorage.getItem('mt-booted') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finish = () => { box.classList.add('out'); setTimeout(() => box.remove(), 450); sessionStorage.setItem('mt-booted', '1'); };
  if (fast) { finish(); return; }
  let i = 0;
  const step = () => {
    if (i >= BOOT_LINES.length) { setTimeout(finish, 250); return; }
    const [t, k] = BOOT_LINES[i++]; const d = document.createElement('div'); d.textContent = t; if (k === 'ok') d.style.color = '#7dff8a'; else d.style.color = '#cfe0ff';
    lines.appendChild(d); setTimeout(step, 110);
  };
  box.addEventListener('click', finish, { once: true }); step();
}
async function init() {
  PRISTINE_HTML = '<!DOCTYPE html>\n' + document.documentElement.outerHTML; // o arquivo como veio, antes de qualquer tela (para o HTML dos jogadores)
  await Promise.all([imgStoreOpen(), bkOpen()]); // imagens do IndexedDB para a memória; lista dos backups automáticos
  loadState();
  setTimeout(() => { imgGC(); saveState(); }, 3000); // faxina das imagens sem uso e passa as imagens antigas para o IndexedDB
  if (!MT_BOOK || !MT_BOOK.archetypes) { document.getElementById('screen').innerHTML = '<div class="win"><h2 class="rd">LIVRO NÃO CARREGADO</h2><p>Recompile com node build.mjs.</p></div>'; return; }
  if (!S.activeId && S.chars.length) S.activeId = S.chars[0].id;
  wireEvents();
  UI.screen = activeChar() ? 'status' : 'home';
  if (!S.log.length) logLine(`${L_ok('Abrindo')} COMP. Bem-vindo ao Megami Tensei System.`);
  renderAll(); boot();
  if (UI.loadWarn) toast(UI.loadWarn, 'bad');
  else if (UI.loadInfo) toast(UI.loadInfo, 'ok');
}
window.addEventListener('DOMContentLoaded', init);
// erro escondido (no celular não há console): mostra a mensagem na tela para dar para contar ao mestre/autor
window.addEventListener('error', e => { try { toast('Erro do programa: ' + (e.message || 'desconhecido') + (e.lineno ? ` (linha ${e.lineno})` : ''), 'bad'); } catch (x) { /* sem tela ainda */ } });
window.addEventListener('unhandledrejection', e => { try { toast('Erro do programa: ' + (e.reason?.message || e.reason || 'desconhecido'), 'bad'); } catch (x) { /* sem tela ainda */ } });
// teste/depuração: acesso ao estado pelo console
window.MT = { get S() { return S; }, ACT, go, derived, evalFormula, attrMod, useSkill, applyDamage, genDemon, isMaster, masterLogin, passHash, sha256, seedDemon, periciaList, demonCoef, dbSkills, bookChapters, get WIZ() { return WIZ; } };
