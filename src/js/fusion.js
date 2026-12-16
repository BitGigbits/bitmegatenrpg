// ═══ CATEDRAL DAS SOMBRAS: fusão de demônios (aba do Grimório) ═══
// Regras decididas pelo mestre:
// · tabela sub-raça × sub-raça (padrão original abaixo; o mestre edita em ÁREA DO MESTRE → FUSÃO);
// · resultado = primeiro demônio da sub-raça-resultado com nível ≥ média dos ingredientes; acima do nível do personagem não funde (o mestre pode liberar);
// · do compêndio, o jogador só usa o que está registrado no aparelho COMP (aplicativo Compêndio de Demônios), no nível registrado,
//   pagando o preço que o mestre definiu; demônio de outro personagem entra pelo compêndio, no nível dito, sem preço;
//   o modo mestre usa qualquer um do compêndio e não paga nada;
// · herança manual: 1 vaga a cada 3 habilidades dos ingredientes (contando todas; mín. 1, máx. 4); só passam as já aprendidas
//   no nível do ingrediente; habilidades únicas ficam travadas;
// · acidente: 1d100 ≤ 5, depois 1d8 (1–3 outra sub-raça de nível parecido; 4–5 o certo com Mutação; 6 o certo sem herança;
//   7–8 qualquer demônio de até 5 níveis acima/abaixo, com a herança, ignorando o limite de nível do contrato);
// · Bit (raça especial): Bit + demônio = raça aleatória, nível = média arredondada para baixo (ou o mais próximo); Elemental + Bit = outro Bit
//   de nível mais próximo; Bit + Bit não funde;
// · mesma sub-raça → Elemental; Elemental + demônio = mesma sub-raça um degrau acima ou abaixo; 3 ou mais só por receita especial.

// As regras puras (plano da fusão, herança, vagas, preço, tabela padrão) estão em rules/fusion.js; aqui fica o que depende
// do estado (S: compêndio, tabela e receitas do mestre), a tela e o sorteio.
const FUSE_SUBS = DEMON_RACES.flatMap(r => r.subs).filter(s => !FUSE_NO.includes(s));

// ── tabela: o que o mestre gravou (S.db.fusion) ou o padrão ──
const fuseDb = () => S.db.fusion || {};
function fuseEditable() {
  const f = S.db.fusion || (S.db.fusion = {}); ['chart', 'elem', 'shift', 'triple'].forEach(k => { if (!f[k] || typeof f[k] !== 'object') f[k] = {}; });
  if (!Array.isArray(f.recipes)) f.recipes = []; return f;
}
// '' = não funde; 'Element' = mesma sub-raça
function fuseChart(a, b) { if (a === b) return 'Element'; const v = fuseDb().chart?.[fuseKey(a, b)]; return v !== undefined ? v : fuseDefault(a, b, FUSE_SUBS); }
function elemOfSub(s) {
  const v = fuseDb().elem?.[s]; if (v) return v;
  const t = FUSE_TRAITS[s] || [0, 0, 0]; return t[0] < 0 && t[1] < 0 ? 'Fogo' : t[1] > 0 ? 'Gelo' : t[0] > 0 ? 'Trovão' : 'Vento';
}
function elemShift(k, s) { const v = fuseDb().shift?.[k + '|' + s]; return v ? num(v) : (strHash(k + s) % 2 ? 1 : -1); }
// fusão tripla: tendência somada (Light/Dark × Law/Chaos) → sub-raça; '' = não funde
function fuseTripleOf(ld, lc) { const k = alignCanon(ld) + '|' + alignCanon(lc); const v = fuseDb().triple?.[k]; return v !== undefined ? v : FUSE_TRIPLE_DEFAULT[k]; }
// tabela tripla gravada pelo mestre com as chaves antigas ("Neutro|Law") passa para Neutral
function fuseAlignMigrate() {
  const t = S.db?.fusion?.triple; if (!t || typeof t !== 'object') return;
  Object.keys(t).forEach(k => { const n = k.split('|').map(alignCanon).join('|'); if (n !== k) { if (!(n in t)) t[n] = t[k]; delete t[k]; } });
}
// cópias de nível do mestre (copyOf) não entram em fusão
const fuseComp = () => [...S.compendium.filter(d => !d.copyOf), ...compXFuse()];
const compBySub = s => fuseBySub(fuseComp(), s);
const fuseCompOk = d => num(d.fusePrice) > 0;

// plano de uma fusão com os dados deste COMP (regra em rules/fusion.js)
function fusePlan(list, c, { gmOk = false, free = isMaster() } = {}) {
  return fusePlanRule(list, {
    compendium: fuseComp(), recipes: fuseDb().recipes || [], chart: fuseChart, elemOf: elemOfSub, shift: elemShift, triple: fuseTripleOf,
    charLevel: c ? c.level : null, gmOk, free
  });
}
const fusePool = (list, res) => fusePoolRule(list, res, skBase);

