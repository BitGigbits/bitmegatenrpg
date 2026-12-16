// ═══ ATAQUE BÁSICO: registrado na ficha e puxado para o combate ═══
// Personagem/NPC: as armas equipadas (dano e acerto da arma) + desarmado (1d4 + FOR + Impacto, ou o dado das vantagens Pugilista).
// Demônio: d.atk = { f: fórmula, el: "Impacto + Fogo" }; sem registro, vem da característica "Ataque" do livro
// ("1d4 + FOR + Impacto de dano de Impacto + Fogo"); sem nada, o desarmado. Mais de um elemento: o dano é dividido em partes iguais.
const ATK_DEFAULT = '1d4 + FOR + Impacto';
// "Impacto + Fogo" → ['Impacto', 'Fogo']
const atkEls = s => String(s || '').split(/\s*(?:\+|,|\be\b)\s*/).map(x => canonAff(x.trim())).filter(Boolean);
// característica "Ataque: 1d4 + FOR + Impacto de dano de Impacto + Fogo."
function atkFromTraits(d) {
  const t = (d.traits || []).find(x => /^ataque\b/i.test(x.n || '')); if (!t) return null;
  const m = /^(.+?)\s+de dano de\s+(.+?)\.?\s*$/i.exec(String(t.d || '').trim());
  return m ? { f: m[1].trim(), el: atkEls(m[2]).join(' + ') } : null;
}
// registro do demônio (cria a partir da característica na primeira vez)
function demonAtk(d) {
  if (!d.atk || typeof d.atk !== 'object') d.atk = atkFromTraits(d) || { f: '', el: '' };
  return d.atk;
}
// desarmado do personagem: as vantagens Pugilista trocam o dado e somam dados com o nível
const PUGIL = [['Mestre Pugilista', 8, [3, 6, 10, 14, 20, 25, 30]], ['Batedor Pugilista', 6, [4, 8, 12, 16, 23, 27]]];
function unarmedF(c) {
  const v = PUGIL.find(([n]) => (c.vantagens || []).some(x => fold(x).startsWith(fold(n)))); if (!v) return ATK_DEFAULT;
  const n = 1 + v[2].filter(l => num(c.level) >= l).length; return `${n}d${v[1]} + FOR + Impacto`;
}
// lista dos ataques básicos de uma entrada do combate: [{ name, f, els, hit }]
function basicAttacks(x) {
  const o = cmbSrc(x) || x;
  if (x.kind === 'char') {
    const arms = (o.equip || []).filter(e => e.equipped && e.dmg)
      .map(e => ({ name: e.n, f: e.dmg, els: skillDamageEls('', e.dmg, DAMAGE_ELS), hit: weaponHitAttr(e) }));
    return [...arms, { name: 'Desarmado (soco/chute)', f: unarmedF(o), els: ['Impacto'], hit: 'FOR' }];
  }
  const a = o.traits || o.atk ? demonAtk(o) : null; const f = a?.f || x.atk?.f || ATK_DEFAULT;
  const els = atkEls(a?.el || x.atk?.el); return [{ name: 'Ataque', f, els: els.length ? els : skillDamageEls('', f, DAMAGE_ELS), hit: 'FOR' }];
}
// a "skill" que o combate usa para o ataque k (formula digitada no campo troca a fórmula)
function basicSkill(x, k, typed = '') {
  const a = basicAttacks(x)[k] || basicAttacks(x)[0]; const f = typed && typed !== a.f ? typed : a.f;
  const els = typed && typed !== a.f ? skillDamageEls('', f, DAMAGE_ELS) : a.els;
  return { name: a.name === 'Ataque' ? 'Ataque básico' : a.name, category: 'Física', element: els[0] || 'Impacto', els: els.length ? els : ['Impacto'],
    formula: f, desc: `acerto com ${a.hit}`, mp: '', basic: true, hit: a.hit };
}
// opções do campo HABILIDADE na janela de ação: -1, -2… = os ataques básicos
const basicOptions = x => basicAttacks(x).map((a, k) => opt(-1 - k, '', `⚔ ${a.name} (${a.f}${a.els.length > 1 ? ' · ' + a.els.join(' + ') : ''})`)).join('');
// ficha do demônio: campo do ataque (o mestre, ou o dono numa ficha em branco)
function demonAtkHTML(d, edit) {
  const a = demonAtk(d);
  if (!edit) return `<p class="small"><b class="lg">Ataque básico</b>: ${esc(a.f || ATK_DEFAULT)} de dano de ${esc(a.el || 'Impacto')}</p>`;
  return `<div class="row trait atkrow"><b class="lg small">ATAQUE BÁSICO</b>
    <input type="text" class="w160 grow1" data-bind="atk.f" value="${esc(a.f)}" placeholder="${ATK_DEFAULT}" aria-label="Fórmula do ataque básico">
    <span class="small dim">de dano de</span><input type="text" class="w160" data-bind="atk.el" value="${esc(a.el)}" placeholder="Impacto + Fogo"
      aria-label="Elementos do ataque básico" title="Um ou mais elementos separados por +. Com mais de um, o dano é dividido em partes iguais."></div>`;
}
