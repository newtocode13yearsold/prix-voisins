# Prix Voisins

Ce que vos voisins ont vraiment payé : les prix des travaux (élagage, toiture, jardin, plomberie…) partagés par les habitants autour de Compiègne et Pierrefonds.

- Site statique (HTML, CSS, JavaScript), sans serveur pour l'instant.
- `js/artisans.js` est généré par `node scripts/fetch-artisans.mjs` à partir du registre officiel des entreprises (INSEE, base Sirene, Licence Ouverte Etalab). Il prend les artisans installés à moins de 20 km de chaque commune du site ; la page calcule la distance de centre de commune à centre de commune.
- `js/bwr-ads.js` : l’encart BWR en haut de page, une pub tirée au hasard à chaque visite (ajouter une ligne dans `BWR_ADS`, image dans `img/bwr/`).
- `js/google-ads.js` : deux espaces Google AdSense, cachés tant que l’identifiant `ca-pub-…` est vide (voir les étapes en haut du fichier).
- Les prix de `js/data.js` sont des **exemples** de démonstration.
