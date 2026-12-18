// UICOMP-22 evidence capture. Run against two served Storybook builds: a build with Boska on :6107
// (captured with the since-removed .private-fonts/ folder) and one without it on :6108. Usage: node capture-evidence.cjs <outDir>
/* global process, console, document, window, getComputedStyle */
const { chromium } = require('playwright');
const fs = require('fs');
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const OUT = process.argv[2];
const runs = [
  { base: 'http://localhost:6107', build: 'private' },
  {
    base: 'http://localhost:6108',
    build: 'ci',
    only: ['projects-arcanthology-brand-identity--overview'],
  },
];
const stories = {
  brand: 'projects-arcanthology-brand-identity--overview',
  'home-v4': 'projects-grim-glimmer-v4-home-homescreen--playground',
  'collection-home': 'projects-grim-glimmer-v3-app-settings--settings-screen',
  'settings-v4': 'projects-grim-glimmer-v4-settings-settings--playground',
  'game-v3': 'projects-grim-glimmer-v3-gameplay--game-screen',
};
(async () => {
  const browser = await chromium.launch();
  const results = [];
  for (const run of runs) {
    for (const [name, id] of Object.entries(stories)) {
      if (run.only && !run.only.includes(id)) continue;
      for (const width of [360, 390])
        for (const mode of ['light', 'dark']) {
          const ctx = await browser.newContext({
            viewport: { width, height: width === 360 ? 780 : 844 },
            deviceScaleFactor: 2,
          });
          const page = await ctx.newPage();
          const fontRequests = [],
            errors = [];
          page.on('requestfinished', async (r) => {
            if (/\.woff2(\?|$)/.test(r.url())) {
              const res = await r.response();
              fontRequests.push({
                url: r.url().replace(run.base, ''),
                status: res && res.status(),
              });
            }
          });
          page.on('requestfailed', (r) => {
            if (/\.woff2/.test(r.url()))
              fontRequests.push({
                url: r.url().replace(run.base, ''),
                failed: r.failure()?.errorText,
              });
          });
          page.on('pageerror', (e) => errors.push(String(e)));
          await page.goto(`${run.base}/iframe.html?id=${id}&viewMode=story&globals=mode:${mode}`, {
            waitUntil: 'networkidle',
          });
          if (name === 'collection-home') {
            for (const b of await page.getByRole('button', { name: 'Collection' }).all())
              await b.click();
          }
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(name === 'home-v4' ? 2500 : 600);
          const info = await page.evaluate(() => {
            const faces = [...document.fonts]
              .filter((f) => f.status === 'loaded')
              .map((f) => `${f.family.replace(/["']/g, '')} ${f.weight}`);
            const pick = (sel) => {
              const n = document.querySelector(sel);
              if (!n) return null;
              const cs = getComputedStyle(n);
              return {
                text: n.textContent.trim().slice(0, 40),
                fontFamily: cs.fontFamily,
                fontWeight: cs.fontWeight,
              };
            };
            const marks = [...document.querySelectorAll('.nl-grim-glimmer-wordmark')].map((m) => {
              const r = m.querySelector('svg').getBoundingClientRect();
              const vb = m.querySelector('svg').getAttribute('viewBox').split(' ').map(Number);
              return {
                label: m.getAttribute('aria-label'),
                width: +r.width.toFixed(1),
                height: +r.height.toFixed(1),
                aspectRendered: +(r.width / r.height).toFixed(3),
                aspectSource: +(vb[2] / vb[3]).toFixed(3),
                color: getComputedStyle(m).color,
              };
            });
            const statuses = [...document.querySelectorAll('[data-font-status]')].map(
              (n) => n.dataset.fontStatus,
            );
            return {
              faces: [...new Set(faces)],
              heading: pick('h1, .nl-grim-glimmer-heading, .nl-grim-glimmer-puzzle-title'),
              body: pick('p, button'),
              marks,
              statuses,
              overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
              oldName: /grim\s*(&|and)\s*glimmer/i.test(
                document.body.innerText +
                  [...document.querySelectorAll('[aria-label]')]
                    .map((n) => n.getAttribute('aria-label'))
                    .join(' '),
              ),
            };
          });
          await page.addScriptTag({ content: axeSrc });
          const axe = await page.evaluate(async () => {
            const r = await window.axe.run(
              document.querySelector('#storybook-root') || document.body,
              { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
            );
            return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
          });
          const file = `${run.build}-${name}-${width}-${mode}.png`;
          await page.screenshot({
            path: `${OUT}/${file}`,
            fullPage: name === 'game-v3' || name === 'collection-home',
          });
          results.push({
            build: run.build,
            story: id,
            width,
            mode,
            screenshot: file,
            ...info,
            fontRequests,
            axe,
            errors,
          });
          await ctx.close();
        }
    }
  }
  fs.writeFileSync(`${OUT}/browser-results.json`, JSON.stringify(results, null, 2));
  for (const r of results)
    console.log(
      r.build,
      r.story.split('--')[0].replace('projects-', ''),
      r.width,
      r.mode,
      '| faces:',
      r.faces.join(', '),
      '| boska:',
      r.statuses.join('/') || '-',
      '| overflow:',
      r.overflowX,
      '| axe:',
      r.axe.map((a) => `${a.id}(${a.impact})x${a.nodes}`).join(',') || 'none',
      '| old:',
      r.oldName,
      '| err:',
      r.errors.length,
      '| marks:',
      r.marks.map((m) => `${m.width}x${m.height} ${m.aspectRendered}/${m.aspectSource}`).join(';'),
    );
  await browser.close();
})();
