// ═══ rodapé do celular: HP/MP do personagem ativo e atalhos; um toque esconde, outro mostra (S.settings.footHide) ═══
// só aparece em telas estreitas (CSS); fica atualizado porque renderParty() chama renderFoot()

const FOOT_GO = [['status', 'FICHA'], ['sim|dados', '🎲 DADOS'], ['sim|lutar', '⚔ LUTAR'], ['demons', 'GRIMÓRIO']];
function footEl() {
  let el = document.getElementById('mfoot');
  if (!el) { el = document.createElement('nav'); el.id = 'mfoot'; el.className = 'mfoot'; el.setAttribute('aria-label', 'Atalhos');
    document.body.appendChild(el); }
  return el;
}
function renderFoot() {
  const el = footEl(); const c = activeChar(); const hide = !!S.settings.footHide;
  document.body.classList.toggle('mfoot-on', !hide);
  if (hide) { el.innerHTML = `<button class="mfoot-show" data-act="foot-toggle" aria-label="Mostrar atalhos">▲${c ? ` ${fmt(num(c.hp.cur))} HP` : ''}
    </button>`; return; }
  const bars = c ? `<div class="mfoot-c"><span class="px nm">${esc(c.name)}
    </span>${gaugeBar('hp', num(c.hp.cur), num(c.hp.max), c.id)}${gaugeBar('mp', num(c.mp.cur), num(c.mp.max), c.id)}</div>`
    : '<div class="mfoot-c mut small">Nenhum personagem</div>';
  const btns = FOOT_GO.map(([k, n]) => `<button class="btn ${UI.screen === k.split('|')[0] ? 'on' : 'ghost'}" data-act="foot-go" data-arg="${k}">${n}
    </button>`).join('');
  el.innerHTML = `${bars}<div class="mfoot-b">${btns}<button class="btn ghost ico" data-act="foot-toggle" aria-label="Esconder atalhos">▼</button></div>`;
}
ACT['foot-go'] = el => { const [s, sub] = el.dataset.arg.split('|'); go(s, sub); };
ACT['foot-toggle'] = () => { S.settings.footHide = !S.settings.footHide; saveState(); renderFoot(); };
