/* Prix Voisins — données de base.
 * TRADES : les métiers, avec l'unité qui sert à comparer (prix par m², par arbre…).
 * TOWNS  : les communes couvertes au départ.
 * EXAMPLES : des prix d'EXEMPLE (pas de vrais témoignages, aucun nom d'entreprise),
 *            juste pour montrer à quoi ressemblera le site. À supprimer dès qu'il y a
 *            de vrais prix.
 * Les espaces avant ? ! : et entre un nombre et son unité sont des espaces
 * insécables ( ) pour que le texte ne se coupe pas au mauvais endroit. */

var TRADES = [
  { id: 'elagage',    name: 'Élagage / abattage',      unit: 'arbre',  units: 'arbres' },
  { id: 'jardin',     name: 'Jardin / paysagiste',     unit: 'm²',     units: 'm²' },
  { id: 'haie',       name: 'Taille de haie',          unit: 'm',      units: 'm' },
  { id: 'toiture',    name: 'Toiture / couverture',    unit: 'm²',     units: 'm²' },
  { id: 'demoussage', name: 'Démoussage de toit',      unit: 'm²',     units: 'm²' },
  { id: 'ramonage',   name: 'Ramonage',                unit: '',       units: '' },
  { id: 'chaudiere',  name: 'Entretien chaudière',     unit: '',       units: '' },
  { id: 'plomberie',  name: 'Plomberie',               unit: '',       units: '' },
  { id: 'electricite',name: 'Électricité',             unit: '',       units: '' },
  { id: 'peinture',   name: 'Peinture',                unit: 'm²',     units: 'm²' },
  { id: 'fenetres',   name: 'Fenêtres / menuiserie',   unit: 'fenêtre',units: 'fenêtres' },
  { id: 'maconnerie', name: 'Maçonnerie',              unit: 'm²',     units: 'm²' },
  { id: 'cloture',    name: 'Clôture / portail',       unit: 'm',      units: 'm' }
];

var TOWNS = [
  'Attichy', 'Choisy-au-Bac', 'Compiègne', 'Crépy-en-Valois', 'Cuise-la-Motte',
  'Lacroix-Saint-Ouen', 'Margny-lès-Compiègne', 'Morienval', 'Pierrefonds',
  'Saint-Jean-aux-Bois', 'Thourotte', 'Trosly-Breuil', 'Venette', 'Verberie',
  'Vieux-Moulin'
];

var EXAMPLES = [
  { trade: 'elagage', job: 'Abattage de 3 chênes d’environ 15 m, évacuation du bois', qty: 3, price: 1200, town: 'Pierrefonds', when: '2026-03', stars: 5, invoice: true,
    comment: 'Devis respecté à l’euro près, chantier laissé propre.' },
  { trade: 'elagage', job: 'Taille douce d’un tilleul', qty: 1, price: 380, town: 'Compiègne', when: '2026-02', stars: 4, invoice: true,
    comment: 'Bon travail, venu une semaine plus tard que prévu.' },
  { trade: 'elagage', job: 'Abattage d’un sapin de 10 m près de la maison', qty: 1, price: 450, town: 'Vieux-Moulin', when: '2025-11', stars: 4, invoice: false,
    comment: '' },
  { trade: 'elagage', job: 'Démontage de 2 bouleaux morts, broyage des branches', qty: 2, price: 690, town: 'Choisy-au-Bac', when: '2026-01', stars: 3, invoice: true,
    comment: 'Correct, mais le broyat est resté sur la pelouse.' },
  { trade: 'jardin', job: 'Tonte et débroussaillage d’un terrain en friche', qty: 800, price: 420, town: 'Saint-Jean-aux-Bois', when: '2026-05', stars: 5, invoice: true,
    comment: 'Très réactif.' },
  { trade: 'haie', job: 'Taille d’une haie de thuyas de 40 m (2 m de haut)', qty: 40, price: 320, town: 'Margny-lès-Compiègne', when: '2026-06', stars: 4, invoice: true,
    comment: 'Déchets verts emportés, compris dans le prix.' },
  { trade: 'haie', job: 'Taille de haie de laurier, 25 m', qty: 25, price: 240, town: 'Venette', when: '2025-09', stars: 2, invoice: false,
    comment: 'Facture plus élevée que ce qui avait été dit au téléphone.' },
  { trade: 'toiture', job: 'Réfection complète, tuiles mécaniques', qty: 90, price: 14500, town: 'Lacroix-Saint-Ouen', when: '2025-10', stars: 5, invoice: true,
    comment: 'Trois devis demandés, celui-ci était au milieu.' },
  { trade: 'toiture', job: 'Remplacement de 12 tuiles et du faîtage', qty: null, price: 650, town: 'Pierrefonds', when: '2026-02', stars: 4, invoice: true,
    comment: '' },
  { trade: 'demoussage', job: 'Démoussage et traitement hydrofuge', qty: 110, price: 1650, town: 'Compiègne', when: '2026-04', stars: 3, invoice: true,
    comment: 'Démarché à domicile, j’aurais dû comparer avant.' },
  { trade: 'demoussage', job: 'Nettoyage du toit et des gouttières', qty: 80, price: 960, town: 'Thourotte', when: '2025-08', stars: 4, invoice: true,
    comment: '' },
  { trade: 'ramonage', job: 'Ramonage d’une cheminée à bois avec certificat', qty: null, price: 70, town: 'Pierrefonds', when: '2025-10', stars: 5, invoice: true,
    comment: 'Rapide et le certificat est envoyé par e-mail.' },
  { trade: 'ramonage', job: 'Ramonage poêle à granulés', qty: null, price: 95, town: 'Cuise-la-Motte', when: '2025-11', stars: 4, invoice: true,
    comment: '' },
  { trade: 'chaudiere', job: 'Entretien annuel chaudière gaz', qty: null, price: 140, town: 'Compiègne', when: '2025-12', stars: 4, invoice: true,
    comment: '' },
  { trade: 'plomberie', job: 'Remplacement d’un chauffe-eau électrique 200 L', qty: null, price: 1450, town: 'Verberie', when: '2026-01', stars: 5, invoice: true,
    comment: 'Venu le lendemain de l’appel.' },
  { trade: 'plomberie', job: 'Réparation d’une fuite sous l’évier', qty: null, price: 120, town: 'Margny-lès-Compiègne', when: '2026-03', stars: 4, invoice: false,
    comment: '' },
  { trade: 'peinture', job: 'Salon, murs et plafond', qty: 35, price: 1400, town: 'Compiègne', when: '2026-02', stars: 4, invoice: true,
    comment: '' },
  { trade: 'fenetres', job: 'Fourniture et pose de 4 fenêtres PVC double vitrage', qty: 4, price: 3800, town: 'Crépy-en-Valois', when: '2025-09', stars: 5, invoice: true,
    comment: '' },
  { trade: 'cloture', job: 'Grillage rigide 1,50 m posé avec poteaux', qty: 25, price: 2100, town: 'Trosly-Breuil', when: '2026-04', stars: 4, invoice: true,
    comment: '' }
];
