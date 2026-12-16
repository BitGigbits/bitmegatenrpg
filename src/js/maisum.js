// ═══ Mais Um! (livro: Combate → Mais Um!) ═══
// Acerto em fraqueza (sem Guard), crítico (também o de "sempre causa dano crítico", que não devolve MP),
// ou efeito de status que pega num alvo fraco a ele: quem agiu ganha uma Ação Padrão
// extra na hora. Magia devolve 25% do custo (50% com MAG 28 no personagem); magia de efeito não devolve. Só uma vez por inimigo
// atingido na mesma rodada. Nulificar, absorver ou refletir cancela. Com FOR 35 e TEC 35, derrubar um inimigo também dá.
// Passar o bastão: a ação extra vai para um aliado; depois dele a vez volta a seguir a ordem normal.
const OM_MAG = 28, OM_KILL = 35;
// quanto do custo da magia volta no Mais Um! (o crítico com magia devolve só por aqui: as duas devoluções não somam)
const omRateOf = (isChar, mag) => (isChar && num(mag) >= OM_MAG ? 0.5 : 0.25);

// ids de quem já deu um Mais Um! nesta rodada
function omIds(st) {
  if (!st.om || st.om.round !== st.round) st.om = { round: st.round, ids: [] };
  return st.om.ids;
}
const omUsed = (st, t) => !!t && omIds(st).includes(t.id);
const omHolder = st => (st.oneMore ? cmbById(st.oneMore.id) : null);
const omAttr = (x, k) => num(cmbStats(x).attrs?.[k]);
// derrubar dá Mais Um! (personagem com FOR 35 e TEC 35)
const omKiller = x => x.kind === 'char' && omAttr(x, 'FOR') >= OM_KILL && omAttr(x, 'TEC') >= OM_KILL;

// o motivo do Mais Um! num ataque com dano (ou '' se não houve)
function omWhy(x, res, crit) {
  if (!res || res.blocked) return '';
  return crit ? 'crítico' : res.oneMore ? 'fraqueza' : res.killed && omKiller(x) ? 'derrubou o inimigo' : '';
}
// efeito de status que pegou num alvo fraco a ele
const omEffectWeak = (ef, t) => !!ef && cmbStats(t).aff?.[ef.g]?.rel === 'Fraq';

// concede o Mais Um! (se o alvo ainda não deu um nesta rodada) e devolve o MP da magia
function omGrant(st, x, t, sk, mp, why) {
  if (!why) return false;
  if (omUsed(st, t)) { logLine(`<span class="mut">${esc(cmbName(t))} já deu um Mais Um! nesta rodada.</span>`); return false; }
  omIds(st).push(t.id); st.oneMore = { id: x.id };
  const o = cmbStats(x).o; const rate = omRateOf(x.kind === 'char', omAttr(x, 'MAG'));
  // "sempre causa dano crítico" nunca devolve MP
  const back = sk?.category === 'Mágica' && mp && !alwaysCrit(sk) ? Math.floor(mp * rate) : 0; if (back) o.mp.cur = num(o.mp.cur) + back;
  logLine(`<span class="oneup">MAIS UM!</span> ${L_nm(cmbName(x))} (${esc(why)}) ganha uma Ação Padrão extra${back ? ` e recupera ${back} MP` : ''}.`
    + ' Pode agir de novo ou passar o bastão para um aliado.');
  return true;
}
// quem tem a ação extra a gasta ao agir (e pode ganhar outra, em outro inimigo)
function omSpend(st, x) { if (st.oneMore?.id === x.id) st.oneMore = null; }

// passar o bastão: o aliado age agora; depois a vez segue de quem passou
ACT['om-pass'] = el => {
  const st = cmbState(); const from = omHolder(st); const to = cmbById(el.dataset?.arg ?? el.value);
  if (!from || !to || to === from || to.side !== from.side) return;
  st.baton = { back: st.baton?.back ?? st.list.indexOf(from) }; st.turn = st.list.indexOf(to); st.oneMore = { id: to.id, pass: from.id };
  logLine(`${L_nm(cmbName(from))} ${L_c('passa o bastão')} para ${L_nm(cmbName(to))}.`); saveState(); refresh();
};
// fim do turno: a ação extra que sobrou se perde; depois do bastão a vez volta para quem passou
function omTurnEnd(st) {
  st.oneMore = null;
  if (st.baton) { st.turn = st.baton.back; st.baton = null; }
}
// faixa na tela de batalha: agir de novo ou passar o bastão
function omBarHTML(st) {
  const h = omHolder(st); if (!h || !btAlive(h)) return '';
  const pals = st.list.filter(y => y.side === h.side && y !== h && btAlive(y));
  const pass = !st.oneMore.pass && pals.length ? `<label class="row tiny">Passar o bastão para
    <select data-act-change="om-pass" aria-label="Passar o bastão"><option value="">—</option>
      ${pals.map(y => opt(y.id, '', cmbName(y))).join('')}</select></label>` : '';
  return `<div class="bt-om"><span class="oneup">MAIS UM!</span> <b>${esc(cmbName(h))}</b> tem uma Ação Padrão extra: FIGHT de novo.
    ${pass}</div>`;
}
