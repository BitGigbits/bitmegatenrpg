// Animação da fusão (só visual; a fusão já aconteceu quando ela começa).
// Os ingredientes brilham na câmara, são puxados para o centro, a luz explode (vermelha se foi acidente)
// e o resultado sobe sobre a estrela. Clique, Esc ou CONTINUAR fecham. Sem animação com "movimento reduzido"
// do sistema ou com a opção "Pular animação" marcada (S.settings.fuseAnimOff).
const FANIM_T = { glow: 250, pull: 1000, flash: 1900, born: 2200 };
let FANIM_TIMERS = [];
function fuseAnimOn() {
  return !S.settings?.fuseAnimOff && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function fuseAnimClose() {
  FANIM_TIMERS.forEach(clearTimeout); FANIM_TIMERS = [];
  document.getElementById('fanim')?.remove(); document.removeEventListener('keydown', fuseAnimKey);
}
function fuseAnimKey(e) { if (e.key === 'Escape' || e.key === 'Enter') fuseAnimClose(); }
// list: os ingredientes como fuseIngs devolve (guardados antes da fusão); d: o demônio que nasceu
function fuseAnim(list, d) {
  if (!d || !fuseAnimOn()) return;
  fuseAnimClose();
  const acc = num(d.fusion?.acc); const img = demonImg(d);
  const el = document.createElement('div'); el.id = 'fanim'; el.className = 'fanim' + (acc ? ' acc' : '');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Fusão: ${d.name} nasceu`);
  el.innerHTML = `<div class="fa-box"><div class="fa-stage">${fuseStage(list, null)}
      <div class="fa-res" aria-hidden="true">${img ? `<img src="${img}" alt="">` : '<span>?</span>'}</div></div>
    <div class="fa-cap"><div class="fa-t">${acc ? 'ACIDENTE DE FUSÃO!' : 'FUSÃO COMPLETA'}</div>
      <div class="fa-nm">${esc(d.name)} · ${esc(d.sub)} Nv ${esc(d.level)}</div>
      <div class="row" style="justify-content:center;margin-top:8px"><button class="btn grn" data-act="fanim-close">CONTINUAR</button>
      <label class="tiny dim"><input type="checkbox" data-act-change="fanim-off"> pular animação nas próximas</label></div></div></div>`;
  document.body.appendChild(el); document.addEventListener('keydown', fuseAnimKey);
  el.addEventListener('click', e => { if (e.target === el) fuseAnimClose(); });
  fuseAnimAim(el);
  const at = (ms, fn) => FANIM_TIMERS.push(setTimeout(fn, ms));
  at(FANIM_T.glow, () => el.classList.add('glow'));
  at(FANIM_T.pull, () => el.classList.add('pull'));
  at(FANIM_T.flash, () => el.classList.add('flash'));
  at(FANIM_T.born, () => el.classList.add('born'));
}
// cada ingrediente ganha a distância até o centro da estrela (--dx/--dy), para ser puxado até lá
function fuseAnimAim(el) {
  const holo = el.querySelector('.cat-holo') || el.querySelector('.fa-res'); if (!holo) return;
  const h = holo.getBoundingClientRect(); const cx = h.left + h.width / 2, cy = h.top + h.height / 2;
  el.querySelectorAll('.cat-tube img, .cat-fig img').forEach(im => {
    const r = im.getBoundingClientRect();
    im.style.setProperty('--dx', `${Math.round(cx - (r.left + r.width / 2))}px`);
    im.style.setProperty('--dy', `${Math.round(cy - (r.top + r.height / 2))}px`);
  });
}
ACT['fanim-close'] = () => fuseAnimClose();
ACT['fanim-off'] = el => { S.settings.fuseAnimOff = el.checked; saveState(); };
