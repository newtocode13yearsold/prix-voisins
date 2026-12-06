// Prend des captures de vraies pages de BWR (accueil, chasse, Top 10, planificateur)
// pour les pubs de l'encart BWR : img/bwr/page-*.jpg.
//
//   node scripts/build-bwr-shots.mjs            (toutes)
//   node scripts/build-bwr-shots.mjs accueil    (une seule)
//
// Utilise Playwright et sharp installés dans le projet BWR voisin
// (../bwr-project/node_modules). La visite n'est pas comptée dans les
// statistiques de BWR (bwr_notrack).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const bwr = createRequire(path.join(here, '..', '..', 'bwr-project', 'package.json'));
const { chromium } = bwr('playwright');
const sharp = bwr('sharp');

const base = 'https://bwrmaps.com';
// Même forme que les autres images de l'encart (640 × 442).
const W = 1280, H = 884;

const SHOTS = {
  accueil: { url: '/' },
  // La carte des lots fermés, un jour de chasse (le haut de page porte la date du jour).
  chasse: {
    url: '/chasse',
    before: () => {
      // Le premier jour de chasse à venir (le bouton « Aujourd'hui » est le premier).
      const day = Array.prototype.find.call(document.querySelectorAll('.chasse-day'),
        (b) => /\d+\s+lots?/.test(b.textContent) && !/Aujourd/.test(b.textContent));
      if (day) day.click();
      const h = Array.prototype.find.call(document.querySelectorAll('h2'), (x) => /carte des lots/i.test(x.textContent));
      if (h) window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 70);
    }
  },
  // La liste et la carte des balades, sans la photo du haut (photo Wikimedia, créditée sur la page).
  top10: {
    url: '/randonnees',
    before: () => {
      const h = Array.prototype.find.call(document.querySelectorAll('h2'), (x) => /10 balades/i.test(x.textContent));
      if (h) window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 70);
    }
  },
  planif: { url: '/map?plan=1&mode=loop', wait: 6000 }
};

const only = process.argv[2];
const browser = await chromium.launch();
for (const [name, shot] of Object.entries(SHOTS)) {
  if (only && only !== name) continue;
  const page = await browser.newPage({ viewport: { width: W, height: H }, colorScheme: 'light' });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('bwr_notrack', '1');        // pas compté dans les visites
      localStorage.setItem('bwr_install_visits', '0'); // pas de « Installer BWR »
    } catch (e) { /* rien */ }
  });
  await page.goto(base + shot.url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(shot.wait || 3500);
  if (shot.before) { await page.evaluate(shot.before); await page.waitForTimeout(2500); }
  const png = await page.screenshot();
  await page.close();
  const out = path.join(here, '..', 'img', 'bwr', `page-${name}.jpg`);
  const info = await sharp(png).resize(960).jpeg({ quality: 74, mozjpeg: true }).toFile(out);
  console.log('Capture', name, Math.round(info.size / 1024) + ' Ko');
}
await browser.close();
