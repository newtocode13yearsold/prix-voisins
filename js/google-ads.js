/* Espaces Google AdSense.
 *
 * ÉTEINT tant que GOOGLE_ADS.client est vide : les espaces restent cachés et
 * rien n'est chargé depuis Google (pas de cookie).
 *
 * Pour les allumer, il faut d'abord :
 *   1. un compte AdSense (titulaire majeur : 18 ans minimum) ;
 *   2. un vrai nom de domaine pour le site (AdSense refuse les adresses en github.io),
 *      avec le fichier ads.txt que Google donne, à la racine du domaine ;
 *   3. le message de consentement aux cookies de Google (AdSense › Confidentialité
 *      et messages), obligatoire en Europe ; et changer la phrase « Aucun cookie »
 *      du pied de page dans index.html.
 * Ensuite : coller l'identifiant « ca-pub-… » dans client, et l'identifiant de
 * chaque bloc d'annonces (créé dans AdSense) dans slots.
 *
 * Écrit sans ?. ni ?? pour marcher sur les vieux iPad (Safari 12). */
(function () {
  'use strict';

  var GOOGLE_ADS = {
    client: '', // ex. 'ca-pub-1234567890123456'
    slots: {
      milieu: '', // entre les prix et les artisans
      bas: ''     // après la liste des artisans
    }
  };

  if (!GOOGLE_ADS.client) return;

  var boxes = document.querySelectorAll('[data-google-slot]');
  var shown = 0;
  for (var i = 0; i < boxes.length; i++) {
    var box = boxes[i];
    var slot = GOOGLE_ADS.slots[box.getAttribute('data-google-slot')];
    if (!slot) continue;
    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', GOOGLE_ADS.client);
    ins.setAttribute('data-ad-slot', slot);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    box.appendChild(ins);
    box.hidden = false;
    (window.adsbygoogle = window.adsbygoogle || []).push({});
    shown++;
  }
  if (!shown) return;

  var s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
    encodeURIComponent(GOOGLE_ADS.client);
  document.head.appendChild(s);
})();
