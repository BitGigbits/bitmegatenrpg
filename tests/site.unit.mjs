// Site (GitHub Pages): os dados do mestre entram no HTML e as fichas nunca vão para o site público.
//   node tests/site.unit.mjs
import fs from 'fs';
import os from 'os';
import path from 'path';
import vm from 'vm';
import { makeChecker } from './lib/app.mjs';
import { injectPack, readSitePack, readPackFile } from '../tools/site.mjs';

const { check, done } = makeChecker('COMP · site (Node)');
const SRC = '<html><script id="mt-pack">const MT_PACK = null;</script><p>resto</p></html>';
const pack = { id: 'p1', t: 1, db: {}, compendium: [{ name: 'Pixie', notes: 'a </script> b  ' }], masterHash: 'h' };

const html = injectPack(SRC, pack);
const code = html.match(/<script id="mt-pack">([\s\S]*?)<\/script>/)[1];
const ctx = {}; vm.runInNewContext(code + '; this.out = MT_PACK;', ctx);
check('o pacote entra no lugar do MT_PACK e o resto do HTML fica igual', ctx.out?.id === 'p1' && html.endsWith('<p>resto</p></html>'));
check('"</script>" e separadores de linha nos dados não quebram o HTML', !/a <\/script>/.test(code) && ctx.out.compendium[0].notes.startsWith('a </script> b'));

let threw = false; try { injectPack('<html></html>', pack); } catch { threw = true; }
check('HTML sem o lugar dos dados: erro claro em vez de publicar errado', threw);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-site-'));
const f = path.join(tmp, 'site-pacote.json');
fs.writeFileSync(f, JSON.stringify({ app: 'megaten-comp', site: true, pack: { ...pack, chars: [{ name: 'Ana' }], looseComps: [{}] } }));
const read = readSitePack(f);
check('dados do site: fichas e COMPs soltos são tirados mesmo se vierem no arquivo', !('chars' in read) && !('looseComps' in read) && read.id === 'p1');
fs.writeFileSync(f, JSON.stringify({ app: 'megaten-comp', v: 2, data: { chars: [] } }));
threw = false; try { readSitePack(f); } catch { threw = true; }
check('backup completo no lugar dos dados do site: recusa (traria as fichas)', threw);
fs.writeFileSync(f, JSON.stringify({ ...pack, chars: [{ name: 'Ana' }] }));
const bare = readPackFile(f);
check('publicar/pacote.json já pronto (como o publicar.mjs grava) também é aceito, sem fichas', bare.id === 'p1' && !('chars' in bare));
fs.writeFileSync(f, JSON.stringify({ app: 'megaten-comp', v: 2, data: { chars: [] } }));
threw = false; try { readPackFile(f); } catch { threw = true; }
check('pacote pronto: backup completo também é recusado', threw);
fs.rmSync(tmp, { recursive: true, force: true });

process.exitCode = done() ? 1 : 0;
