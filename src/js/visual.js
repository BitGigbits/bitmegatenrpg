// ═══ Leitura rápida e resposta visual ═══
// F · linha de afinidades no estilo SMT: os elementos resistíveis sempre na mesma ordem, com a relação curta embaixo.
// H · quando HP ou MP mudam, o número salta sobre a barra (vermelho = perdeu, verde = ganhou) e a barra desce animada;
//     HP chegando a 0 pisca a caixa; crítico nos dados e morte fora da luta mostram os letreiros da luta (MT_ASSETS.battle).

// ── F ──
const REL_CODE = { Fraq: 'Fr', Res: 'Rs', Nul: 'Nu', Ref: 'Rf', Abs: 'Ab' };
function affRowHTML(o, link = false) {
  const cells = AFF_RESISTIBLE.map(a => {
    const x = o.aff?.[a] || {}; const v = num(x.v); const r = x.rel || ''; const rn = r ? RELATIONS.find(z => z.k === r)?.n || r : 'neutro';
    return `<div class="smt-c ${r ? 'r-' + r : ''}" title="${esc(affName(a))}: ${esc(rn)} · afinidade ${sign(v)}">${affIcon(a, 'sm')}
      <b>${r ? REL_CODE[r] || r : '—'}</b><i class="${sgnCls(v)}">${v ? sign(v) : '·'}</i></div>`;
  }).join('');
  const act = link ? ' data-act="sheet-tab" data-arg="aff" role="button" tabindex="0" title="Abrir a aba Afinidades"' : '';
  return `<div class="smt-aff"${act}>${cells}</div>
    <p class="tiny mut smt-leg">Fr fraqueza · Rs resiste · Nu anula · Rf reflete · Ab absorve · número = afinidade</p>`;
}

// ── H: números que saltam e barras animadas ──
// cada barra marcada com data-fx="id|hp" e data-v guarda o último valor visto; a 1ª vez só anota
function vitFx() {
  const prev = UI.fxPrev || (UI.fxPrev = {}); const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-fx][data-v]').forEach(el => {
    const where = el.closest('#party') ? 'p' : el.closest('#mfoot') ? 'f' : 's';
    const key = `${where}|${el.dataset.fx}`, v = num(el.dataset.v), max = num(el.dataset.max), old = prev[key];
    prev[key] = v;
    if (old === undefined || old === v || reduce) return;
    const diff = v - old; const bar = el.matches('.gb') ? el.querySelector(':scope > b') : el.querySelector('.bar > b');
    if (bar && max > 0) {
      const to = bar.style.width; bar.style.transition = 'none'; bar.style.width = barPct(Math.abs(old), max) + '%';
      void bar.offsetWidth; bar.style.transition = 'width .7s cubic-bezier(.2,.7,.2,1)'; bar.style.width = to;
    }
    const pop = document.createElement('span'); pop.className = `dmgpop ${diff < 0 ? 'dn' : 'up'}`; pop.setAttribute('aria-hidden', 'true');
    pop.textContent = (diff < 0 ? '−' : '+') + fmt(Math.abs(diff));
    (el.matches('.gb') ? el.parentElement : el).appendChild(pop); setTimeout(() => pop.remove(), 1300);
    if (el.dataset.fx.endsWith('|hp') && old > 0 && v <= 0) { el.classList.add('ko'); fxDeath(el.dataset.fx.split('|')[0], where); }
  });
}
// caiu a 0: o demônio morre; o personagem só "morre" de verdade quando a ficha diz (death.dead)
function fxDeath(id, where) {
  if (where === 'f' || Date.now() - (UI.fxDeathAt || 0) < 1500) return;   // a ficha e a barra do grupo veem a mesma queda: um letreiro só
  const c = S.chars.find(x => x.id === id); const d = c ? null : findDemon(id);
  if ((c && c.death?.dead) || (d && num(d.hp.cur) <= 0)) { UI.fxDeathAt = Date.now(); showLetreiro('death', fxAnchor(id)); }
}
// onde a criatura aparece na tela: o cartão dela na página (ficha do demônio, aba Demônios), senão o espaço dela no grupo
function fxAnchor(id) {
  const q = s => [...document.querySelectorAll(s)].find(e => e.getClientRects().length);
  const hit = q(`#screen [data-scope="demon:${CSS.escape(id)}"]`) || q(`#screen [data-fx^="${CSS.escape(id)}|"]`)
    || q(`#party [data-fx^="${CSS.escape(id)}|"]`) || q(`#mfoot [data-fx^="${CSS.escape(id)}|"]`);
  return hit ? hit.closest('.dmcard, .vt, .slot, .win') || hit : null;
}

// ── H: letreiros da luta fora do Simulador (a cena da luta já mostra os dela) ──
function inBattleScene() { return UI.screen === 'sim' && (UI.sub.sim || 'lutar') === 'lutar' && !!S.combat?.list?.length; }
// anchor: elemento da criatura; o letreiro fica em cima dela (sem anchor, no meio da tela, como o crítico dos dados)
function showLetreiro(k, anchor = null) {
  const src = typeof btTagImg === 'function' ? btTagImg(k) : ''; if (!src || inBattleScene()) return;
  document.getElementById('letreiro')?.remove();
  const burst = k === 'crit' && btTagImg('critflash') ? `<img class="lt-burst" src="${btTagImg('critflash')}" alt="">` : '';
  const box = document.createElement('div'); box.id = 'letreiro'; box.className = `letreiro lt-${k}`; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `${burst}<img class="lt-img" src="${src}" alt="">`;
  const r = anchor?.getBoundingClientRect();
  if (r && r.bottom > 0 && r.top < innerHeight && r.width) {
    box.classList.add('on-el'); Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1500);
}
