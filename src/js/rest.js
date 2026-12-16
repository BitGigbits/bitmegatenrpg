// ═══ Botões de descanso: recuperam HP e MP na hora (regra em rules/rest.js) ═══
// alvo: "char|ID" (personagem ou NPC), "demon|ID" (demônio de um personagem), "cmb|ID" (quem está na luta),
// "party" (todos os personagens e os demônios deles; só o mestre) e "cmball" (todos os combatentes)
function restTargets(scope, id) {
  if (scope === 'char') { const c = S.chars.find(x => x.id === id); return c ? [c] : []; }
  if (scope === 'demon') { const d = findDemon(id); return d && !compHas(d) ? [d] : []; }
  if (scope === 'cmb') { const x = cmbById(id); return x ? [cmbStats(x).o] : []; }
  if (scope === 'cmball') return [...new Set(cmbState().list.map(x => cmbStats(x).o))];
  if (scope === 'party') return S.chars.flatMap(c => [c, ...(c.demons || [])]);
  return [];
}
// aplica o descanso num personagem, NPC ou demônio; devolve o texto do que recuperou ('' se nada)
function restApply(o, p) {
  if (!o?.hp || o.death?.dead) return '';
  const h0 = num(o.hp.cur), m0 = num(o.mp?.cur);
  o.hp.cur = restGain(h0, o.hp.max, p); if (o.mp) o.mp.cur = restGain(m0, o.mp.max, p);
  if (o.death && S.chars.includes(o)) applyHpState(o); // personagem caído que voltou a ter HP levanta
  const dh = o.hp.cur - h0, dm = num(o.mp?.cur) - m0;
  return dh || dm ? `${o.name} +${fmt(dh)} HP, +${fmt(dm)} MP` : '';
}
ACT['rest'] = el => {
  const [scope, id, k] = el.dataset.arg.split('|'); const r = REST_OPTS.find(x => x.k === k); if (!r) return;
  if (scope === 'party' && !isMaster()) { toast('Só o mestre faz o descanso do grupo.', 'bad'); return; }
  const parts = restTargets(scope, id).map(o => restApply(o, r.p)).filter(Boolean);
  logLine(`${L_c('Descanso ' + r.n.toLowerCase())} (${Math.round(r.p * 100)}%): ${parts.length ? esc(parts.join(' · ')) : 'ninguém precisava'}.`);
  toast(parts.length ? `Descanso: ${parts.length} recuperado(s).` : 'Já estava tudo cheio.', parts.length ? 'ok' : 'info');
  saveState(); refresh();
};
// fileira de botões (scope e id como em restTargets)
function restBtnsHTML(scope, id = '', label = 'DESCANSO') {
  const btn = r => `<button class="btn ${r.p >= 1 ? 'grn' : 'ghost'} rest-b" data-act="rest" data-arg="${esc(scope)}|${esc(id)}|${r.k}"
    title="Recupera ${Math.round(r.p * 100)}% do HP e do MP">${r.n} <span class="tiny">${Math.round(r.p * 100)}%</span></button>`;
  return `<div class="rest-row"><span class="tiny dim">${esc(label)}</span>${REST_OPTS.map(btn).join('')}</div>`;
}
