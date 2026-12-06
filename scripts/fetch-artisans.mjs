// Récupère les artisans des communes couvertes dans le registre officiel des
// entreprises (INSEE Sirene, via recherche-entreprises.api.gouv.fr — données
// ouvertes, Licence Ouverte Etalab) et écrit js/artisans.js.
//
//   node scripts/fetch-artisans.mjs
//
// On garde seulement : nom, métier, commune, SIREN, année de création, label RGE.
// Jamais l'adresse (pour un artisan seul c'est souvent son domicile) ni le nom
// ou l'âge du dirigeant. On écarte les entreprises qui refusent la diffusion
// commerciale de leurs données ou dont la diffusion est partielle.

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Code INSEE → nom affiché (doit être le même nom que dans TOWNS de js/data.js).
const TOWNS = {
  '60025': 'Attichy',
  '60151': 'Choisy-au-Bac',
  '60159': 'Compiègne',
  '60176': 'Crépy-en-Valois',
  '60188': 'Cuise-la-Motte',
  '60338': 'Lacroix-Saint-Ouen',
  '60382': 'Margny-lès-Compiègne',
  '60430': 'Morienval',
  '60491': 'Pierrefonds',
  '60579': 'Saint-Jean-aux-Bois',
  '60636': 'Thourotte',
  '60647': 'Trosly-Breuil',
  '60665': 'Venette',
  '60667': 'Verberie',
  '60674': 'Vieux-Moulin'
};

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
// "XYZ Élagage" est d'abord un élagueur pour un habitant).
const NAME_HINTS = [
  [/(^|[^A-ZÀ-Ý])[EÉ]LAG|ABATTAGE|ARBORI|ARBOR'|GRIMP/i, 'elagage'],
  [/RAMON/i, 'ramonage'],
  [/D[EÉ]MOUSS/i, 'demoussage']
];

// Ce ne sont pas des artisans : propriétaires de bois, sociétés civiles…
const NOT_ARTISAN = /GROUPEMENT|GRUUPEMENT|SYLVICULTURE|\bGF\b|\bGFA\b|\bSCI\b|HOLDING|FONCI[EÈ]R|SITE INTERNET|^SUCCESSION/i;

const API = 'https://recherche-entreprises.api.gouv.fr/search';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.status === 429) { await sleep(1500 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status} pour ${url}`);
    return res.json();
  }
  throw new Error(`Trop de refus (429) pour ${url}`);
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

const found = new Map(); // clé siren+commune

function keep(r, code, town, trade) {
  if (r.statut_diffusion !== 'O' || r.opposition_diffusion_commerciale) return;
  const etab = (r.matching_etablissements || []).find((e) =>
    e.commune === code && e.etat_administratif === 'A') || null;
  if (!etab) return;
  const name = displayName(r, etab);
  if (NOT_ARTISAN.test(name)) return;
  let t = trade;
  for (const [re, hint] of NAME_HINTS) if (re.test(name)) { t = hint; break; }
  if (!t) return; // trouvé par mot-clé, mais le nom ne dit pas le métier
  const key = `${r.siren}|${code}`;
  if (found.has(key)) {
    if (t !== found.get(key).trade && t !== trade) found.get(key).trade = t;
    return;
  }
  found.set(key, {
    name,
    trade: t,
    town,
    siren: r.siren,
    since: (etab.date_creation || r.date_creation || '').slice(0, 4) || null,
    rge: !!(etab.liste_rge && etab.liste_rge.length),
    staff: r.caractere_employeur === 'O' || etab.caractere_employeur === 'O'
  });
}

async function search(query, code, town, trade) {
  let page = 1;
  let pages = 1;
  do {
    const data = await getJson(`${API}?${query}&code_commune=${code}` +
      `&etat_administratif=A&per_page=25&page=${page}`);
    pages = Math.min(data.total_pages || 1, 20);
    for (const r of data.results || []) keep(r, code, town, trade);
    page++;
    await sleep(180); // l'API accepte 7 appels par seconde
  } while (page <= pages);
}

for (const [code, town] of Object.entries(TOWNS)) {
  for (const [naf, trade] of Object.entries(NAF)) {
    await search(`activite_principale=${naf}`, code, town, trade);
    process.stdout.write(`${town} · ${naf} ✓\n`);
  }
  for (const word of KEYWORDS) {
    await search(`q=${encodeURIComponent(word)}`, code, town, null);
    process.stdout.write(`${town} · « ${word} » ✓\n`);
  }
}

const list = [...found.values()].sort((a, b) =>
  a.town.localeCompare(b.town, 'fr') || a.trade.localeCompare(b.trade) || a.name.localeCompare(b.name, 'fr'));

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'js', 'artisans.js');
const today = new Date().toISOString().slice(0, 10);
await writeFile(out,
  `/* Généré par scripts/fetch-artisans.mjs le ${today} — ne pas modifier à la main.\n` +
  ` * Source : INSEE, base Sirene, via recherche-entreprises.api.gouv.fr (Licence Ouverte Etalab). */\n` +
  `var ARTISANS_UPDATED = '${today}';\n` +
  `var ARTISANS_TOWNS = ${JSON.stringify(Object.values(TOWNS))};\n` +
  `var ARTISANS = ${JSON.stringify(list, null, 1)};\n`);

const byTown = {};
for (const a of list) byTown[a.town] = (byTown[a.town] || 0) + 1;
console.log(`\n${list.length} artisans écrits dans js/artisans.js`, byTown);
