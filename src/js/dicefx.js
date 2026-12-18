// ═══ Bandeja de dados: cada rolagem aparece na tela com o formato do dado e uma pequena animação ═══
// Os dados vêm de die()/rollDice()/d50() (core.js), agrupados por diceGroup(). runAct() (ui.js) chama showDice no fim.

// formas em viewBox 0 0 100 100: contorno, facetas internas e onde fica o número
const DIE_SHAPES = {
  2: { o: '<circle cx="50" cy="50" r="44"/>', f: '<circle cx="50" cy="50" r="34"/>', y: 50 },
  4: { o: '<polygon points="50,6 95,88 5,88"/>', f: '<line x1="50" y1="6" x2="50" y2="62"/><line x1="50" y1="62" x2="5" y2="88"/><line x1="50" y1="62" x2="95" y2="88"/>', y: 66 },
  6: { o: '<rect x="8" y="8" width="84" height="84" rx="14"/>', f: '<rect x="20" y="20" width="60" height="60" rx="8"/>', y: 50 },
  8: { o: '<polygon points="50,4 94,50 50,96 6,50"/>', f: '<polyline points="6,50 50,64 94,50"/><line x1="50" y1="4" x2="50" y2="64"/>', y: 46 },
  10: { o: '<polygon points="50,4 94,42 50,96 6,42"/>', f: '<polyline points="6,42 30,56 50,48 70,56 94,42"/><polyline points="30,56 50,96 70,56"/><line x1="50" y1="4" x2="50" y2="48"/>', y: 36 },
  12: { o: '<polygon points="50,4 95,37 78,92 22,92 5,37"/>', f: '<polygon points="50,24 74,42 65,72 35,72 26,42"/>', y: 52 },
  20: { o: '<polygon points="50,3 93,27 93,73 50,97 7,73 7,27"/>', f: '<polygon points="50,22 80,70 20,70"/><line x1="20" y1="70" x2="7" y2="73"/><line x1="80" y1="70" x2="93" y2="73"/><line x1="50" y1="3" x2="50" y2="22"/><line x1="7" y1="27" x2="50" y2="22"/><line x1="93" y1="27" x2="50" y2="22"/><line x1="20" y1="70" x2="50" y2="97"/><line x1="80" y1="70" x2="50" y2="97"/>', y: 54 },
  50: { o: '<polygon points="50,3 77,12 94,36 94,64 77,88 50,97 23,88 6,64 6,36 23,12"/>', f: '<circle cx="50" cy="50" r="30"/>', y: 50 },
  100: { o: '<circle cx="50" cy="50" r="46"/>', f: '<polygon points="50,14 82,32 82,68 50,86 18,68 18,32"/>', y: 50 }
};
function dieShape(s) {
  if (DIE_SHAPES[s]) return DIE_SHAPES[s];
  return { o: '<polygon points="30,5 70,5 95,30 95,70 70,95 30,95 5,70 5,30"/>', f: '<polygon points="36,20 64,20 80,36 80,64 64,80 36,80 20,64 20,36"/>', y: 50 };
}
function dieSVG(s, v, cls = '') {
  const sh = dieShape(s); const txt = String(v); const fs = txt.length >= 3 ? 26 : txt.length === 2 ? 32 : 38;
  return `<span class="die3 d${s} ${cls}"><svg viewBox="0 0 100 100" aria-hidden="true"><g class="o">${sh.o}</g><g class="f">${sh.f}</g>
    <text x="50" y="${sh.y}" font-size="${fs}" dominant-baseline="central" text-anchor="middle" class="v">${esc(txt)}</text></svg><i>d${s}</i></span>`;
}

