const { chromium } = require('playwright');
const fs = require('fs'); const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const pag of ['inicio', 'terminos', 'privacidad']) for (const [w, h, t0] of [[390, 844, 'm'], [1440, 900, 'd']]) { const t = pag === 'inicio' ? t0 : pag + '-' + t0;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: t === 'm', hasTouch: t === 'm' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/insights/.test(m.text()) && errs.push(m.text().slice(0, 120)));
    await p.goto(`http://localhost:8960/${pag}.html`); await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); }); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${out}/${t}-landing.png`, fullPage: true });
    await p.addScriptTag({ content: AXE });
    const ax = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(v => v.id + ':' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map(n => n.target[0] + ' ' + (n.failureSummary || '').split('\n')[1]).join(' | ')));
    const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const peq = await p.evaluate(() => [...document.querySelectorAll('a,button,summary')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 40) && !e.classList.contains('sr') && !(e.tagName === 'A' && e.closest('main p, main li')) && getComputedStyle(e).display !== 'none'; }).map(e => e.textContent.trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)));
    const errs2 = errs.filter(e => !/fonts\.googleapis|404/.test(e)); console.log(t, 'axe', ax, 'desborde', d, 'pequeños', peq, 'errores', errs2); if (ax.length || d > 0 || peq.length || errs2.length) process.exitCode = 1;
    await ctx.close();
  }
  await b.close();
})();
