/* Encart BWR : à chaque visite, une pub BWR tirée au hasard.
 * Pour ajouter une pub : une ligne de plus dans BWR_ADS (image dans img/bwr/).
 * Les images sont de vraies captures de BWR : scripts/build-bwr-map.mjs (cartes)
 * et scripts/build-bwr-shots.mjs (pages). pos = partie de l'image gardée au recadrage.
 * months = mois où la pub peut sortir (1 = janvier) ; absent = toute l'année.
 * Écrit sans ?. ni ?? pour marcher sur les vieux iPad (Safari 12). */
(function () {
  'use strict';

  var NB = ' ';

  var BWR_ADS = [
    {
      id: 'carte',
      pic: 'img/bwr/page-accueil.jpg',
      title: 'Envie d’une balade en forêt de Compiègne' + NB + '?',
      text: 'La carte des chemins notés par les marcheurs' + NB + ': vert facile, orange moyen, rouge difficile. Créez une boucle à pied, à vélo ou en courant, près de chez vous.',
      cta: 'Découvrir BWR gratuitement',
      url: 'https://bwrmaps.com/'
    },
    {
      id: 'chasse',
      months: [9, 10, 11, 12, 1, 2, 3], // saison de chasse
      pic: 'img/bwr/page-chasse.jpg',
      pos: 'center 62%',
      title: 'Chasse aujourd’hui en forêt' + NB + '?',
      text: 'Voyez d’un coup d’œil les zones de chasse du jour en forêt de Compiègne, et partez sur une boucle qui les évite.',
      cta: 'Voir les zones du jour',
      url: 'https://bwrmaps.com/chasse'
    },
    {
      id: 'boucle',
      pic: 'img/bwr/page-planif.jpg',
      title: 'Une boucle de 8' + NB + 'km qui part de chez vous',
      text: 'BWR trace une balade qui part et revient au même endroit, sur les chemins de la forêt. Vous choisissez la distance et la difficulté.',
      cta: 'Créer ma boucle',
      url: 'https://bwrmaps.com/map?plan=1&mode=loop&start=gps&distance=8'
    },
    {
      id: 'top10',
      pic: 'img/bwr/page-top10.jpg',
      pos: 'center 30%',
      title: 'Les 10 plus belles randonnées autour de Compiègne',
      text: 'Le chemin pas à pas, le dénivelé et la carte de chaque balade. Gratuit, sans créer de compte.',
      cta: 'Voir le Top 10',
      url: 'https://bwrmaps.com/randonnees'
    },
    {
      id: 'velo',
      pic: 'img/bwr/carte-compiegne.jpg',
      title: 'À vélo dans la forêt' + NB + '?',
      text: 'Choisissez «' + NB + 'À vélo' + NB + '»' + NB + ': BWR vous fait une boucle en évitant les chemins interdits aux vélos.',
      cta: 'Faire une boucle à vélo',
      url: 'https://bwrmaps.com/map?plan=1&mode=loop'
    },
    {
      id: 'course',
      pic: 'img/bwr/carte-damart.jpg',
      title: 'Courir en forêt de Compiègne',
      text: 'Mode «' + NB + 'Course' + NB + '»' + NB + ': une boucle à la bonne distance, avec votre allure au kilomètre et le suivi GPS.',
      cta: 'Préparer ma sortie',
      url: 'https://bwrmaps.com/map?plan=1&mode=loop'
    },
    {
      id: 'famille',
      pic: 'img/bwr/carte.jpg',
      title: 'Une balade facile en famille' + NB + '?',
      text: 'Sur la carte BWR, les chemins verts sont les plus faciles' + NB + ': parfaits pour marcher avec des enfants.',
      cta: 'Trouver un chemin facile',
      url: 'https://bwrmaps.com/map'
    }
  ];

  function withTracking(url, id) {
    var tag = 'utm_source=prix-voisins&utm_medium=encart&utm_campaign=bwr&utm_content=' + id;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + tag;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pick() {
    var month = new Date().getMonth() + 1;
    var list = BWR_ADS.filter(function (ad) { return !ad.months || ad.months.indexOf(month) >= 0; });
    var last = '';
    try { last = localStorage.getItem('pv_bwr_ad') || ''; } catch (e) { /* stockage bloqué */ }
    // Jamais deux fois de suite la même pub.
    var choices = list.filter(function (ad) { return ad.id !== last; });
    if (!choices.length) choices = list;
    var ad = choices[Math.floor(Math.random() * choices.length)];
    try { localStorage.setItem('pv_bwr_ad', ad.id); } catch (e) { /* tant pis */ }
    return ad;
  }

  // Où : la forêt, et la commune choisie par le visiteur s'il en a choisi une.
  var PIN = '<svg class="bwr-ad-pin" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">' +
    '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="12" cy="10" r="2.5" fill="currentColor"/></svg>';

  function currentTown() {
    var sel = document.getElementById('townSelect');
    return sel ? sel.value : '';
  }

  function whereText(town) {
    return town
      ? 'Près de chez vous, autour de ' + town.replace(/-/g, '‑') // trait d'union insécable
      : 'Forêt de Compiègne, Pierrefonds et alentours';
  }

  function render() {
    var link = document.getElementById('bwrAdLink');
    if (!link) return;
    var ad = pick();
    link.href = withTracking(ad.url, ad.id);
    link.setAttribute('data-ad', ad.id);
    link.innerHTML =
      '<span class="bwr-ad-pic">' +
        '<img src="' + esc(ad.pic) + '" alt="" width="640" height="442"' +
          (ad.pos ? ' style="object-position:' + esc(ad.pos) + '"' : '') + '>' +
        '<span class="bwr-ad-tags"><span class="bwr-ad-label">Publicité</span><span class="bwr-ad-local">Site local</span></span>' +
      '</span>' +
      '<span class="bwr-ad-body">' +
        '<span class="bwr-ad-brand"><img src="img/bwr/logo.svg" alt="" width="28" height="28">BWR<small>bwrmaps.com</small></span>' +
        '<span class="bwr-ad-where">' + PIN + '<span id="bwrAdWhere">' + esc(whereText(currentTown())) + '</span></span>' +
        '<strong class="bwr-ad-title">' + esc(ad.title) + '</strong>' +
        '<span class="bwr-ad-text">' + esc(ad.text) + '</span>' +
        '<span class="bwr-ad-cta">' + esc(ad.cta) + ' <span aria-hidden="true">→</span></span>' +
      '</span>';
  }

  render();

  // Quand le visiteur change de commune, l'encart suit (sans changer de pub).
  document.addEventListener('pv:town', function (e) {
    var el = document.getElementById('bwrAdWhere');
    if (el) el.textContent = whereText(e.detail && e.detail.town);
  });
})();
