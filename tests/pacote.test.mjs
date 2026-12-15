// HTML dos jogadores: o mestre gera uma cópia do programa com os dados dentro; o jogador abre e já vê tudo.
//   node build.mjs && node tests/pacote.test.mjs
import fs from 'fs';
import os from 'os';
import path from 'path';
import { openApp } from './lib/app.mjs';

const OUT = path.join(os.tmpdir(), `megaten-jogadores-teste-${process.pid}.html`);

// ═══ 1) o mestre prepara os dados e gera o arquivo ═══
const m = await openApp('COMP · HTML dos jogadores (mestre)');
await m.ev(`(() => { S.settings.masterHash = MASTER_HASH_DEFAULT; sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT); S.settings.dice = 'off';
  const y = S.compendium.find(d => d.name === 'Yama'); y.fusePrice = 777; y.notes = 'nota do mestre';
  fuseEditable().chart[fuseKey('Beast', 'Fairy')] = 'Deity'; dbSkillsEditable()[0].desc = 'DESCRIÇÃO EDITADA PELO MESTRE';
  const c = newChar(); c.name = 'Heroína'; c.level = 3; S.chars.push(c); S.activeId = c.id; saveState(true); refresh(); return true; })()`);
m.check('o arquivo guardado ao abrir é o HTML inteiro, com o lugar dos dados', await m.ev(`PRISTINE_HTML.startsWith('<!DOCTYPE html>') && PRISTINE_HTML.includes(PACK_OPEN + 'const MT_PACK = null;') && PRISTINE_HTML.length > 1000000`));
m.check('a Área do Mestre tem o botão BAIXAR HTML DOS JOGADORES', await m.ev(`(() => { go('gm', 'pass'); return !!document.querySelector('#screen [data-act=pack-export]'); })()`));
const html = await m.ev(`packBuild(packData(true))`);
m.check('o HTML gerado tem os dados do mestre no lugar certo e só um pacote', !!html && html.includes('const MT_PACK = {') && !html.includes('const MT_PACK = null;') && html.split(`<script id="mt-pack">`).length === 2);
m.check('jogador não gera o arquivo', await m.ev(`(() => { sessionStorage.removeItem('mt-master'); let n = 0; const o = URL.createObjectURL; URL.createObjectURL = b => { n++; return o(b); }; ACT['pack-export'](); URL.createObjectURL = o; sessionStorage.setItem('mt-master', MASTER_HASH_DEFAULT); return n === 0; })()`));
fs.writeFileSync(OUT, html);
await m.finish();

// ═══ 2) o jogador abre o arquivo num navegador limpo ═══
const p = await openApp('COMP · HTML dos jogadores (jogador)', { file: OUT });
const { ev, check } = p;
check('os dados do mestre vieram: compêndio com preço e nota, fusão editada, habilidade editada', await ev(`(() => { const y = S.compendium.find(d => d.name === 'Yama');
  return y.fusePrice === 777 && y.notes === 'nota do mestre' && fuseChart('Beast', 'Fairy') === 'Deity' && dbSkills()[0].desc === 'DESCRIÇÃO EDITADA PELO MESTRE'; })()`));
check('a ficha do mestre veio, e o jogador não está no modo mestre', await ev(`S.chars.some(c => c.name === 'Heroína') && !isMaster()`));
check('a senha do mestre é a mesma do arquivo', await ev(`S.settings.masterHash === MASTER_HASH_DEFAULT`));
check('as imagens dos demônios aparecem', await ev(`!!demonImg(S.compendium.find(d => d.name === 'Cu Sith'))`));
// o jogador mexe na própria ficha e recarrega: nada se perde e o pacote não é aplicado de novo
await ev(`(() => { const c = S.chars.find(x => x.name === 'Heroína'); c.level = 4; saveState(true); return true; })()`);
await p.send('Page.reload'); await p.sleep(2500);
for (let i = 0; i < 40 && !(await ev(`typeof MT !== 'undefined' && !!MT.S`).catch(() => false)); i++) await p.sleep(200);
check('depois de recarregar, a ficha do jogador continua com o que ele mudou', await ev(`S.chars.find(x => x.name === 'Heroína').level === 4 && S.chars.filter(x => x.name === 'Heroína').length === 1`));
check('o HTML do jogador também pode virar outro HTML de jogadores (troca o pacote, não duplica)', await ev(`(() => { const h = packBuild(packData(false)); return !!h && h.split('<script id="mt-pack">').length === 2 && h.includes('const MT_PACK = {') && !/^\\{[^\\n]*?"chars":/.test(h.split('const MT_PACK = ')[1].slice(0, h.split('const MT_PACK = ')[1].indexOf('</' + 'script>'))); })()`));
check('telas sem NaN/undefined', await ev(`(() => { for (const [s, t] of [['status', ''], ['demons', 'comp'], ['demons', 'fuse'], ['book', '']]) { go(s, t); if (/\\bNaN\\b|undefined/.test(document.getElementById('screen').innerText)) return s; } return true; })()`) === true);
await p.finish();
fs.rmSync(OUT, { force: true });