let _diceSpin = null, _diceEl = null;
// a bandeja é sempre o mesmo elemento (guardado aqui): na luta ela mora numa faixa da própria tela e sai do documento a cada redesenho
const diceTray = () => (_diceEl ||= document.getElementById('dicetray'));
// na luta (sem janela aberta por cima) a bandeja vai para a faixa entre o cenário e os painéis: não cobre nomes, barras nem animações;
// fora da luta, ou com uma janela aberta, volta a flutuar no rodapé da tela
function diceDock() {
  const t = diceTray(); if (!t) return;
  const dock = !document.querySelector('.modal-back') && document.getElementById('bt-dicedock');
  const home = dock || document.body; if (t.parentNode !== home) home.appendChild(t);
  t.classList.toggle('docked', !!dock);
}
function hideDice() {
  const t = diceTray(); if (!t) return;
  clearInterval(_diceSpin); t.classList.remove('show'); t.innerHTML = '';
}
// groups: [{ label, dice: [{s, v}], keep: [índices], total, note, crit, fail }]
function showDice(groups, opts = {}) {
  const mode = S.settings.dice || 'normal'; if (mode === 'off') return;
  const slow = opts.slow ?? (UI.screen === 'create' || mode === 'slow');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = diceTray(); if (!t) return;
  clearInterval(_diceSpin);
  const list = groups.filter(g => g.dice.length);
  if (list.some(g => g.crit)) showLetreiro('crit');   // crítico fora da luta ganha o letreiro da luta (visual.js)
  const total = list.reduce((s, g) => s + g.dice.length, 0);
  const many = total > 30 && !slow;
  const stagger = slow ? 110 : many ? 0 : 50, spin = reduce ? 0 : slow ? 1000 : 520;
  let k = 0;
  const rows = list.map(g => {
    const dice = g.dice.map((d, i) => {
      const kept = !g.keep || g.keep.includes(i);
      const crit = d.s === 50 && d.v === 50, fail = d.s === 50 && d.v === 1;
      return `<span class="dslot" style="--dl:${(k++) * stagger}ms" data-s="${d.s}" data-v="${d.v}">${dieSVG(d.s, d.v, `${kept ? '' : 'drop'} ${crit ? 'crit' : ''} ${fail ? 'fail' : ''}`)}</span>`;
    }).join('');
    const tot = g.total !== undefined && g.total !== null ? `<span class="dtot" style="--dl:${Math.max(0, k - 1) * stagger + spin}ms">= <b>${esc(fmt(g.total))}</b></span>` : '';
    return `<div class="drow">${g.label ? `<div class="dlab">${esc(g.label)}</div>` : ''}<div class="dset">${dice}${tot}</div>${g.note ? `<div class="dnote" style="--dl:${Math.max(0, k - 1) * stagger + spin}ms">${esc(g.note)}</div>` : ''}</div>`;
  }).join('');
  t.className = `dicetray show ${slow ? 'slow' : ''} ${many ? 'many' : ''} ${reduce ? 'still' : ''}`; diceDock();
  // na faixa da luta: se ela estiver fora da tela, rola só o necessário para aparecer
  if (t.classList.contains('docked')) { const r = t.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) t.scrollIntoView({ block: 'nearest' }); }
  t.innerHTML = `<div class="dhead"><span>ROLAGEM</span><button class="btn ghost" data-act="dice-hide" aria-label="Fechar">${slow ? 'OK ▶' : '×'}</button></div><div class="dbody">${rows}</div>`;
  // números trocando enquanto os dados "rolam"
  const slots = [...t.querySelectorAll('.dslot')]; const t0 = performance.now();
  if (spin) {
    slots.forEach(sl => sl.classList.add('rolling'));
    _diceSpin = setInterval(() => {
      const now = performance.now(); let busy = false;
      slots.forEach(sl => {
        const dl = parseFloat(sl.style.getPropertyValue('--dl')) || 0; const txt = sl.querySelector('text');
        if (now - t0 < dl + spin) { busy = true; if (now - t0 >= dl) txt.textContent = rnd(+sl.dataset.s); }
        else if (sl.classList.contains('rolling')) { sl.classList.remove('rolling'); sl.classList.add('landed'); txt.textContent = sl.dataset.v; }
      });
      if (!busy) clearInterval(_diceSpin);
    }, 60);
  } else slots.forEach(sl => sl.classList.add('landed'));
  // fica na tela até tocar fora, no × ou Esc (sem sumir sozinho: dá tempo de ler)
}
ACT['dice-hide'] = () => hideDice();
