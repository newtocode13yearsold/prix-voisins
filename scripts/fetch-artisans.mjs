// Récupère les artisans installés à moins de RADIUS_KM des communes du site,
// dans le registre officiel des entreprises (INSEE Sirene, via
// recherche-entreprises.api.gouv.fr — données ouvertes, Licence Ouverte
// Etalab), et écrit js/artisans.js.
//
//   node scripts/fetch-artisans.mjs
//
// Les positions sont celles du CENTRE de chaque commune (geo.api.gouv.fr),
// jamais l'adresse de l'entreprise : pour un artisan seul, c'est souvent son
// domicile. On garde seulement : nom, métier, commune, SIREN, année de
// création, label RGE. Jamais le nom ou l'âge du dirigeant. On écarte les
// entreprises qui refusent la diffusion commerciale de leurs données ou dont
// la diffusion est partielle.

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Les communes proposées dans la recherche du site (code INSEE).
// Le nom affiché vient de geo.api.gouv.fr et doit être celui de TOWNS dans js/data.js.
const SITE_TOWNS = ['60025', '60151', '60159', '60176', '60188', '60338', '60382',
  '60430', '60491', '60579', '60636', '60647', '60665', '60667', '60674'];

// On va chercher les artisans jusqu'à cette distance de chaque commune du site.
const RADIUS_KM = 20;
// Départements qui touchent la zone (Oise, Aisne, Seine-et-Marne, Val-d'Oise, Somme).
const DEPARTEMENTS = ['60', '02', '77', '95', '80'];

// Code d'activité (NAF) → métier du site.
const NAF = {
  '02.40Z': 'elagage',     // services de soutien à l'exploitation forestière
  '81.30Z': 'jardin',      // services d'aménagement paysager
  '43.91A': 'toiture',     // charpente
  '43.91B': 'toiture',     // couverture
  '43.22A': 'plomberie',   // installation d'eau et de gaz
  '43.22B': 'chaudiere',   // chauffage, climatisation
  '43.21A': 'electricite', // installation électrique
  '43.34Z': 'peinture',    // peinture et vitrerie
  '43.32A': 'fenetres',    // menuiserie bois et PVC
  '43.99C': 'maconnerie'   // maçonnerie générale
};

// Mots-clés cherchés en plus des codes (ces métiers n'ont pas de code à eux).
const KEYWORDS = ['elagage', 'elagueur', 'ramonage', 'demoussage'];

// Un nom qui dit clairement le métier l'emporte sur le code (un paysagiste
// "XYZ Élagage" est d'abord un élagueur pour un habitant). Le mot doit
// commencer là : sinon "carrelage" serait pris pour "élagage".
const NAME_HINTS = [
  [/(^|[^A-ZÀ-Ý])[EÉ]LAG|ABATTAGE|ARBORI|ARBOR'|GRIMP/i, 'elagage'],
  [/RAMON/i, 'ramonage'],
  [/D[EÉ]MOUSS/i, 'demoussage']
];

// Ce ne sont pas des artisans : propriétaires de bois, successions, sociétés
// civiles, agences web qui se font passer pour un artisan…
const NOT_ARTISAN = /GROUPEMENT|GRUUPEMENT|SYLVICULTURE|\bGF\b|\bGFA\b|\bSCI\b|HOLDING|FONCI[EÈ]R|SITE INTERNET|^SUCCESSION/i;

const API = 'https://recherche-entreprises.api.gouv.fr/search';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.status === 429 || res.status >= 500) { await sleep(1500 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status} pour ${url}`);
    return res.json();
  }
  throw new Error(`Trop de refus pour ${url}`);
}

function km(a, b) {
  const R = 6371;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function titleCase(s) {
  return String(s).toLowerCase()
    .replace(/(^|[\s'’\-(/])([a-zà-ÿ])/g, (m, sep, c) => sep + c.toUpperCase())
    .replace(/\b(Sarl|Sas|Sasu|Eurl|Sa|Snc)\b/g, (m) => m.toUpperCase());
}

function displayName(r, etab) {
  const enseigne = (etab && etab.liste_enseignes && etab.liste_enseignes[0]) ||
    (etab && etab.nom_commercial) || '';
  const base = r.nom_raison_sociale || r.nom_complet || '';
  // Le nom complet contient parfois déjà l'enseigne entre parenthèses.
  const raw = enseigne && base.toUpperCase().indexOf(enseigne.toUpperCase()) < 0
    ? `${enseigne} (${base})`
    : (r.nom_complet || base);
  return titleCase(raw.replace(/\s+/g, ' ').trim())
    .replace(/^(.+) \((.+)\)$/, (m, a, b) => (a.toLowerCase() === b.toLowerCase() ? a : m));
}

// ---------- 1. Les communes de la zone ----------
const communes = {}; // code → { name, at:[lat, lon] }
for (const dep of DEPARTEMENTS) {
  const list = await getJson(`https://geo.api.gouv.fr/departements/${dep}/communes?fields=nom,code,centre`);
  for (const c of list) {
    if (c.centre) communes[c.code] = { name: c.nom, at: [c.centre.coordinates[1], c.centre.coordinates[0]] };
  }
}
const site = SITE_TOWNS.map((code) => {
  if (!communes[code]) throw new Error(`Commune du site introuvable : ${code}`);
  return code;
});
const area = Object.keys(communes).filter((code) =>
  site.some((s) => km(communes[s].at, communes[code].at) <= RADIUS_KM));
