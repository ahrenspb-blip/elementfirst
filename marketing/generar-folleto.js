const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
 const p = await b.newPage(); await p.goto('file://' + __dirname + '/folleto.html'); await p.waitForLoadState('networkidle'); await p.evaluate(() => document.fonts.ready);
 const h = await p.evaluate(() => [document.querySelector('.cab').offsetHeight + document.querySelector('main').offsetHeight + document.querySelector('.pie').offsetHeight, document.body.clientHeight]); console.log('alto', h);
 await p.pdf({ path: require('path').join(__dirname, '..', 'landing', 'apb-erp-folleto.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
 
 await b.close(); })();
