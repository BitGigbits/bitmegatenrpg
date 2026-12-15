// ═══ EXPORTAR / IMPORTAR FICHA: arquivo .json ou um código de texto para colar no Discord ═══
// Código: "MTC1:" + base64 do JSON comprimido (gzip); sem CompressionStream, "MTC0:" + base64 do JSON puro.
const CODE_GZ = 'MTC1:', CODE_RAW = 'MTC0:';
function bytesToB64(u8) { let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function b64ToBytes(b) { const s = atob(b.replace(/\s+/g, ''));
  const u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; }
const pipeBytes = (u8, stream) => new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer().then(b => new Uint8Array(b));
// tira as imagens embutidas (o código fica curto; a foto continua no aparelho de quem exportou)
function stripImgs(o) {
  if (!o || typeof o !== 'object') return o;
  for (const k of Object.keys(o)) { const v = o[k];
    if (typeof v === 'string' && v.startsWith('data:image/')) o[k] = ''; else if (v && typeof v === 'object') stripImgs(v); }
  return o;
}
async function charCode(c, withImg) {
  const o = deep(c); if (!withImg) stripImgs(o);
  const u8 = new TextEncoder().encode(JSON.stringify({ app: 'megaten-comp', v: 2, char: o }));
  if (typeof CompressionStream === 'undefined') return CODE_RAW + bytesToB64(u8);
  return CODE_GZ + bytesToB64(await pipeBytes(u8, new CompressionStream('gzip')));
}
// aceita o código ou o JSON colado
async function codeToData(txt) {
  const t = String(txt || '').trim(); if (!t) throw new Error('vazio');
  if (t.startsWith('{')) return JSON.parse(t);
  if (t.startsWith(CODE_RAW)) return JSON.parse(new TextDecoder().decode(b64ToBytes(t.slice(CODE_RAW.length))));
  if (!t.startsWith(CODE_GZ)) throw new Error('não é um código de ficha');
  if (typeof DecompressionStream === 'undefined') throw new Error('este navegador não abre códigos comprimidos');
  return JSON.parse(new TextDecoder().decode(await pipeBytes(b64ToBytes(t.slice(CODE_GZ.length)), new DecompressionStream('gzip'))));
}
ACT['char-out'] = () => {
  const c = activeChar(); if (!c) return;
  openModal(`<h2>EXPORTAR FICHA · ${esc(c.name)}</h2>
    <p class="small">Arquivo para guardar ou mandar, ou um código de texto para colar no Discord. Quem recebe usa <b>IMPORTAR FICHA</b>.</p>
    <div class="row"><button class="btn grn" data-act="sys-export-char">BAIXAR ARQUIVO (.json)</button>
      <button class="btn" data-act="char-code">GERAR CÓDIGO</button>
      <label class="row tiny"><input type="checkbox" id="cc-img"> com as imagens (código bem maior)</label></div>
    <textarea id="cc-out" rows="5" readonly class="full" placeholder="O código aparece aqui." style="margin-top:6px"></textarea>
    <div class="row"><button class="btn ghost" data-act="char-code-copy">COPIAR</button><span id="cc-len" class="tiny dim"></span>
      <span class="grow"></span><button class="btn ghost" data-act="modal-close">FECHAR</button></div>`);
};
ACT['char-code'] = async () => {
  const c = activeChar(); const out = document.getElementById('cc-out'); if (!c || !out) return;
  out.value = await charCode(c, !!document.getElementById('cc-img')?.checked);
  const n = document.getElementById('cc-len');
    if (n) n.textContent = `${fmt(out.value.length)} caracteres${out.value.length > 1900 ? ' · passa de uma mensagem do Discord: mande como arquivo' : ''}`;
};
ACT['char-code-copy'] = async () => {
  const out = document.getElementById('cc-out'); if (!out?.value) { toast('Gere o código primeiro.', 'info'); return; }
  try { await navigator.clipboard.writeText(out.value); toast('Código copiado.', 'ok'); }
    catch (e) { out.select(); toast('Selecionei o código: use Ctrl+C.', 'info'); }
};
ACT['char-in'] = () => {
  openModal(`<h2>IMPORTAR FICHA</h2><p class="small">Cole o código que recebeu, ou escolha o arquivo .json da ficha.</p>
    <textarea id="ci-in" rows="5" class="full" placeholder="MTC1:…"></textarea>
    <div class="row"><button class="btn grn" data-act="char-in-ok">IMPORTAR CÓDIGO</button>
      <label class="btn" style="display:inline-block">ESCOLHER ARQUIVO
        <input type="file" accept=".json,application/json" data-act-change="sys-import" hidden></label>
      <span class="grow"></span><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>
    <p class="tiny dim">A ficha entra como uma ficha nova (se já existir uma igual aqui, ganha outra identidade).</p>`);
};
ACT['char-in-ok'] = async () => {
  let j; try { j = await codeToData(document.getElementById('ci-in')?.value); } catch (e) { toast(`Código inválido (${e.message}).`, 'bad'); return; }
  if (j?.app !== 'megaten-comp' || !(j.char || Array.isArray(j.chars))) { toast('Isto não é uma ficha do COMP Megami Tensei.', 'bad'); return; }
  closeModal(); importChars(j.char ? [j.char] : j.chars);
};
