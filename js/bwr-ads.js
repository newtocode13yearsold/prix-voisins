/* Encart BWR : à chaque visite, une pub BWR tirée au hasard.
 * Pour ajouter une pub : une ligne de plus dans BWR_ADS (image dans img/bwr/).
 * months = mois où la pub peut sortir (1 = janvier) ; absent = toute l'année.
 * Écrit sans ?. ni ?? pour marcher sur les vieux iPad (Safari 12). */
(function () {
  'use strict';

  var NB = ' ';

  var BWR_ADS = [
    {
      id: 'carte',
      pic: 'img/bwr/carte.jpg',
      title: 'Envie d’une balade en forêt de Compiègne' + NB + '?',
      text: 'La carte des chemins notés par les marcheurs' + NB + ': vert facile, orange moyen, rouge difficile. Créez une boucle à pied, à vélo ou en courant, près de chez vous.',
      cta: 'Découvrir BWR gratuitement',
      url: 'https://bwrmaps.com/'
    },
    {
      id: 'chasse',
      months: [9, 10, 11, 12, 1, 2, 3], // saison de chasse
      pic: 'img/bwr/foret-automne.svg',
      title: 'Chasse aujourd’hui en forêt' + NB + '?',
      text: 'Voyez d’un coup d’œil les zones de chasse du jour en forêt de Compiègne, et partez sur une boucle qui les évite.',
      cta: 'Voir les zones du jour',
      url: 'https://bwrmaps.com/chasse'
    },
    {
      id: 'boucle',
      pic: 'img/bwr/randonnees-pedestre.svg',
      title: 'Une boucle de 8' + NB + 'km qui part de chez vous',
      text: 'BWR trace une balade qui part et revient au même endroit, sur les chemins de la forêt. Vous choisissez la distance et la difficulté.',
      cta: 'Créer ma boucle',
      url: 'https://bwrmaps.com/map?plan=1&mode=loop&start=gps&distance=8'
    },
    {
      id: 'top10',
      pic: 'img/bwr/plus-beaux-endroits.svg',
      title: 'Les 10 plus belles randonnées autour de Compiègne',
      text: 'Le chemin pas à pas, le dénivelé et la carte de chaque balade. Gratuit, sans créer de compte.',
      cta: 'Voir le Top 10',
      url: 'https://bwrmaps.com/randonnees'
    },
    {
      id: 'velo',
      pic: 'img/bwr/top-5-boucles-vtt.svg',
      title: 'À vélo dans la forêt' + NB + '?',
      text: 'Choisissez «' + NB + 'À vélo' + NB + '»' + NB + ': BWR vous fait une boucle en évitant les chemins interdits aux vélos.',
      cta: 'Faire une boucle à vélo',
      url: 'https://bwrmaps.com/map?plan=1&mode=loop'
    },
    {
      id: 'course',
      pic: 'img/bwr/trail-running.svg',
      title: 'Courir en forêt de Compiègne',
      text: 'Mode «' + NB + 'Course' + NB + '»' + NB + ': une boucle à la bonne distance, avec votre allure au kilomètre et le suivi GPS.',
      cta: 'Préparer ma sortie',
      url: 'https://bwrmaps.com/map?plan=1&mode=loop'
    },
    {
      id: 'famille',
      pic: 'img/bwr/balades-famille.svg',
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

  function render() {
    var link = document.getElementById('bwrAdLink');
    if (!link) return;
    var ad = pick();
    link.href = withTracking(ad.url, ad.id);
    link.setAttribute('data-ad', ad.id);
    link.innerHTML =
      '<span class="bwr-ad-pic">' +
        '<img src="' + esc(ad.pic) + '" alt="" width="640" height="442">' +
        '<span class="bwr-ad-label">Publicité</span>' +
      '</span>' +
      '<span class="bwr-ad-body">' +
        '<span class="bwr-ad-brand"><img src="img/bwr/logo.svg" alt="" width="28" height="28">BWR<small>bwrmaps.com</small></span>' +
        '<strong class="bwr-ad-title">' + esc(ad.title) + '</strong>' +
        '<span class="bwr-ad-text">' + esc(ad.text) + '</span>' +
        '<span class="bwr-ad-cta">' + esc(ad.cta) + ' <span aria-hidden="true">→</span></span>' +
      '</span>';
  }

  render();
})();
