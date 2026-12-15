// Fundos de luta do mestre: aba FUNDOS DE LUTA, arquivo reduzido e link, lista de ambientes, cenário e pacote do site.
//   node build.mjs && node tests/fundos.test.mjs
import { openApp } from './lib/app.mjs';

const app = await openApp('COMP · fundos de luta');
const { ev, check, sleep } = app;
for (let i = 0; i < 30 && await ev(`!!document.getElementById('boot')`); i++) await sleep(150);
const master = on => ev(`(() => { ${on ? "sessionStorage.setItem('mt-master', S.settings.masterHash)" : "sessionStorage.removeItem('mt-master')"}; return true; })()`);
await ev(`(() => { const c = newChar(); c.name = 'Luta'; S.chars.push(c); S.activeId = c.id; S.combat = null;
  cmbAdd({ kind: 'char', ref: c.id, side: 'ally' });
  cmbAdd({ kind: 'npc', side: 'foe', name: 'Zumbi', level: 3, hp: { cur: 20, max: 20 }, mp: { cur: 0, max: 0 }, esq: 25, def: 22,
    attrs: blankAttrs(10), aff: blankAff(), skills: [] }); return true; })()`);

await master(false);
check('jogador não adiciona fundo', await ev(`(() => { const n = bgList().length; document.body.insertAdjacentHTML('beforeend', '<input id="gb-url" value="https://x.org/a.png">');
  ACT['gb-url'](); document.getElementById('gb-url').remove(); return bgList().length === n; })()`));

await master(true);
check('mestre: arquivo grande vira WebP de até 1280×720', await ev(`new Promise(res => { const cv = document.createElement('canvas'); cv.width = 2560; cv.height = 1440;
  const g = cv.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 2560, 1440); g.fillStyle = '#39f'; g.fillRect(0, 720, 2560, 720);
  cv.toBlob(b => { go('gm', 'bg'); document.getElementById('gb-name').value = 'Ruas vermelhas';
    ACT['gb-file']({ files: [new File([b], 'a.png', { type: 'image/png' })], value: '' });
    const t = setInterval(() => { const f = bgList().find(x => x.name === 'Ruas vermelhas'); if (!f) return; clearInterval(t);
      const im = new Image(); im.onload = () => res(f.img.startsWith('data:image/') && im.width === 1280 && im.height === 720); im.src = f.img; }, 50); }); })`));
check('link bom entra; link com aspas ou sem https é recusado', await ev(`(() => { const n = bgList().length; const set = v => { document.getElementById('gb-url').value = v; ACT['gb-url'](); };
  set('javascript:alert(1)'); set('https://x.org/a.png") ; background:red'); const bad = bgList().length === n;
  document.getElementById('gb-name').value = 'Metrô real'; set('https://x.org/metro.jpg'); return bad && bgList().length === n + 1; })()`));
check('a aba do mestre mostra a prévia de cada fundo', await ev(`(() => { go('gm', 'bg'); return document.querySelectorAll('.bgm-it .bgm-pv').length === 2
  && document.querySelector('.bgm-pv').getAttribute('style').includes('url(data:image/'); })()`));

await master(false);
check('lista de ambientes do LUTAR tem "Do mestre" com os fundos', await ev(`(() => { UI.sub.sim = 'lutar'; go('sim');
  const g = document.querySelector('[data-act-change=bt-env] optgroup'); return !!g && g.label === 'Do mestre' && g.querySelectorAll('option').length === 2; })()`));
check('escolher o fundo troca o cenário e fica salvo no combate', await ev(`(() => { const b = bgList()[0]; ACT['bt-env']({ value: 'bg:' + b.id });
  const sc = document.querySelector('.bt-scene'); return cmbState().env === 'bg:' + b.id && sc.classList.contains('env-custom')
    && sc.getAttribute('style').includes('url(data:image/') && getComputedStyle(sc.querySelector('.bt-floor')).display === 'none'; })()`));
check('os fundos vão no pacote do site', await ev(`packData().db.battleBg?.length === 2`));

await master(true);
check('apagar o fundo em uso volta para a Cidade', await ev(`(() => { go('gm', 'bg'); ACT['gb-del']({ dataset: { arg: '0' } });
  document.querySelector('#modal-root [data-act=confirm-yes]').click(); UI.sub.sim = 'lutar'; go('sim');
  return bgList().length === 1 && document.querySelector('.bt-scene').classList.contains('env-cidade'); })()`));
await app.finish();
