// ═══ NPCs DO MESTRE: fichas marcadas como NPC saem da lista de personagens e ficam na ÁREA DO MESTRE → NPCs ═══
const isNpc = c => !!c?.npc;
const playerChars = () => S.chars.filter(c => !isNpc(c));
const npcChars = () => S.chars.filter(isNpc);
function gmNpcs() {
  const L = npcChars(); const pcs = playerChars();
  const row = c => `<li class="sel-item ${c.id === S.activeId ? 'on' : ''}"><span class="px" style="font-size:11px">${esc(c.name)}</span>
    <span class="dim tiny">Nv ${c.level} · ${esc(c.lineage)} · ${esc(c.archetype)}${genRoleOf(c) ? ' · ' + esc(genRoleOf(c).n) : ''}</span>
      <span class="grow"></span>
    <button class="btn" data-act="npc-open" data-arg="${esc(c.id)}">FICHA</button>
      <button class="btn grn" data-act="npc-fight" data-arg="${esc(c.id)}" data-side="ally" title="Entra no combate do lado do grupo">🛡 ALIADO</button>
      <button class="btn red" data-act="npc-fight" data-arg="${esc(c.id)}" data-side="foe">⚔ INIMIGO</button>
    <button class="btn ghost" data-act="npc-unset" data-arg="${esc(c.id)}" title="Volta para a lista de personagens">→ PERSONAGEM</button>
    <button class="btn ghost ico" data-act="npc-del" data-arg="${esc(c.id)}" aria-label="Apagar ${esc(c.name)}">×</button></li>`;
  return `<div class="grid g2"><div class="win rivet"><div class="row sb"><h2 style="margin:0">NPCs · ${L.length}</h2>
      <span class="row"><button class="btn grn" data-act="npc-gen">🎲 GERAR NPC</button>
        <button class="btn ghost" data-act="npc-blank">+ FICHA EM BRANCO</button></span></div>
      <p class="tiny dim">Fichas de NPC não aparecem na lista de personagens nem no seletor do topo (só quando estão abertas).</p>
      ${L.length ? `<ul class="menu-list">${L.map(row).join('')}</ul>` : '<p class="mut small">Nenhum NPC. Gere um ou mova uma ficha para cá.</p>'}</div>
    <div class="win rivet"><h2>MOVER PARA NPCs</h2>${pcs.length ? `<div class="row">
      <select id="npc-move" aria-label="Personagem">${pcs.map(c => opt(c.id, '', `${c.name} · Nv ${c.level}`)).join('')}</select>
      <button class="btn" data-act="npc-set">VIRA NPC</button></div>` : '<p class="mut small">Nenhum personagem de jogador.</p>'}</div></div>`;
}
const npcById = id => S.chars.find(c => c.id === id && isNpc(c));
ACT['npc-open'] = el => { const c = npcById(el.dataset.arg); if (!c) return; S.activeId = c.id; saveState(); go('status'); };
ACT['npc-fight'] = el => {
  const c = npcById(el.dataset.arg); if (!c || !isMaster()) return; const side = el.dataset.side === 'ally' ? 'ally' : 'foe';
  if (cmbAddNpc(c.id, side)) toast(`${c.name} entrou no combate como ${side === 'foe' ? 'inimigo' : 'aliado'}.`, 'ok'); refresh();
};
ACT['npc-unset'] = el => { const c = npcById(el.dataset.arg); if (!c || !isMaster()) return; c.npc = false; saveState(); refresh(); };
ACT['npc-set'] = () => { if (!isMaster()) return; const c = S.chars.find(x => x.id === document.getElementById('npc-move')?.value); if (!c) return;
  c.npc = true; saveState(); refresh(); };
ACT['npc-del'] = el => {
  const c = npcById(el.dataset.arg); if (!c || !isMaster()) return;
  askConfirm(`Apagar o NPC ${c.name}?`, 'APAGAR', () => {
    S.chars = S.chars.filter(x => x !== c); if (S.activeId === c.id) S.activeId = playerChars()[0]?.id || null; saveState(true); refresh(); });
};
ACT['npc-gen'] = () => { const p = genOpts(); p.npc = true; UI.genC = null; go('gerador'); };
ACT['npc-blank'] = () => {
  if (!isMaster()) return; const c = newChar(); c.name = 'NPC'; c.npc = true; S.chars.push(c); S.activeId = c.id; saveState(); go('status');
};
