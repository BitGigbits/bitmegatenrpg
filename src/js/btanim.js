// ═══ Animações da luta: quem ataca, quem é atacado e o que aconteceu ═══
// Cada acontecimento vira um evento: phys (golpe físico), mag (magia, na cor do elemento), fx (efeito de status), heal (cura),
// buff / debuff, miss (errou) e block (anulou, absorveu ou refletiu). A tela seguinte toca a animação no painel do grupo ou
// no sprite do inimigo; o atacante fica marcado "ATACA" e o alvo "ALVO" até a vez passar, com uma faixa no alto do cenário.
const BTFX = { seq: 0, seen: 0, ev: [], from: null, to: [], key: '', label: '' };
const DMG_PHYS = ['Corte', 'Impacto', 'Perfurante'];
const EL_COLOR = {
  Fogo: '#ff6a2a', Gelo: '#8fe6ff', Trovão: '#ffe14a', Vento: '#7dffb0', Terra: '#d29a5a', Psíquico: '#ff6ad5', Luz: '#fff3a8',
  Escuridão: '#a46bff', Almighty: '#ffffff', Mente: '#ff9ad5', Nervos: '#ffd36b', Maldição: '#b04bff'
};
const btTurnKey = () => { const st = cmbState(); return `${st.round}:${st.turn}`; };
// começo de uma ação: limpa o que sobrou e marca atacante e alvo
function btFxStart(x, t, sk) {
  BTFX.ev = BTFX.ev.filter(e => e.seq > BTFX.seen); BTFX.from = x?.id || null; BTFX.to = t ? [t.id] : []; BTFX.key = btTurnKey();
  BTFX.label = x ? `${cmbName(x)}${t && t !== x ? ' → ' + cmbName(t) : ''}${sk ? ' · ' + sk.name : ''}` : '';
}
function btFxHit(id, kind, el = '') {
  if (!id) return; BTFX.seq += 1; BTFX.ev.push({ id, kind, el, seq: BTFX.seq });
  if (BTFX.key === btTurnKey() && id !== BTFX.from && !BTFX.to.includes(id)) BTFX.to.push(id);
}
// letreiros da luta (imagens em MT_ASSETS.battle): crit, weak, miss, block, absorb, reflect, guard, death; flash e critflash são explosões
const btTagImg = k => (typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.battle?.[k]) || '';
function btFxTag(id, tag) { if (btTagImg(tag)) btFxHit(id, 'tag', tag); }
// camada de uma animação: explosão no golpe físico, MISS no erro; os letreiros vêm à parte (btFxTags)
function btAnimHTML(e, i) {
  const inner = e.kind === 'phys' && btTagImg('flash') ? `<img class="bt-burst" src="${btTagImg('flash')}" alt="">`
    : e.kind === 'miss' ? (btTagImg('miss') ? `<img class="bt-lbl" src="${btTagImg('miss')}" alt="">` : '<b>ERROU</b>') : '';
  return `<span class="bt-anim a-${e.kind}" style="--c:${EL_COLOR[e.el] || '#fff'};--d:${(i * 0.3).toFixed(2)}s" aria-hidden="true">${inner}</span>`;
}
// letreiros (um de cada, os 2 últimos); o crítico vem com a explosão azul por trás
function btFxTags(evs) {
  const tags = [...new Set(evs.filter(e => e.kind === 'tag').map(e => e.el))].slice(-2);
  const burst = k => (k === 'crit' && btTagImg('critflash') ? `<img class="bt-burst crit" src="${btTagImg('critflash')}" alt="">` : '');
  return tags.map((k, i) => `<span class="bt-anim a-tag t-${k}" style="--d:${(0.15 + i * 0.35).toFixed(2)}s" aria-hidden="true">${burst(k)}
    <img class="bt-lbl" src="${btTagImg(k)}" alt=""></span>`).join('');
}
// classes e camadas de animação para um painel/sprite (ids: as criaturas que ele representa)
// solo: só o letreiro de morte fica de fora (num grupo de inimigos iguais ele vai na pessoinha de quem caiu: btDeathFor)
function btFxFor(ids, solo = true) {
  const live = BTFX.key === btTurnKey();
  const evs = BTFX.ev.filter(e => ids.includes(e.id) && e.seq > BTFX.seen && (solo || !(e.kind === 'tag' && e.el === 'death')));
  const acting = live && ids.includes(BTFX.from), targeted = live && !acting && ids.some(i => BTFX.to.includes(i));
  const cls = `${acting ? ' acting' : ''}${targeted ? ' targeted' : ''}${evs.length ? ' flash' : ''}`;
  const role = acting ? '<span class="bt-role atk">ATACA</span>' : targeted ? '<span class="bt-role tgt">ALVO</span>' : '';
  const anims = evs.filter(e => e.kind !== 'tag').slice(-3).map(btAnimHTML).join('') + btFxTags(evs);
  return { cls, html: role + anims };
}
// caveira em cima da pessoinha de quem caiu (grupo de inimigos do mesmo tipo dividem um sprite só)
const btDeathFor = id => (BTFX.ev.some(e => e.id === id && e.seq > BTFX.seen && e.kind === 'tag' && e.el === 'death')
  ? `<span class="bt-anim a-tag t-death bt-pdeath" style="--d:.15s" aria-hidden="true"><img class="bt-lbl" src="${btTagImg('death')}" alt=""></span>` : '');
// faixa no alto do cenário: "Pixie → Viajante · Zio"
const btFxBanner = () => (BTFX.label && BTFX.key === btTurnKey() ? `<div class="bt-banner" aria-live="polite">⚔ ${esc(BTFX.label)}</div>` : '');
// depois de desenhar: os eventos já tocaram (a próxima tela não repete)
function btFxDone() { BTFX.seen = BTFX.seq; }