// ── tela ──
// ingrediente: { src, id, lv }. src: 'party' (seu demônio), 'reg' (registrado no COMP, re-invocação paga), 'other' (de outro personagem,
// tirado do compêndio no nível que o jogador diz), 'comp' (modo mestre: qualquer um do compêndio, sem preço)
function fuseState() { return UI.fu || (UI.fu = { ings: [], inh: [], q: '', mode: 'reg', olv: '', rq: '', want: '', withReg: false, withComp: false, gmOk: false }); }
const fuseAt = (base, lv) => Object.assign({}, base, { level: clamp(num(lv, base.level), 1, 99) });
const regOf = (c, id) => c?.comp?.reg.find(r => r.id === id) || null;
function fuseIngs(c) {
  return fuseState().ings.map(x => {
    if (x.src === 'party') return { src: 'party', d: c.demons.find(d => d.id === x.id) };
    const b = compFind(x.id); if (!b) return {};
    if (x.src === 'reg') { const r = regOf(c, x.id); return r && hasCompendiumApp(c) ? { src: 'reg', d: fuseAt(b, r.lv), base: b } : {}; }
    return { src: x.src, d: fuseAt(b, x.lv ?? b.level), base: b };
  }).filter(x => x.d);
}
const fuseThumb = d => demonImg(d) ? `<img class="thumb" src="${demonImg(d)}" alt="">` : '';
const FUSE_SRC = { party: ['lg', ''], reg: ['ye', 'COMP'], other: ['bl', 'OUTRO PERSONAGEM'], comp: ['pk', 'MESTRE'] };
const fuseAsset = k => (typeof MT_ASSETS !== 'undefined' && MT_ASSETS?.fusion?.[k]) || '';
// a câmara: os dois ingredientes nos tubos de vidro
function fuseChamber(list, P) {
  const tube = (x, side) => `<div class="cat-tube ${side}">${x ? `${demonImg(x.d) ? `<img src="${demonImg(x.d)}" alt="">` : '<span class="empty">?</span>'}<span class="nm">${esc(x.d.name)} · Nv ${x.d.level}</span>` : '<span class="empty">＋</span>'}</div>`;
  return `<div class="cat-chamber" style="background-image:url('${fuseAsset('chamber')}')" role="img" aria-label="Câmara de fusão${list.length ? ': ' + esc(list.map(x => x.d.name).join(' e ')) : ''}">
    ${tube(list[0], 'l')}${tube(list[1], 'r')}${fuseHolo(P)}${P?.result && !P.err ? `<div class="cat-res">→ ${P.kind === 'bit' ? '???' : esc(P.result.name)}</div>` : ''}</div>`;
}
// palco da fusão: 2 tubos, 3 tubos, o círculo (4+) ou, sem imagem, o quadro de receita especial
function fuseStage(list, P) {
  if (list.length <= 2) return fuseChamber(list, P);
  if (list.length === 3 && fuseAsset('chamber3')) return fuseChamber3(list, P);
  if (fuseAsset('circle')) return fuseCircle(list, P);
  return `<div class="win"><h2>RECEITA ESPECIAL</h2><p class="small">${esc(list.map(x => x.d.name).join(' + '))}</p></div>`;
}
// fusão tripla: câmara de três tubos (imagem própria); sem a imagem, o quadro de receita especial
function fuseChamber3(list, P) {
  const tube = (x, k) => `<div class="cat-tube ${k}">${demonImg(x.d) ? `<img src="${demonImg(x.d)}" alt="">` : '<span class="empty">?</span>'}
    <span class="nm">${esc(x.d.name)} · Nv ${x.d.level}</span></div>`;
  return `<div class="cat-chamber tri" style="background-image:url('${fuseAsset('chamber3')}')" role="img"
    aria-label="Câmara de fusão tripla: ${esc(list.map(x => x.d.name).join(', '))}">
    ${tube(list[0], 't1')}${tube(list[1], 't2')}${tube(list[2], 't3')}${fuseHolo(P)}
    ${P?.result && !P.err ? `<div class="cat-res">→ ${esc(P.result.name)}</div>` : ''}</div>`;
}
// 4 ou mais: os demônios em pé no chão, ao redor do círculo, e o resultado no centro
function fuseCircle(list, P) {
  // espalhados pela borda do círculo (elipse em ~50% × 78%); os do fundo menores e atrás
  const n = list.length; const pos = i => { const a = 2 * Math.PI * i / n + Math.PI / n + Math.PI / 2;
    const s = Math.sin(a); return { x: 50 + 39 * Math.cos(a), y: 78 + 15 * s, k: 0.75 + 0.3 * (s + 1) / 2 }; };
  const fig = (x, i) => { const p = pos(i); return `<div class="cat-fig"
    style="left:${p.x.toFixed(1)}%;top:${p.y.toFixed(1)}%;--k:${p.k.toFixed(2)};z-index:${Math.round(p.y)}">
    ${demonImg(x.d) ? `<img src="${demonImg(x.d)}" alt="">` : '<span class="empty">?</span>'}<span class="nm">${esc(x.d.name)}</span></div>`; };
  return `<div class="cat-chamber circ" style="background-image:url('${fuseAsset('circle')}')" role="img"
    aria-label="Círculo de fusão: ${esc(list.map(x => x.d.name).join(', '))}">${fuseHolo(P)}${list.map(fig).join('')}
    ${P?.result && !P.err ? `<div class="cat-res">→ ${esc(P.result.name)}</div>` : ''}</div>`;
}
// o resultado em holograma sobre a estrela do chão; "?" se for mistério (Bit) ou se ainda não há resultado
function fuseHolo(P) {
  const r = P?.result && !P.err && P.kind !== 'bit' ? P.result : null; const img = r && demonImg(r);
  return `<div class="cat-holo ${img ? '' : 'q'}" aria-hidden="true">${img ? `<img src="${img}" alt="">` : '<span>?</span>'}</div>`;
}
// positivos de cada ingrediente: candidatos da herança de afinidade
const fuseAffPos = d => AFFS.filter(a => num(d?.aff?.[a]?.v) > 0);
// herança de afinidade: 1 afinidade positiva sorteada de cada ingrediente dá +1 no resultado
function fuseAffInherit(list, d) {
  return list.map(x => { const pos = fuseAffPos(x.d); if (!pos.length || !d.aff) return null;
    const g = diceGroup(`Herança de afinidade · ${x.d.name} (1d${pos.length})`); const el = pos[die(pos.length) - 1]; g.note = affName(el);
    const a = d.aff[el] || (d.aff[el] = { v: 0, rel: '' }); a.v = Math.min(AFF_MAX, num(a.v) + 1); return { from: x.d.name, el };
  }).filter(Boolean);
}
// consulta das afinidades do resultado (antes de fundir)
ACT['fu-aff'] = () => {
  const c = activeChar(); const list = fuseIngs(c); const P = list.length >= 2 ? fusePlan(list, c, { gmOk: isMaster() && fuseState().gmOk }) : null;
  if (!P?.result || P.err || P.kind === 'bit') return; const r = normalizeDemon(deep(P.result));
  const cand = list.map(x => `<li class="small"><b>${esc(x.d.name)}</b>: ${fuseAffPos(x.d).map(a => `${affIcon(a)} ${esc(affName(a))}`).join(' · ')
    || '<span class="mut">sem afinidade positiva</span>'}</li>`).join('');
  openModal(`<h2>AFINIDADES · ${esc(r.name)}</h2><p class="small dim">${esc(r.sub)} Nv ${r.level}. Os valores base do compêndio, antes da herança.</p>
    ${affGridHTML(r, '', { readonly: true })}<h3 style="margin-top:8px">HERANÇA DE AFINIDADE</h3>
    <p class="tiny dim">Na fusão, 1 afinidade positiva de cada ingrediente é sorteada e ganha +1 no resultado. Candidatas:</p><ul class="plain">${cand}</ul>
    <div class="row"><button class="btn ghost" data-act="modal-close">FECHAR</button></div>`);
};
// histórico de fusões da ficha
const fuseLogWin = c => `<div class="win rivet"><h2>HISTÓRICO DE FUSÕES · ${esc(c.name)}</h2>${fuseLogHTML(c, 10)}</div>`;
function fuseLogHTML(c, max = 0) {
  const L = (c.fusionLog || []).slice().reverse(); const rows = (max ? L.slice(0, max) : L).map(h => `<li class="small"><span class="tiny dim">${new Date(h.t).toLocaleDateString('pt-BR')}</span>
    ${esc(h.from.join(' + '))} → <b class="ye">${esc(h.result)}</b> <span class="tiny dim">${esc(h.sub || '')} Nv ${num(h.level)}</span>${h.acc ? ` <span class="tag rd">ACIDENTE ${h.acc}</span>` : ''}
    ${h.inherited?.length ? `<span class="tiny">· herdou ${esc(h.inherited.join(', '))}</span>` : ''}${h.affInh?.length ? `<span class="tiny gr"> · +1 ${esc(h.affInh.map(a => affName(a.el)).join(', '))}</span>` : ''}
    ${h.price ? `<span class="tiny ye"> · ${fmt(h.price)} ћ</span>` : ''}</li>`).join('');
  return rows ? `<ul class="plain fu-log">${rows}</ul>${max && L.length > max ? `<p class="tiny dim">Mais ${L.length - max} na ficha (aba DEMÔNIOS).</p>` : ''}` : '<p class="mut small">Nenhuma fusão ainda.</p>';
}
// sem personagem (ex.: o arquivo aberto pela 1ª vez num celular, que tem armazenamento próprio): explica em vez de parecer que nada abriu
function fuseNoChar() {
  const hint = S.chars.length ? 'Escolha um personagem em MENU (clique duplo para abrir) e volte aqui.'
    : 'Este aparelho ainda não tem nenhum personagem salvo: cada navegador/celular guarda os seus. Crie um aqui ou restaure o seu backup em MENU → BACKUP.';
  return `<div class="win rivet"><h2>CATEDRAL DAS SOMBRAS</h2><p>A Catedral funde os demônios de um personagem.</p><p class="small dim">${hint}</p>
    <div class="row"><button class="btn big" data-act="go" data-arg="create">CRIAR PERSONAGEM</button>
      <button class="btn big ghost" data-act="go" data-arg="home">MENU</button></div></div>`;
}
function fuseView() {
  const c = activeChar(); if (!c) return fuseNoChar();
  const z = fuseState(); const list = fuseIngs(c); const M = isMaster(); const app = hasCompendiumApp(c);
  if (z.mode === 'gm' && !M) z.mode = 'reg';
  if (z.mode === 'reg' && !app) z.mode = 'other';
  const P = list.length >= 2 ? fusePlan(list, c, { gmOk: M && z.gmOk }) : null;
  const pend = c.demons.filter(d => d.fusion?.mutPending);
  const party = c.demons.map(d => { const on = z.ings.some(x => x.src === 'party' && x.id === d.id);
    return `<li class="sel-item ${on ? 'on' : ''}" data-act="${on ? 'fu-del-id' : 'fu-add'}" data-arg="party|${esc(d.id)}" role="button" tabindex="0">${fuseThumb(d)}<span class="px dnm">${esc(d.name)}</span><span class="dim tiny">${esc(d.sub)} Nv ${d.level}</span><span class="grow"></span>${d.summoned ? '<span class="tag gr">INVOCADO</span>' : ''}</li>`; }).join('');
  // registro do Compêndio de Demônios (do aparelho COMP)
  const regRows = app ? c.comp.reg.map(r => { const b = compFind(r.id); if (!b) return '';
    const on = z.ings.some(x => x.src === 'reg' && x.id === r.id); const priced = fuseCompOk(b);
    return `<tr class="fu-reg ${on ? 'on' : ''}"><td>${fuseThumb(b)} <b class="px dnm">${esc(b.name)}</b> <span class="tiny dim">${esc(b.sub)}</span></td>
      <td class="nowrap"><label class="tiny">Nv <input type="number" class="w40" min="1" max="99" value="${r.lv}" data-act-change="fu-reg-lv" data-arg="${esc(r.id)}" aria-label="Nível de ${esc(b.name)} no registro"></label></td>
      <td class="nowrap">${priced ? `<span class="tag ye">${fmt(num(b.fusePrice))} ћ</span>` : '<span class="tiny or" title="O mestre define o preço na ficha do registro">sem preço</span>'}</td>
      <td class="nowrap">${on ? `<button class="btn ghost" data-act="fu-del-id" data-arg="reg|${esc(r.id)}">TIRAR</button>` : `<button class="btn ${priced || M ? '' : 'ghost'}" data-act="fu-add" data-arg="reg|${esc(r.id)}" ${priced || M ? '' : 'disabled'}>USAR</button>`}
        <button class="btn ghost ico" data-act="fu-reg-del" data-arg="${esc(r.id)}" aria-label="Tirar ${esc(b.name)} do registro">×</button></td></tr>`; }).join('') : '';
  const regBox = !c.comp ? `<p class="small or">${esc(c.name)} está sem COMP: sem registro de demônios.</p>`
    : !app ? '<p class="small or">O COMP não tem o aplicativo <b>Compêndio de Demônios</b>: não há registro para re-invocar. (Ficha → Equip/Comp → Aplicativos.)</p>'
    : `<p class="tiny dim">Registro do ${esc(compName(c))}: marque os demônios que o personagem já teve e o nível em que foram registrados (o nível decide o que passa na herança). Re-invocar custa o preço que o mestre definiu.</p>
      ${regRows ? `<div class="tscroll" style="max-height:260px"><table class="t"><tbody>${regRows}</tbody></table></div>` : '<p class="mut small">Nenhum demônio registrado.</p>'}
      ${c.demons.length ? '<button class="btn ghost" data-act="fu-reg-mine" style="margin-top:4px">+ REGISTRAR MEUS DEMÔNIOS ATUAIS</button>' : ''}`;
  // busca no compêndio: registrar no COMP / de outro personagem / mestre
  const modes = [app ? ['reg', 'Registrar no COMP'] : null, ['other', 'É de outro personagem'], M ? ['gm', 'Mestre: usar direto'] : null].filter(Boolean);
  const search = `<div class="row" role="radiogroup" aria-label="O que fazer com o demônio escolhido">${modes.map(([k, t]) => `<label class="row tiny"><input type="radio" name="fu-mode" value="${k}" data-act-change="fu-mode" ${z.mode === k ? 'checked' : ''}> ${t}</label>`).join('')}</div>
    ${z.mode !== 'reg' ? `<label class="tiny">Nível do demônio <input type="number" class="w40" min="1" max="99" placeholder="o do registro" value="${esc(z.olv)}" data-act-change="fu-olv" aria-label="Nível do demônio"> <span class="dim">(vazio = nível do compêndio)</span></label>` : ''}
    <input type="search" id="fu-q" class="full" placeholder="Buscar no compêndio por nome ou raça…" value="${esc(z.q)}" data-act-input="fu-q" autocomplete="off" aria-label="Buscar no compêndio">
    <ul id="fu-comp" class="menu-list dd-list">${fuseCompList(z.q)}</ul>
    <p class="tiny dim">${z.mode === 'reg' ? 'Clique para registrar no COMP (no nível do compêndio; ajuste o nível no registro).' : z.mode === 'other' ? 'Demônio de outro jogador: entra só nesta fusão, sem registro e sem preço. O outro jogador apaga o demônio da ficha dele.' : 'Modo mestre: qualquer demônio do compêndio, sem preço.'}</p>`;
  // ingredientes escolhidos
  const chips = list.map((x, i) => { const [cl, lb] = FUSE_SRC[x.src] || FUSE_SRC.party;
    return `<span class="tag ${cl} big fu-chip">${esc(x.d.name)} <span class="tiny">${esc(x.d.sub)} Nv ${x.d.level}${lb ? ' · ' + lb : ''}${x.src === 'reg' && !M ? ` · ${fmt(num(x.d.fusePrice))} ћ` : ''}</span> <button class="btn ghost ico" data-act="fu-del" data-arg="${i}" aria-label="Tirar ${esc(x.d.name)}">×</button></span>`; }).join('') || '<span class="mut small">Nenhum ingrediente.</span>';
  // resultado
  let res = '';
  if (P) {
    const r = P.result; const kind = fuseKindLabel(P, list);
    const slots = fuseSlots(list); const pool = r ? fusePool(list, P.kind === 'bit' ? null : r) : [];
    z.inh = z.inh.filter(k => pool.some(p => p.k === k && fusePickable(p))).slice(0, slots);
    const inh = pool.map(p => { const on = z.inh.includes(p.k); const full = !on && z.inh.length >= slots; const dis = !fusePickable(p) || full;
      const why = p.locked ? 'Habilidade única: não passa por herança' : p.dup ? 'O resultado já tem' : p.notYet ? `${p.from} ainda não aprendeu (aprende no Nv ${num(p.s.learn)})` : esc(p.s.desc || '');
      return `<label class="row small fu-inh ${dis && !full ? 'mut' : ''}" title="${why}"><input type="checkbox" data-act-change="fu-inh" data-arg="${esc(p.k)}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}>
        ${skillIcon(p.s, 'sm')} <b>${esc(p.s.name)}</b> <span class="tiny dim">${esc(p.s.category || '')}${p.s.tier ? ' · T' + p.s.tier : ''} · de ${esc(p.from)}</span>${p.locked ? ' <span class="tag mut">🔒 ÚNICA</span>' : ''}${p.dup ? ' <span class="tag mut">JÁ TEM</span>' : ''}${p.notYet ? ` <span class="tag mut">NÃO APRENDEU (Nv ${num(p.s.learn)})</span>` : ''}</label>`; }).join('');
    const can = P.ok && !P.err && num(c.macca) >= P.price;
    res = `<p class="small">${kind}${P.avg ? ` · média dos níveis <b>${fmt(P.avg)}</b>` : ''}</p>
      ${P.kind === 'bit' && !P.err ? `<div class="fu-res"><div><b class="px dnm">???</b> <span class="dim small">raça aleatória · Nv ${r.level}</span><div class="tiny dim">Sorteio na hora de fundir: primeiro a raça, depois o demônio. Candidatos: ${P.pool.map(d => `${esc(d.name)} (${esc(d.sub)})`).join(' · ')}</div></div></div>` : r ? `<div class="fu-res">${fuseThumb(r)}<div><b class="px dnm">${esc(r.name)}</b> <span class="dim small">${esc(r.race)} · ${esc(r.sub)} · Nv ${r.level}</span>
        <div class="tiny dim">${r.skills.map(s => esc(s.name)).join(' · ') || 'sem habilidades'}</div><button class="btn ghost" data-act="fu-aff" style="margin-top:4px">VER AFINIDADES</button></div></div>` : ''}
      ${P.err ? `<p class="small rd">✖ ${esc(P.err)}</p>` : ''}${P.blocked ? `<p class="small rd">✖ ${esc(P.blocked)}${M ? '' : ' O mestre pode liberar.'}</p>` : ''}
      ${M && r && num(r.level) > c.level ? `<label class="row tiny"><input type="checkbox" data-act-change="fu-gm" ${z.gmOk ? 'checked' : ''}> Mestre deixou (resultado acima do nível do personagem)</label>` : ''}
      ${P.price ? `<p class="small">Re-invocação dos registrados no COMP: <b class="${num(c.macca) >= P.price ? 'ye' : 'rd'}">${fmt(P.price)} ћ</b> <span class="tiny dim">(você tem ${fmt(num(c.macca))})</span></p>` : ''}
      ${M && list.some(x => x.src === 'reg' || x.src === 'comp') ? '<p class="tiny pk">Modo mestre: nenhum preço é cobrado.</p>' : ''}
      ${r && !P.err ? `<h3 style="margin-top:8px">HERANÇA · ${z.inh.length}/${slots}</h3><p class="tiny dim">1 vaga a cada 3 habilidades dos ingredientes, contando todas (mín. 1, máx. 4). Só passam as que o ingrediente já aprendeu no nível dele.</p>${inh || '<p class="mut small">Nada para herdar.</p>'}` : ''}
      <p class="tiny dim">Toda fusão rola 1d100: 5 ou menos é acidente (1d8: 1–3 outra sub-raça, 4–5 mutação, 6 sem herança, 7–8 demônio aleatório de até 5 níveis acima ou abaixo).</p>
      <div class="row" style="margin-top:6px"><button class="btn big grn" data-act="fu-go" ${can ? '' : 'disabled'}>FUNDIR</button><button class="btn ghost" data-act="fu-clear">LIMPAR</button></div>`;
  }
  const recs = fuseRecs(c, z);
  const recRows = recs.filter(x => !z.rq || fold((x.P.pool || [x.P.result]).map(d => d.name + ' ' + d.sub).join(' ')).includes(fold(z.rq))).slice(0, 40).map(x => `<tr class="${x.P.ok ? '' : 'mut'}">
      <td>${x.list.map(i => `${esc(i.d.name)}${i.src === 'reg' ? ' <span class="tiny ye">COMP</span>' : i.src === 'comp' ? ' <span class="tiny pk">M</span>' : ''}`).join(' + ')}</td><td>→ <b class="${x.P.ok ? 'lg' : ''}">${x.P.kind === 'bit' ? 'raça aleatória' : esc(x.P.result.name)}</b> <span class="tiny dim">${x.P.kind === 'bit' ? '' : esc(x.P.result.sub) + ' '}Nv ${x.P.result.level}</span>${x.P.kind === 'bit' ? ' <span class="tag ye">BIT</span>' : ''}${x.P.kind === 'recipe' ? ' <span class="tag pk">RECEITA</span>' : ''}${x.P.price ? ` <span class="tiny ye">${fmt(x.P.price)} ћ</span>` : ''}</td>
      <td class="nowrap">${x.P.ok ? `<button class="btn ghost" data-act="fu-pick" data-arg="${esc(x.list.map(i => i.src + '|' + i.d.id).join(','))}">ESCOLHER</button>` : '<span class="tiny rd">acima do nível</span>'}</td></tr>`).join('');
  const wantSel = `<select data-act-change="fu-want" aria-label="Demônio desejado"><option value="">— qualquer —</option>${fuseComp().sort((a, b) => a.name.localeCompare(b.name)).map(d => opt(d.id, z.want, `${d.name} (${d.sub} Nv ${d.level})`)).join('')}</select>`;
  const recipes = (fuseDb().recipes || []).map(r => `<li class="small">${(r.ingr || []).map(esc).join(' + ')} → <b class="pk">${esc(r.result)}</b></li>`).join('');
  const mido = fuseAsset('mido');
  const say = !list.length ? 'Bem-vindo à Catedral das Sombras. Traga-me dois demônios e eu os unirei num novo ser.'
    : P?.result && !P.err ? `${esc(list.map(x => x.d.name).join(' e '))}… sim. ${P.kind === 'bit' ? `Um Bit… o que sai daqui nem eu sei. Algo de nível ${P.result.level}.` : `Daqui nasce <b class="ye">${esc(P.result.name)}</b>.`}${P.blocked ? ' Mas ele é forte demais para você, por ora.' : ''}`
    : list.length < 2 ? 'Escolha o segundo demônio.' : (P?.err ? esc(P.err) : '');
  return `<div class="cathedral" style="--cat-bg:url('${fuseAsset('bg')}')">
    ${pend.length ? `<div class="win"><p class="small or">Mutação de acidente esperando escolha: ${pend.map(d => `<button class="btn ylw" data-act="fu-mut" data-arg="${esc(d.id)}">${esc(d.name)}</button>`).join(' ')}</p></div>` : ''}
    <div class="cat-hero">${fuseStage(list, P)}
      <div class="cat-mido"><div class="cat-say"><span class="who">MIDO</span>${say}</div>${mido ? `<img src="${mido}" alt="Mido, o mestre da Catedral das Sombras">` : ''}</div></div>
    <div class="grid g2"><div>
      <div class="win rivet"><h2>CATEDRAL DAS SOMBRAS</h2><p class="small dim">Escolha dois ou três demônios (quatro ou cinco só em receita especial). Os seus somem na fusão; os registrados no COMP são re-invocados pagando o preço que o mestre definiu.</p>${compXFuseHTML()}
        <h3>SEUS DEMÔNIOS</h3>${party ? `<ul class="menu-list">${party}</ul>` : '<p class="mut small">Nenhum demônio no COMP.</p>'}
        <h3 style="margin-top:10px">REGISTRADOS NO COMP</h3>${regBox}
        <h3 style="margin-top:10px">BUSCAR NO COMPÊNDIO</h3>${search}</div></div>
      <div><div class="win rivet"><h2>FUSÃO</h2><div class="row fu-chips">${chips}</div>${res}</div>
        ${M ? `<div class="win"><p class="small">Tabela, Elementais, receitas e demônios de teste: <button class="btn ghost" data-act="go-gm-fuse">ÁREA DO MESTRE → FUSÃO</button></p></div>` : ''}</div></div>
    <div class="win rivet"><div class="row sb"><h2 style="margin:0">PREVISÃO DE FUSÕES</h2><span class="row">${app ? `<label class="row tiny"><input type="checkbox" data-act-change="fu-with-reg" ${z.withReg ? 'checked' : ''}> incluir os registrados no COMP${M ? '' : ' (pago)'}</label>` : ''}
        ${M ? `<label class="row tiny"><input type="checkbox" data-act-change="fu-with-comp" ${z.withComp ? 'checked' : ''}> incluir o compêndio inteiro (mestre)</label>` : ''}
        <span class="tiny">Quero:</span>${wantSel}<input type="search" class="w160" placeholder="filtrar resultado…" value="${esc(z.rq)}" data-act-change="fu-rq" aria-label="Filtrar resultado"></span></div>
      ${recRows ? `<div class="tscroll"><table class="t"><tbody>${recRows}</tbody></table></div>${recs.length > 40 ? `<p class="tiny dim">Mostrando 40 de ${recs.length}: filtre pelo resultado.</p>` : ''}` : '<p class="mut small">Nenhuma fusão possível com o que você tem.</p>'}
      ${recipes ? `<h3 style="margin-top:10px">RECEITAS ESPECIAIS</h3><ul class="plain">${recipes}</ul>` : ''}</div>${fuseLogWin(c)}${fuseChartRef()}</div>`;
}
function fuseCompList(q) {
  const f = fold(String(q || '').trim()); const z = fuseState(); const c = activeChar();
  const L = compVisible().filter(d => !f || fold(`${d.name} ${d.race} ${d.sub}`).includes(f)).sort((a, b) => a.sub.localeCompare(b.sub) || num(a.level) - num(b.level) || a.name.localeCompare(b.name));
  const src = z.mode === 'gm' ? 'comp' : z.mode === 'other' ? 'other' : 'reg';
  return L.slice(0, 40).map(d => {
    const reg = !!regOf(c, d.id); const on = src !== 'reg' && z.ings.some(x => x.src === src && x.id === d.id);
    const act = src === 'reg' ? (reg ? '' : 'fu-reg-add') : on ? 'fu-del-id' : 'fu-add';
    return `<li class="sel-item ${on || (src === 'reg' && reg) ? 'on' : ''}" ${act ? `data-act="${act}" data-arg="${src}|${esc(d.id)}" role="button" tabindex="0"` : ''}>${fuseThumb(d)}<span class="px dnm">${esc(d.name)}</span><span class="dim tiny">${esc(d.sub)} Nv ${d.level}</span><span class="grow"></span>${src === 'reg' ? (reg ? '<span class="tag gr">REGISTRADO</span>' : '<span class="tag">+ REGISTRAR</span>') : on ? '<span class="tag gr">NA FUSÃO</span>' : ''}</li>`;
  }).join('') || '<li class="mut small" style="padding:4px 8px">Nada com esse nome ou raça.</li>';
}
// todas as duplas possíveis (seus demônios + registrados no COMP se marcado + compêndio inteiro no modo mestre) + receitas; "quero" filtra pelo resultado
function fuseRecs(c, z) {
  const M = isMaster(); const app = hasCompendiumApp(c);
  const reg = z.withReg && app ? c.comp.reg.map(r => { const b = compFind(r.id); return b && (M || fuseCompOk(b)) ? { src: 'reg', d: fuseAt(b, r.lv), base: b } : null; }).filter(Boolean) : [];
  const all = M && z.withComp ? fuseComp().filter(d => !reg.some(x => x.d.id === d.id)).map(d => ({ src: 'comp', d })) : [];
  const src = c.demons.map(d => ({ src: 'party', d })).concat(reg, all);
  const out = [];
  for (let i = 0; i < src.length; i++) for (let j = i + 1; j < src.length; j++) {
    const list = [src[i], src[j]]; const P = fusePlan(list, c); if (P.result && !P.err) out.push({ list, P });
  }
  fuseTriples(src.filter(x => x.src === 'party'), c, out);
  (fuseDb().recipes || []).forEach(r => { const used = new Set(); const list = (r.ingr || []).map(n => { const x = src.find(s => fold(s.d.name) === fold(n) && !used.has(s)); if (x) used.add(x); return x; });
    if (list.length > 2 && list.every(Boolean)) { const P = fusePlan(list, c); if (P.result && !P.err) out.push({ list, P }); } });
  return out.filter(x => !z.want || (x.P.pool || [x.P.result]).some(d => d.id === z.want)).sort((a, b) => Number(b.P.ok) - Number(a.P.ok) || num(b.P.result.level) - num(a.P.result.level) || a.P.price - b.P.price);
}
// triplas livres só entre os seus demônios (o resto vira combinação demais)
function fuseTriples(P3, c, out) {
  for (let i = 0; i < P3.length; i++) for (let j = i + 1; j < P3.length; j++) for (let k = j + 1; k < P3.length; k++) {
    const list = [P3[i], P3[j], P3[k]]; const P = fusePlan(list, c); if (P.result && !P.err && P.kind === 'triple') out.push({ list, P });
  }
}
// a linha "por que deu isso" do resultado
function fuseKindLabel(P, list) {
  return { normal: `Tabela: ${esc(list[0].d.sub)} + ${esc(list[1]?.d.sub || '')} → <b class="ye">${esc(P.raceRes || '')}</b>`, elemental: 'Mesma sub-raça → <b class="ye">Elemental</b>', shift: `Elemental leva a sub-raça um degrau <b class="ye">${P.step > 0 ? 'acima' : 'abaixo'}</b>`, recipe: '<b class="pk">Receita especial</b>',
    triple: `Tripla: tendência <b>${esc((P.align || []).join(' / '))}</b> → <b class="ye">${esc(P.raceRes || '')}</b>`,
    mitama: 'Elemental + Elemental → <b class="ye">Mitama</b>', bit: `Bit → <b class="ye">raça aleatória</b>, nível = média arredondada para baixo (<b>${P.target}</b>)${P.pool && num(P.pool[0].level) !== P.target ? ` · não há demônio Nv ${P.target}: o mais próximo é Nv ${P.pool[0].level}` : ''}`, bitElem: 'Elemental + Bit → <b class="ye">outro Bit</b>, o de nível mais próximo' }[P.kind] || '';
}
ACT['fu-add'] = el => {
  const z = fuseState(); const c = activeChar(); const [src, id] = el.dataset.arg.split('|');
  if (src === 'comp' && !isMaster()) return;
  if (src === 'reg') { const b = compFind(id); if (!hasCompendiumApp(c) || !regOf(c, id)) return; if (b && !fuseCompOk(b) && !isMaster()) { toast(`${b.name} ainda não tem preço na Catedral: o mestre define.`, 'info'); return; } }
  if (z.ings.some(x => x.src === src && x.id === id)) return;
  if (z.ings.length >= 5) { toast('No máximo 5 ingredientes (4 ou 5 só em receita).', 'info'); return; }
  const it = { src, id }; if (src === 'other' || src === 'comp') { const lv = num(z.olv); if (lv > 0) it.lv = clamp(lv, 1, 99); }
  z.ings.push(it); refresh();
};
ACT['fu-del'] = el => { fuseState().ings.splice(+el.dataset.arg, 1); refresh(); };
ACT['fu-del-id'] = el => { const z = fuseState(); const [src, id] = el.dataset.arg.split('|'); z.ings = z.ings.filter(x => !(x.src === src && x.id === id)); refresh(); };
ACT['fu-clear'] = () => { const z = fuseState(); z.ings = []; z.inh = []; refresh(); };
ACT['fu-q'] = el => { fuseState().q = el.value; const box = document.getElementById('fu-comp'); if (box) box.innerHTML = fuseCompList(el.value); };
ACT['fu-mode'] = el => { fuseState().mode = el.value; refresh(); };
ACT['fu-olv'] = el => { fuseState().olv = el.value === '' ? '' : String(clamp(num(el.value, 1), 1, 99)); };
ACT['fu-rq'] = el => { fuseState().rq = el.value; refresh(); };
ACT['fu-want'] = el => { fuseState().want = el.value; refresh(); };
ACT['fu-with-reg'] = el => { fuseState().withReg = el.checked; refresh(); };
ACT['fu-with-comp'] = el => { fuseState().withComp = el.checked && isMaster(); refresh(); };
ACT['fu-gm'] = el => { fuseState().gmOk = el.checked; refresh(); };
ACT['fu-inh'] = el => { const z = fuseState(); const k = el.dataset.arg; z.inh = el.checked ? [...new Set([...z.inh, k])] : z.inh.filter(x => x !== k); refresh(); };
ACT['fu-pick'] = el => { const z = fuseState(); z.ings = el.dataset.arg.split(',').map(s => { const [src, id] = s.split('|'); return { src, id }; }); z.inh = []; window.scrollTo?.(0, 0); refresh(); };
// registro do aplicativo Compêndio de Demônios (vai com o aparelho COMP)
ACT['fu-reg-add'] = el => {
  const c = activeChar(); if (!hasCompendiumApp(c)) return; const id = el.dataset.arg.split('|')[1]; const b = compFind(id); if (!b || regOf(c, id)) return;
  c.comp.reg.push({ id, lv: num(b.level, 1) }); saveState(); toast(`${b.name} registrado no ${compName(c)} (Nv ${b.level}).`, 'ok'); refresh();
};
ACT['fu-reg-del'] = el => {
  const c = activeChar(); if (!c?.comp) return; const id = el.dataset.arg; const b = compFind(id);
  askConfirm(`Tirar ${b?.name || 'este demônio'} do registro do COMP?`, 'TIRAR', () => { c.comp.reg = c.comp.reg.filter(r => r.id !== id); fuseState().ings = fuseState().ings.filter(x => !(x.src === 'reg' && x.id === id)); saveState(); refresh(); });
};
ACT['fu-reg-lv'] = el => { const c = activeChar(); const r = regOf(c, el.dataset.arg); if (!r) return; r.lv = clamp(num(el.value, 1), 1, 99); saveState(); refresh(); };
// registra os demônios que o personagem tem agora (pelo registro de origem no compêndio; sobe o nível se já estiver registrado mais baixo)
ACT['fu-reg-mine'] = () => {
  const c = activeChar(); if (!hasCompendiumApp(c)) return; let n = 0;
  c.demons.forEach(d => { const b = compFind(d.fromComp) || S.compendium.find(x => fold(x.name) === fold(d.name)); if (!b) return;
    const r = regOf(c, b.id); if (r) { if (num(d.level) > r.lv) { r.lv = num(d.level); n++; } } else { c.comp.reg.push({ id: b.id, lv: num(d.level, 1) }); n++; } });
  saveState(); toast(n ? `${n} registro(s) novo(s) ou atualizado(s).` : 'Nada novo para registrar (demônios feitos à mão não estão no compêndio).', n ? 'ok' : 'info'); refresh();
};
ACT['go-gm-fuse'] = () => go('gm', 'fuse');
ACT['fu-go'] = () => {
  const c = activeChar(); const list = fuseIngs(c); const P = fusePlan(list, c, { gmOk: isMaster() && fuseState().gmOk });
  if (P.err || !P.ok) { toast(P.err || P.blocked, 'bad'); return; }
  const lost = list.filter(x => x.src === 'party').map(x => x.d.name);
  askConfirm(`Fundir ${list.map(x => x.d.name).join(' + ')}?${lost.length ? ` ${lost.join(' e ')} ${lost.length > 1 ? 'deixam' : 'deixa'} de existir.` : ''}${P.price ? ` Custa ${fmt(P.price)} Macca.` : ''}`, 'FUNDIR', () => fuseAnim(list, fuseDo(c)));
};
function fuseDo(c) {
  const z = fuseState(); const list = fuseIngs(c); const gmOk = isMaster() && z.gmOk; const P = fusePlan(list, c, { gmOk });
  if (P.err || !P.ok) { toast(P.err || P.blocked, 'bad'); return null; }
  if (num(c.macca) < P.price) { toast(`Macca insuficiente (${fmt(P.price)} ћ; você tem ${fmt(num(c.macca))}).`, 'bad'); return null; }
  const lim = demonLimits(c); const after = c.demons.length - list.filter(x => x.src === 'party').length + 1;
  if (lim && after > lim.stock) { toast(`Estoque cheio: depois da fusão ficariam ${after}/${lim.stock}.`, 'bad'); return null; }
  c.macca = Math.max(0, num(c.macca) - P.price);
  // acidente
  if (P.kind === 'bit') {
    const races = [...new Set(P.pool.map(d => d.sub))]; const g = diceGroup(`Bit: raça aleatória (1d${races.length})`);
    const race = races.length > 1 ? races[die(races.length) - 1] : races[0]; g.note = race;
    const inRace = P.pool.filter(d => d.sub === race); P.result = inRace.length > 1 ? inRace[die(inRace.length) - 1] : inRace[0];
  }
  let reg = P.result, inherit = true, mutate = false, acc = 0;
  const g = diceGroup('Catedral das Sombras · acidente (1d100: 5 ou menos)'); const r = die(100); g.note = r <= 5 ? 'ACIDENTE!' : 'fusão normal';
  if (r <= 5) {
    const g2 = diceGroup('Acidente de fusão (1d8)'); acc = die(8); g2.note = FUSE_ACC[acc];
    const near = (span, okLv) => fuseComp().filter(d => d.id !== P.result.id && d.sub !== 'Bit' && Math.abs(num(d.level) - num(P.result.level)) <= span && okLv(d));
    if (acc <= 3) { const pool = near(3, d => d.sub !== P.result.sub && !FUSE_NO.includes(d.sub) && (num(d.level) <= c.level || gmOk)); if (pool.length) reg = pool[rnd(pool.length) - 1]; }
    else if (acc <= 5) mutate = true;
    else if (acc === 6) inherit = false;
    else { const pool = near(5, () => true); if (pool.length) reg = pool[rnd(pool.length) - 1]; }
  }
  const slots = fuseSlots(list); const pool = fusePool(list, reg);
  const pick = inherit ? pool.filter(p => z.inh.includes(p.k) && fusePickable(p)).slice(0, slots) : [];
  const d = normalizeDemon(deep(reg)); d.id = uid(); d.summoned = false; d.fromComp = reg.id; d.contractAt = c.level; d.lvAtContract = num(d.level); d.whispered = false;
  delete d.fusePrice; delete d.test;
  if ((acc >= 7 || gmOk) && num(d.level) > c.level) d.gmOk = true; // acidente 7–8 ignora o limite de nível do contrato
  pick.forEach(p => { const s = { ...deep(p.s), slot: slotOfSkill(p.s), inherited: true, from: 'herança de ' + p.from }; delete s.learn; delete s.unique; d.skills.push(s); });
  const affInh = inherit ? fuseAffInherit(list, d) : [];
  d.fusion = { t: Date.now(), from: list.map(x => x.d.name), slots, acc, price: P.price, kind: P.kind, inherited: pick.map(p => p.s.name), affInh };
  (c.fusionLog ||= []).push({ t: d.fusion.t, from: d.fusion.from, result: d.name, sub: d.sub, level: num(d.level), acc, price: P.price, kind: P.kind,
    inherited: d.fusion.inherited, affInh, demonId: d.id });
  const gone = list.filter(x => x.src === 'party').map(x => x.d.id); c.demons = c.demons.filter(x => !gone.includes(x.id)); c.demons.push(d);
  UI.demonSel = d.id; z.ings = []; z.inh = []; z.gmOk = false;
  logLine(`${L_ok('Fusão')} na Catedral das Sombras: ${list.map(x => L_nm(x.d.name)).join(' + ')} → ${L_nm(d.name)} (${esc(d.sub)} Nv ${d.level})${pick.length ? `, herdou ${L_c(pick.map(p => p.s.name).join(', '))}` : ''}${affInh.length ? `, afinidade +1 em ${L_c(affInh.map(a => affName(a.el)).join(', '))}` : ''}${P.price ? `, pagou ${fmt(P.price)} Macca` : ''}.${acc ? ` <span class="crit">ACIDENTE</span> (1d8 = ${acc}: ${FUSE_ACC[acc]}).` : ''}`);
  if (mutate) { d.fusion.mutPending = true; UI.fm = { id: d.id, muts: [mutRoll(d)] }; saveState(); refresh(); renderFuseMut(); return d; }
  toast(`${d.name} nasceu na Catedral${acc ? ' (acidente!)' : ''}.`, acc ? 'info' : 'ok'); saveState(); refresh(); return d;
}
// mutação do acidente 4–5: mesma tela de escolhas da subida de nível
function renderFuseMut() {
  const z = UI.fm, d = findDemon(z?.id); if (!d) return; const ok = z.muts.every(m => mutReady(m, d));
  openModal(`<h2>ACIDENTE DE FUSÃO · ${esc(d.name)}</h2><p class="small dim">O demônio saiu com uma mutação.</p>${z.muts.map((m, i) => mutHTML(d, m, 'fm', i)).join('')}
    <hr class="sep"><div class="row"><button class="btn big grn" data-act="fm-ok" ${ok ? '' : 'disabled'}>APLICAR</button>${ok ? '' : '<span class="tiny dim">Faça as escolhas acima.</span>'}</div>`);
}
MUT_RENDER.fm = () => renderFuseMut();
ACT['fu-mut'] = el => { const d = findDemon(el.dataset.arg); if (!d) return; UI.fm = { id: d.id, muts: [mutRoll(d)] }; renderFuseMut(); };
ACT['fm-ok'] = () => {
  const z = UI.fm, d = findDemon(z.id); if (!d || !z.muts.every(m => mutReady(m, d))) return;
  const txt = z.muts.map(m => `${m.r} (${mutApply(d, m)})`);
  d.history.push({ t: Date.now(), level: d.level, fusion: true, attrs: [], hp: 0, mp: 0, mut: z.muts.map(m => m.r), mutData: z.muts.map(m => ({ r: m.r, hp: m.hp, mp: m.mp, attrs: m.r === 2 ? m.attrs : undefined, aff: m.aff, skill: m.skillBase, from: m.fromName, to: m.toName })) });
  delete d.fusion.mutPending; UI.fm = null; closeModal(); logLine(`${L_nm(d.name)} saiu da fusão com a mutação ${esc(txt.join(' / '))}.`); saveState(); refresh();
};

