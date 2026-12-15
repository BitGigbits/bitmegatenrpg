// Fundos de luta do mestre: imagens próprias para o cenário do LUTAR, além dos 8 ambientes desenhados.
// Ficam em S.db.battleBg = [{ id, name, img }] e por isso vão no pacote do site para os jogadores.
// img: arquivo (reduzido para no máximo 1280×720 em WebP) ou link http(s). No combate o ambiente vira "bg:<id>".
const BG_MAX = [1280, 720];
const bgList = () => (Array.isArray(S.db?.battleBg) ? S.db.battleBg : []);
const bgEditable = () => (Array.isArray(S.db.battleBg) ? S.db.battleBg : (S.db.battleBg = []));
const bgFind = id => bgList().find(b => b.id === id);
// só data:image/... ou http(s), e sem aspas, parênteses ou barra invertida (vai dentro de url() no CSS)
const bgSafe = u => (/^(data:image\/[a-z+]+;base64,|https?:\/\/)/i.test(u || '') && !/["'()\\\s]/.test(u) ? u : '');
// o cenário de um fundo do mestre, ou '' se o ambiente for um dos desenhados
function bgSceneStyle(env) {
  const b = String(env).startsWith('bg:') && bgFind(env.slice(3)); const u = b && bgSafe(b.img);
  return u ? `--sky: url(${u}) center / cover no-repeat` : '';
}
const bgOptions = env => (bgList().length ? `<optgroup label="Do mestre">${bgList().map(b => opt('bg:' + b.id, env, b.name)).join('')}</optgroup>` : '');

function gmBattleBg() {
  const L = bgList();
  const rows = L.map((b, i) => `<div class="bgm-it"><div class="bgm-pv" style="${esc(bgSceneStyle('bg:' + b.id))}"></div>
    <input value="${esc(b.name)}" data-act-change="gb-name" data-arg="${i}" aria-label="Nome do fundo">
    <button class="btn ghost" data-act="gb-del" data-arg="${i}" title="Apagar">×</button></div>`).join('');
  return `<div class="win"><h2>FUNDOS DE LUTA</h2>
    <p class="small dim">Imagens suas para o cenário da tela LUTAR. Elas aparecem na lista de ambientes, em "Do mestre", e vão no pacote do site.
      Arquivos são reduzidos para até ${BG_MAX[0]}×${BG_MAX[1]}; imagens largas (16:9) ficam melhores.</p>
    ${L.length ? `<div class="bgm">${rows}</div>` : '<p class="small dim">Nenhum fundo ainda.</p>'}
    <hr class="sep"><div class="row">
      <input id="gb-name" placeholder="Nome (ex.: Shinjuku em ruínas)" aria-label="Nome do novo fundo">
      <label class="btn">ARQUIVO<input type="file" accept="image/*" data-act-change="gb-file" hidden></label>
      <input id="gb-url" placeholder="ou link https://..." aria-label="Link da imagem">
      <button class="btn grn" data-act="gb-url">ADICIONAR LINK</button></div></div>`;
}
const gbGuard = () => { if (!isMaster()) { toast('Só o mestre edita os fundos de luta.', 'bad'); return false; } return true; };
function bgAdd(img) {
  const el = document.getElementById('gb-name'); const name = el?.value.trim() || `Fundo ${bgList().length + 1}`;
  bgEditable().push({ id: uid(), name, img }); saveState(); refresh(); toast(`Fundo "${name}" adicionado.`, 'ok');
}
// reduz para caber em 1280×720 mantendo a proporção
function bgShrink(file, cb) {
  const rd = new FileReader();
  rd.onload = () => { const im = new Image();
    im.onload = () => { const s = Math.min(1, BG_MAX[0] / im.width, BG_MAX[1] / im.height); const cv = document.createElement('canvas');
      cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      let u = cv.toDataURL('image/webp', 0.8); if (!u.startsWith('data:image/webp')) u = cv.toDataURL('image/jpeg', 0.82); cb(u); };
    im.onerror = () => toast('Não consegui ler a imagem.', 'bad'); im.src = rd.result; };
  rd.readAsDataURL(file);
}
ACT['gb-file'] = el => { if (!gbGuard()) return; const f = el.files?.[0]; if (f) bgShrink(f, bgAdd); el.value = ''; };
ACT['gb-url'] = () => {
  if (!gbGuard()) return; const u = document.getElementById('gb-url')?.value.trim();
  if (!bgSafe(u)) { toast('Cole um link de imagem que comece com https:// (sem espaços nem aspas).', 'info'); return; } bgAdd(u);
};
ACT['gb-name'] = el => { if (!gbGuard()) return; const b = bgEditable()[+el.dataset.arg]; if (b) { b.name = el.value.trim() || b.name; saveState(); } };
ACT['gb-del'] = el => {
  if (!gbGuard()) return; const L = bgEditable(); const b = L[+el.dataset.arg]; if (!b) return;
  askConfirm(`Apagar o fundo "${b.name}"? Lutas que o usam voltam para a Cidade.`, 'APAGAR', () => { L.splice(L.indexOf(b), 1); saveState(); refresh(); });
};
