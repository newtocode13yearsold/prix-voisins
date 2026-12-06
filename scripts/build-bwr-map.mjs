// Dessine une vraie image de la carte BWR (les chemins notés, sur la carte IGN)
// pour l'encart BWR : img/bwr/carte.jpg.
//
//   node scripts/build-bwr-map.mjs 14 49.345 2.96      (image actuelle : Pierrefonds, zoom 14)
//   node scripts/build-bwr-map.mjs [zoom] [lat] [lng] [sortie]
//
// Utilise Playwright et sharp installés dans le projet BWR voisin
// (../bwr-project/node_modules), et les chemins + tuiles de https://bwrmaps.com.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const bwr = createRequire(path.join(here, '..', '..', 'bwr-project', 'package.json'));
const { chromium } = bwr('playwright');
const sharp = bwr('sharp');

const base = 'https://bwrmaps.com';
const zoom = Number(process.argv[2] || 14);
const center = process.argv[4] ? [Number(process.argv[3]), Number(process.argv[4])] : null;
const out = process.argv[5] || path.join(here, '..', 'img', 'bwr', 'carte.jpg');
const W = 640, H = 442;

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/lib/leaflet.css">
<style>html,body{margin:0}#m{width:${W}px;height:${H}px}.leaflet-control-container{display:none}</style>
</head><body><div id="m"></div>
<script src="/lib/leaflet.js"></script>
<script src="/js/config.js"></script>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 });
await page.goto(base + '/robots.txt');
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(async ({ zoom, center }) => {
  /* global L, colorForPath, MAP_CENTER */
  const map = L.map('m', { zoomControl: false, attributionControl: false }).setView(center || MAP_CENTER, zoom);
  L.tileLayer('/tiles/ign/{z}/{x}/{y}.png', { maxNativeZoom: 17, maxZoom: 17 }).addTo(map);
  const paths = await fetch('/api/paths').then((r) => r.json());
  // Un peu plus épais quand on voit plus large, pour que les couleurs se lisent.
  const weight = zoom <= 14 ? 2.6 : 2.2;
  paths.forEach((p) => {
    const c = p.coordinates;
    if (!c || c.length < 2) return;
    L.polyline(c, { color: colorForPath(p), weight, opacity: 0.95, lineJoin: 'round' }).addTo(map);
  });
}, { zoom, center });
await page.waitForLoadState('networkidle');
await page.waitForTimeout(2000); // dernières tuiles
const png = await (await page.$('#m')).screenshot();
await browser.close();
const info = await sharp(png).jpeg({ quality: 74, mozjpeg: true }).toFile(out);
console.log('Image enregistrée', out, Math.round(info.size / 1024) + ' Ko');