// ── ÁREA DO MESTRE → FUSÃO: tabela por sub-raça, Elementais, receitas especiais e demônios de teste ──
function gmFuse() {
  const f = fuseDb(); const a = FUSE_SUBS.includes(UI.gmFuseA) ? UI.gmFuseA : FUSE_SUBS[0];
  const rows = FUSE_SUBS.filter(b => b !== a).map(b => { const k = fuseKey(a, b); const cur = fuseChart(a, b); const custom = f.chart?.[k] !== undefined;
    const n = cur ? compBySub(cur).length : 0;
    return `<tr><td class="nowrap">${esc(a)} + <b>${esc(b)}</b></td><td><select data-act-change="gf-cell" data-arg="${esc(k)}" aria-label="${esc(a)} + ${esc(b)}"><option value="">— não funde —</option>${FUSE_SUBS.map(s => opt(s, cur)).join('')}</select>
      ${custom ? `<span class="tag ye">EDITADO</span> <button class="btn ghost" data-act="gf-cell-reset" data-arg="${esc(k)}" title="Volta para ${esc(fuseDefault(a, b, FUSE_SUBS))}">padrão</button>` : ''}</td><td class="tiny ${n ? 'dim' : 'or'}">${cur ? (n ? n + ' no compêndio' : 'nenhum no compêndio') : ''}</td></tr>`; }).join('');
  const shifts = ELEMENTALS.map(e => `<label class="tiny">${esc(e.n)} <select data-act-change="gf-shift" data-arg="${esc(e.k)}|${esc(a)}">${[[1, '+1 (sobe)'], [-1, '−1 (desce)']].map(([v, t]) => opt(v, elemShift(e.k, a), t)).join('')}</select></label>`).join(' ');
  const names = S.compendium.slice().sort((x, y) => x.name.localeCompare(y.name)).map(d => d.name);
  const g = UI.gfr || (UI.gfr = { ingr: ['', '', '', '', ''], result: '' });
  const recipes = (f.recipes || []).map((r, i) => `<li class="row small">${(r.ingr || []).map(esc).join(' + ')} → <b class="pk">${esc(r.result)}</b><button class="btn ghost ico" data-act="gf-rec-del" data-arg="${i}" aria-label="Apagar receita">×</button></li>`).join('');
  const tests = S.compendium.filter(d => d.test).length;
  return `<div class="grid g2"><div class="win rivet"><h2>TABELA DE FUSÃO</h2><p class="small dim">Sub-raça + sub-raça → sub-raça do resultado. O padrão é original (a média das tendências luz/trevas, lei/caos e do degrau de poder); mude o que quiser. Mesma sub-raça vira Elemental.</p>
      <label class="f"><span>SUB-RAÇA</span><select data-act-change="gf-a">${FUSE_SUBS.map(s => opt(s, a)).join('')}</select></label>
      <h3 style="margin-top:8px">${esc(a).toUpperCase()} + ${esc(a).toUpperCase()} → <select data-act-change="gf-elem" data-arg="${esc(a)}">${ELEMENTALS.map(e => opt(e.k, elemOfSub(a), e.n)).join('')}</select></h3>
      <p class="small">Elemental + ${esc(a)}: ${shifts}</p>
      <div class="tscroll" style="max-height:520px"><table class="t"><tbody>${rows}</tbody></table></div>
      <div class="row" style="margin-top:6px"><button class="btn ghost" data-act="gf-reset">VOLTAR A TABELA TODA AO PADRÃO</button></div></div>
    <div><div class="win rivet"><h2>RECEITAS ESPECIAIS</h2><p class="small dim">Ingredientes fixos → resultado fixo. Valem antes de qualquer tabela. Quatro ou cinco demônios só fundem por receita.</p>
      ${recipes ? `<ul class="plain">${recipes}</ul>` : '<p class="mut small">Nenhuma receita.</p>'}
      <div class="row">${[0, 1, 2, 3, 4].map(i => `<select data-act-change="gf-rec-in" data-arg="${i}" aria-label="Ingrediente ${i + 1}"><option value="">${i < 2 ? '— ingrediente —' : '— (opcional) —'}</option>${names.map(n => opt(n, g.ingr[i])).join('')}</select>`).join('')}</div>
      <div class="row" style="margin-top:4px"><span class="small">→</span><select data-act-change="gf-rec-res" aria-label="Resultado"><option value="">— resultado —</option>${names.map(n => opt(n, g.result)).join('')}</select><button class="btn grn" data-act="gf-rec-add">+ RECEITA</button></div></div>
    ${gmTriple()}
    <div class="win rivet"><h2>DEMÔNIOS DE TESTE</h2><p class="small dim">${FUSE_TEST.length} demônios de mitologia (um ou dois por sub-raça e os 4 Elementais), com atributos, HP, afinidades e habilidades gerados pelas regras do sistema e preço na Catedral de 100 × nível. Servem para testar a fusão; apague quando tiver os seus.</p>
      <p class="small">No compêndio agora: <b class="ye">${tests}</b></p>
      <div class="row"><button class="btn grn" data-act="gf-test-add">ADICIONAR DEMÔNIOS DE TESTE</button>${tests ? '<button class="btn red" data-act="gf-test-del">APAGAR OS DE TESTE</button>' : ''}</div></div>
    <div class="win"><p class="small dim">O preço de cada demônio na Catedral e as habilidades únicas (que não passam por herança) ficam na ficha do registro, em GRIMÓRIO → COMPÊNDIO.</p></div></div></div>`;
}
// tabela da fusão tripla (3 × 3 de tendências)
function gmTriple() {
  const cell = (ld, lc) => `<td><select data-act-change="gf-tri" data-arg="${ld}|${lc}" aria-label="Tripla ${ld} ${lc}">
    <option value="">— não funde —</option>${FUSE_SUBS.map(s => opt(s, fuseTripleOf(ld, lc))).join('')}</select></td>`;
  const rows = TRIPLE_LD.slice().reverse().map(ld => `<tr><th>${ld}</th>${TRIPLE_LC.slice().reverse().map(lc => cell(ld, lc)).join('')}</tr>`).join('');
  return `<div class="win rivet"><h2>FUSÃO TRIPLA</h2><p class="small dim">Some a tendência dos três (Light/Law +1, Dark/Chaos −1; 2 ou mais
    vira o lado, senão Neutral). O cruzamento dá a sub-raça; o resultado é o primeiro dela com nível ≥ média.</p>
    <div class="tscroll"><table class="t"><thead><tr><th></th><th>Law</th><th>Neutral</th><th>Chaos</th></tr></thead><tbody>${rows}</tbody></table></div>
    <button class="btn ghost" data-act="gf-tri-reset">TRIPLA AO PADRÃO</button></div>`;
}
ACT['gf-tri'] = el => { if (!gfGuard()) return; fuseEditable().triple[el.dataset.arg] = el.value; saveState(); refresh(); };
ACT['gf-tri-reset'] = () => { if (!gfGuard()) return; fuseEditable().triple = {}; saveState(); refresh(); };
const gfGuard = () => { if (!isMaster()) { toast('Só o mestre edita a fusão.', 'bad'); return false; } return true; };
ACT['gf-a'] = el => { UI.gmFuseA = el.value; refresh(); };
ACT['gf-cell'] = el => { if (!gfGuard()) return; fuseEditable().chart[el.dataset.arg] = el.value; saveState(); refresh(); };
ACT['gf-cell-reset'] = el => { if (!gfGuard()) return; delete fuseEditable().chart[el.dataset.arg]; saveState(); refresh(); };
ACT['gf-reset'] = () => { if (!gfGuard()) return; askConfirm('Voltar a tabela de fusão inteira ao padrão? As células editadas se perdem.', 'VOLTAR', () => { fuseEditable().chart = {}; saveState(); refresh(); }); };
ACT['gf-elem'] = el => { if (!gfGuard()) return; fuseEditable().elem[el.dataset.arg] = el.value; saveState(); refresh(); };
ACT['gf-shift'] = el => { if (!gfGuard()) return; fuseEditable().shift[el.dataset.arg] = num(el.value); saveState(); refresh(); };
ACT['gf-rec-in'] = el => { (UI.gfr ||= { ingr: ['', '', '', '', ''], result: '' }).ingr[+el.dataset.arg] = el.value; };
ACT['gf-rec-res'] = el => { (UI.gfr ||= { ingr: ['', '', '', '', ''], result: '' }).result = el.value; };
ACT['gf-rec-add'] = () => {
  if (!gfGuard()) return; const g = UI.gfr || {}; const ingr = (g.ingr || []).filter(Boolean);
  if (ingr.length < 2 || !g.result) { toast('Escolha pelo menos dois ingredientes e o resultado.', 'info'); return; }
  fuseEditable().recipes.push({ ingr, result: g.result }); UI.gfr = null; saveState(); toast('Receita gravada.', 'ok'); refresh();
};
ACT['gf-rec-del'] = el => { if (!gfGuard()) return; fuseEditable().recipes.splice(+el.dataset.arg, 1); saveState(); refresh(); };
ACT['gf-test-add'] = () => { if (!gfGuard()) return; const n = fuseAddTests(); saveState(); toast(n ? `${n} demônios de teste no compêndio.` : 'Os demônios de teste já estão no compêndio.', 'ok'); refresh(); };
ACT['gf-test-del'] = () => {
  if (!gfGuard()) return; const n = S.compendium.filter(d => d.test).length;
  askConfirm(`Apagar os ${n} demônios de teste do compêndio? Os que já foram contratados continuam com os jogadores.`, 'APAGAR', () => { S.compendium = S.compendium.filter(d => !d.test); saveState(); refresh(); });
};

