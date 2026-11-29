// Ricava logo.png (128×120) e icon.png (32×32) da un'immagine qualsiasi (PNG, JPG, SVG), centrata e senza ritagli.
// Uso: node strumenti/prepara_logo.js <immagine> <cartella dello studio>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [src, dest] = process.argv.slice(2); const ext = path.extname(src).slice(1).toLowerCase();
  const mime = { svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] || 'image/png';
  const url = `data:${mime};base64,${fs.readFileSync(src).toString('base64')}`;
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [f, w, h] of [['logo.png', 128, 120], ['icon.png', 32, 32]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<body style="margin:0;background:transparent"><img src="${url}" style="width:${w}px;height:${h}px;object-fit:contain;display:block"></body>`);
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(dest, f), omitBackground: true });
  }
  await b.close(); console.log('Creati logo.png e icon.png in', dest);
})();