const inArea = new Set(area);
console.log(`${area.length} communes à moins de ${RADIUS_KM} km des ${site.length} communes du site`);

// ---------- 2. Les artisans ----------
const found = new Map(); // clé siren+commune

function keep(r, code, trade) {
  if (r.statut_diffusion !== 'O' || r.opposition_diffusion_commerciale) return;
  const etabs = (r.matching_etablissements || []).filter((e) =>
    e.etat_administratif === 'A' && (code ? e.commune === code : inArea.has(e.commune)));
  for (const etab of etabs) {
    const name = displayName(r, etab);
    if (NOT_ARTISAN.test(name)) continue;
    let t = trade || NAF[etab.activite_principale] || NAF[r.activite_principale] || null;
    for (const [re, hint] of NAME_HINTS) if (re.test(name)) { t = hint; break; }
    if (!t) continue; // trouvé par mot-clé, mais le nom ne dit pas le métier
    const key = `${r.siren}|${etab.commune}`;
    if (found.has(key)) continue;
    found.set(key, {
      name,
      trade: t,
      code: etab.commune,
      siren: r.siren,
      since: (etab.date_creation || r.date_creation || '').slice(0, 4) || null,
      rge: !!(etab.liste_rge && etab.liste_rge.length),
      staff: r.caractere_employeur === 'O' || etab.caractere_employeur === 'O'
    });
  }
}

async function search(query, code, trade) {
  let page = 1;
  let pages = 1;
  do {
    const data = await getJson(`${API}?${query}&etat_administratif=A&per_page=25&page=${page}`);
    pages = Math.min(data.total_pages || 1, 40);
    for (const r of data.results || []) keep(r, code, trade);
    page++;
    await sleep(160); // l'API accepte 7 appels par seconde
  } while (page <= pages);
}

const nafList = Object.keys(NAF).join(',');
let done = 0;
for (const code of area) {
  await search(`activite_principale=${nafList}&code_commune=${code}`, code, null);
  if (++done % 25 === 0) console.log(`  ${done}/${area.length} communes…`);
}
for (const word of KEYWORDS) {
  await search(`q=${encodeURIComponent(word)}&departement=${DEPARTEMENTS.join(',')}`, null, null);
  console.log(`  mot-clé « ${word} » ✓`);
}

// ---------- 3. Écrire js/artisans.js ----------
const list = [...found.values()].sort((a, b) =>
  communes[a.code].name.localeCompare(communes[b.code].name, 'fr') ||
  a.trade.localeCompare(b.trade) || a.name.localeCompare(b.name, 'fr'));

// Seulement les communes utiles : celles du site + celles qui ont des artisans.
const usedCodes = new Set(site.concat(list.map((a) => a.code)));
const places = {};
for (const code of usedCodes) {
  const c = communes[code];
  places[code] = [c.name, Math.round(c.at[0] * 1e4) / 1e4, Math.round(c.at[1] * 1e4) / 1e4];
}

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'js', 'artisans.js');
const today = new Date().toISOString().slice(0, 10);
await writeFile(out,
  `/* Généré par scripts/fetch-artisans.mjs le ${today} — ne pas modifier à la main.\n` +
  ` * Source : INSEE, base Sirene, via recherche-entreprises.api.gouv.fr (Licence Ouverte Etalab).\n` +
  ` * PLACES : code INSEE → [nom, latitude, longitude] du CENTRE de la commune (geo.api.gouv.fr). */\n` +
  `var ARTISANS_UPDATED = '${today}';\n` +
  `var ARTISANS_RADIUS_KM = ${RADIUS_KM};\n` +
  `var ARTISANS_TOWNS = ${JSON.stringify(site.map((c) => communes[c].name))};\n` +
  `var PLACES = ${JSON.stringify(places)};\n` +
  `var ARTISANS = [\n${list.map((a) => JSON.stringify(a)).join(',\n')}\n];\n`);

const siteCount = list.filter((a) => site.includes(a.code)).length;
console.log(`\n${list.length} artisans dans ${Object.keys(places).length} communes ` +
  `(dont ${siteCount} dans les ${site.length} communes du site) → js/artisans.js`);