// ── demônios de teste (o mestre adiciona e tira): uma amostra por sub-raça e os 4 Elementais, gerados pelo gerador do mestre ──
const FUSE_TEST = [
  ['Puck', 'Fairy', 3], ['Brownie', 'Fairy', 8], ['Íncubo', 'Night', 6], ['Súcubo', 'Night', 12], ['Nekomata', 'Beast', 5], ['Cão de Fu', 'Beast', 11],
  ['Harpia', 'Avian', 7], ['Caladrius', 'Avian', 15], ['Peryton', 'Wilder', 6], ['Tengu', 'Yoma', 9], ['Hanuman', 'Genma', 17], ['Andras', 'Fallen', 10],
  ['Naga', 'Snake', 8], ['Ladon', 'Dragon', 22], ['Serpe', 'Drake', 13], ['Brígida', 'Megami', 20], ['Odin', 'Deity', 28], ['Bishamonten', 'Kishin', 24],
  ['Yuki-onna', 'Femme', 9], ['Troll', 'Brute', 6], ['Shuten-dōji', 'Touki', 21], ['Banshee', 'Haunt', 4], ['Bogle', 'Foul', 2], ['Tsuchigumo', 'Vermin', 12],
  ['Bennu', 'Avatar', 16], ['Ziz', 'Raptor', 19], ['Abaddon', 'Tyrant', 29], ['Hécate', 'Lady', 23], ['Asura', 'Fury', 27], ['Pazuzu', 'Vile', 18],
  ['Takemikazuchi', 'Amatsu', 25], ['Sphinx', 'Enigma', 14], ['Talos', 'Machine', 11], ['Sudama', 'Jirae', 3], ['Wendigo', 'Jaki', 10], ['Belial', 'Fiend', 26],
  ['Elemental Eólico', 'Element', 6], ['Elemental Ígneo', 'Element', 8], ['Elemental Glacial', 'Element', 10], ['Elemental Fulgurante', 'Element', 12]
];
function fuseAddTests() {
  let n = 0;
  FUSE_TEST.forEach(([name, sub, L]) => {
    if (S.compendium.some(d => fold(d.name) === fold(name))) return;
    const d = genDemon(name, L, raceGroupOf(sub), sub, 3 + rnd(2)); d.test = true; d.fusePrice = 100 * L;
    d.hp.max = d.hp.cur = Math.round(d.hp.max); d.mp.max = d.mp.cur = Math.round(d.mp.max);
    d.skills.forEach((s, i) => { s.learn = L + Math.max(0, i - 1); }); d.lvMax = Math.max(L, ...d.skills.map(s => num(s.learn)));
    const el = ELEMENTALS.find(e => e.n === name); if (el) { d.elemKey = el.k; d.aff[el.k].rel = 'Abs'; d.aff[el.k].v = Math.max(num(d.aff[el.k].v), 4); }
    d.notes = 'Demônio de TESTE da Catedral das Sombras (gerado pelo app). O mestre pode apagar todos em ÁREA DO MESTRE → FUSÃO.';
    S.compendium.push(d); n++;
  });
  hideDice(); return n;
}
