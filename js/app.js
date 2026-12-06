/* Prix Voisins — la page : recherche, statistiques de prix, liste, formulaire.
 * Pour l'instant sans serveur : les prix ajoutés sont gardés dans le navigateur
 * (localStorage). Plus tard, ils iront dans une vraie base de données.
 * Écrit sans ?. ni ?? pour marcher sur les vieux iPad (Safari 12). */
(function () {
  'use strict';

  var STORE_KEY = 'pv_prices_v1';
  var NB = ' '; // espace insécable

  var state = { trade: '', town: '', sort: 'recent', radius: 20 };

  // ---------- Petits outils ----------
  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function euros(n) {
    var rounded = n >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
    // On met nous-mêmes l'espace des milliers : toLocaleString n'est pas pareil partout.
    var parts = String(rounded).split('.');
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, NB);
    return int + (parts[1] ? ',' + parts[1] : '') + NB + '€';
  }

  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
    'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function monthLabel(ym) {
    var p = String(ym || '').split('-');
    var m = parseInt(p[1], 10);
    if (!p[0] || !m) return '';
    return MONTHS[m - 1] + NB + p[0];
  }

  function tradeById(id) {
    for (var i = 0; i < TRADES.length; i++) if (TRADES[i].id === id) return TRADES[i];
    return null;
  }

  function starsHtml(n) {
    var out = '<span class="stars" aria-label="' + n + ' étoiles sur 5">';
    for (var i = 1; i <= 5; i++) out += i <= n ? '★' : '<span class="off">★</span>';
    return out + '</span>';
  }

  function median(sorted) {
    var n = sorted.length;
    if (!n) return 0;
    return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  }

  // ---------- Données ----------
  function loadMine() {
    try {
      var list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function saveMine(list) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  }

  function allPrices() {
    var mine = loadMine().map(function (p) { p.mine = true; return p; });
    var examples = EXAMPLES.map(function (p) {
      var copy = {};
      for (var k in p) copy[k] = p[k];
      copy.example = true;
      return copy;
    });
    return mine.concat(examples);
  }

  function filtered() {
    return allPrices().filter(function (p) {
      return (!state.trade || p.trade === state.trade) && (!state.town || p.town === state.town);
    });
  }

  // ---------- Remplir les listes ----------
  function fillSelect(select, items, firstLabel) {
    var html = firstLabel ? '<option value="">' + esc(firstLabel) + '</option>' : '';
    items.forEach(function (it) {
      html += '<option value="' + esc(it.value) + '">' + esc(it.label) + '</option>';
    });
    select.innerHTML = html;
  }

  var tradeItems = TRADES.map(function (t) { return { value: t.id, label: t.name }; });
  var townItems = TOWNS.map(function (t) { return { value: t, label: t }; });

  function buildChips() {
    var html = '<button class="chip" type="button" data-trade="">Tout</button>';
    TRADES.forEach(function (t) {
      html += '<button class="chip" type="button" data-trade="' + t.id + '">' + esc(t.name) + '</button>';
    });
    $('tradeChips').innerHTML = html;
  }

  // ---------- Affichage ----------
  function renderStats(list) {
    var box = $('stats');
    if (!list.length) { box.innerHTML = ''; return; }

    var prices = list.map(function (p) { return p.price; }).sort(function (a, b) { return a - b; });
    var low = prices[0];
    var high = prices[prices.length - 1];
    var mid = median(prices);
    var trade = tradeById(state.trade);

    // Prix médian à l'unité (par m², par arbre…) quand on cherche un seul métier.
    var unitHtml = '';
    if (trade && trade.unit) {
      var perUnit = list.filter(function (p) { return p.qty > 0; })
        .map(function (p) { return p.price / p.qty; })
        .sort(function (a, b) { return a - b; });
      if (perUnit.length) {
        unitHtml = '<div class="stat"><span class="stat-label">Prix par ' + esc(trade.unit) + '</span>' +
          '<span class="stat-value">' + euros(median(perUnit)) + '</span>' +
          '<span class="stat-note">médian, sur ' + perUnit.length + ' prix</span></div>';
      }
    }

    var dot = high > low ? ((mid - low) / (high - low)) * 100 : 50;
    var mainLabel = trade ? 'Prix médian · ' + trade.name : 'Prix médian, tous travaux';

    box.innerHTML =
      '<div class="stat stat-main">' +
        '<span class="stat-label">' + esc(mainLabel) + '</span>' +
        '<span class="stat-value">' + euros(mid) + '</span>' +
        '<div class="range-bar" aria-hidden="true"><span class="range-dot" style="left:' + dot.toFixed(1) + '%"></span></div>' +
        '<div class="range-ends"><span>' + euros(low) + '</span><span>' + euros(high) + '</span></div>' +
      '</div>' +
      '<div class="stat"><span class="stat-label">Prix partagés</span>' +
        '<span class="stat-value">' + list.length + '</span>' +
        '<span class="stat-note">' + (state.town ? 'à ' + esc(state.town) : 'dans le secteur') + '</span></div>' +
      (unitHtml || ('<div class="stat"><span class="stat-label">Note moyenne</span>' +
        '<span class="stat-value">' + avgStars(list) + NB + '/' + NB + '5</span>' +
        '<span class="stat-note">des artisans</span></div>'));
  }

  function avgStars(list) {
    var sum = 0;
    list.forEach(function (p) { sum += p.stars; });
    return (Math.round((sum / list.length) * 10) / 10).toString().replace('.', ',');
  }

  function sortList(list) {
    var by = {
      recent: function (a, b) { return String(b.when).localeCompare(String(a.when)); },
      cheap: function (a, b) { return a.price - b.price; },
      dear: function (a, b) { return b.price - a.price; },
      stars: function (a, b) { return b.stars - a.stars; }
    }[state.sort];
    return list.slice().sort(by);
  }

  function entryHtml(p) {
    var trade = tradeById(p.trade);
    var unitNote = '';
    if (trade && trade.unit && p.qty > 0) {
      unitNote = '<span>' + p.qty + NB + esc(p.qty > 1 ? trade.units : trade.unit) +
        ' · ' + euros(p.price / p.qty) + '/' + esc(trade.unit) + '</span>';
    }
    var badges = '';
    if (p.invoice) badges += '<span class="badge badge-proof">✓ Facture déclarée</span>';
    if (p.example) badges += '<span class="badge badge-example">Exemple</span>';
    if (p.mine) badges += '<span class="badge badge-mine">Ajouté depuis cet appareil</span>';

    return '<li class="entry">' +
      '<div class="entry-top">' +
        '<div><span class="entry-trade">' + esc(trade ? trade.name : p.trade) + '</span>' +
        '<p class="entry-job">' + esc(p.job) + '</p></div>' +
        '<div class="entry-price"><strong>' + euros(p.price) + '</strong>' + unitNote + '</div>' +
      '</div>' +
      '<div class="entry-meta">' +
        '<span>' + esc(p.town) + '</span>' +
        '<span>' + monthLabel(p.when) + '</span>' +
        (p.pro ? '<span>' + esc(p.pro) + '</span>' : '') +
        starsHtml(p.stars) +
      '</div>' +
      (p.comment ? '<p class="entry-comment">«' + NB + esc(p.comment) + NB + '»</p>' : '') +
      (badges ? '<div class="badges">' + badges + '</div>' : '') +
    '</li>';
  }

  function render() {
    var list = sortList(filtered());
    var trade = tradeById(state.trade);

    var title = trade ? trade.name : 'Tous les prix';
    if (state.town) title += ' à ' + state.town;
    $('resultsTitle').textContent = title;

    renderStats(list);
    $('entries').innerHTML = list.map(entryHtml).join('');
    $('empty').hidden = list.length > 0;

    var chips = $('tradeChips').querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].setAttribute('aria-pressed', chips[i].getAttribute('data-trade') === state.trade ? 'true' : 'false');
    }
    $('tradeSelect').value = state.trade;
    $('townSelect').value = state.town;
    renderArtisans();
    // Prévient l'encart BWR de la commune choisie (js/bwr-ads.js).
    try { document.dispatchEvent(new CustomEvent('pv:town', { detail: { town: state.town } })); } catch (e) { /* vieux navigateur */ }
  }

  // ---------- Artisans du coin (registre officiel, js/artisans.js) ----------
  // Chaque artisan a le code INSEE de sa commune ; PLACES donne le nom et le
  // centre de chaque commune. La distance se calcule de centre à centre : on ne
  // connaît pas (et on ne veut pas) l'adresse exacte de l'artisan.
  var ARTISAN_PAGE = 12;
  var artisanShown = ARTISAN_PAGE;
  var artisanQuery = '';
  var MAX_RADIUS = typeof ARTISANS_RADIUS_KM !== 'undefined' ? ARTISANS_RADIUS_KM : 20;

  var townCode = {}; // nom de commune → code INSEE
  for (var code in PLACES) townCode[PLACES[code][0]] = code;

  function placeName(code) { return PLACES[code] ? PLACES[code][0] : ''; }

  function kmBetween(c1, c2) {
    var a = PLACES[c1], b = PLACES[c2];
    if (!a || !b) return Infinity;
    var rad = Math.PI / 180;
    var dLat = (b[1] - a[1]) * rad;
    var dLon = (b[2] - a[2]) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }

  // Sans accents ni majuscules, pour comparer "Elagage" et "élagage".
  function plain(s) {
    s = String(s || '').toLowerCase();
    return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s;
  }

  function artisanKey(a) { return a.siren + '|' + a.code; }

  function findArtisan(key) {
    for (var i = 0; i < ARTISANS.length; i++) if (artisanKey(ARTISANS[i]) === key) return ARTISANS[i];
    return null;
  }

  // Combien de prix partagés citent cet artisan (le nom tapé dans le formulaire).
  function pricesFor(a, prices) {
    var name = plain(a.name);
    return prices.filter(function (p) {
      var pro = plain(p.pro);
      return pro.length >= 3 && (name.indexOf(pro) >= 0 || pro.indexOf(name) >= 0);
    }).length;
  }

  function distanceLabel(d) {
    if (d < 1) return 'sur place';
    return 'à ' + Math.round(d) + NB + 'km';
  }

  function artisanHtml(x) {
    var a = x.a;
    var trade = tradeById(a.trade);
    var badges = '';
    if (a.rge) badges += '<span class="badge badge-proof" title="Reconnu garant de l’environnement : peut faire bénéficier d’aides comme MaPrimeRénov’">RGE</span>';
    badges += x.n
      ? '<span class="badge badge-mine">' + x.n + ' prix partagé' + (x.n > 1 ? 's' : '') + '</span>'
      : '<span class="badge badge-none">Pas encore de prix</span>';

    return '<li class="artisan">' +
      '<div class="artisan-main">' +
        '<span class="entry-trade">' + esc(trade ? trade.name : a.trade) + '</span>' +
        '<h3 class="artisan-name">' + esc(a.name) + '</h3>' +
        '<div class="entry-meta">' +
          '<span>' + esc(placeName(a.code)) +
            (state.town ? ' <span class="artisan-dist">· ' + distanceLabel(x.d) + '</span>' : '') + '</span>' +
          (a.since ? '<span>Depuis ' + esc(a.since) + '</span>' : '') +
          (a.staff ? '<span>Avec salariés</span>' : '') +
        '</div>' +
        '<div class="badges">' + badges + '</div>' +
      '</div>' +
      '<div class="artisan-actions">' +
        '<button class="btn btn-accent btn-small" type="button" data-artisan="' + esc(artisanKey(a)) + '">J’ai payé, j’ajoute mon prix</button>' +
        '<a class="artisan-link" href="https://annuaire-entreprises.data.gouv.fr/entreprise/' + esc(a.siren) +
          '" target="_blank" rel="noopener">Fiche officielle ↗</a>' +
      '</div>' +
    '</li>';
  }

  function renderArtisans() {
    var trade = tradeById(state.trade);
    var q = plain(artisanQuery.trim());
    var here = state.town ? townCode[state.town] : null;
    var prices = allPrices();

    var list = [];
    var nearest = Infinity; // le plus proche, même au-delà de la distance choisie
    ARTISANS.forEach(function (a) {
      if (state.trade && a.trade !== state.trade) return;
      if (q && plain(a.name).indexOf(q) < 0) return;
      var d = here ? kmBetween(here, a.code) : 0;
      if (d < nearest) nearest = d;
      if (here && d > state.radius + 0.5) return;
      list.push({ a: a, d: d, n: pricesFor(a, prices) });
    });

    // Ceux qui ont déjà des prix d'abord, puis les plus proches, puis par nom.
    list.sort(function (x, y) {
      return (y.n - x.n) || (x.d - y.d) || x.a.name.localeCompare(y.a.name, 'fr');
    });

    var sub = list.length + NB + 'entreprise' + (list.length > 1 ? 's' : '');
    if (trade) sub += ' · ' + trade.name;
    if (here) {
      var onSite = list.filter(function (x) { return x.a.code === here; }).length;
      sub += state.radius > 0
        ? ' à moins de ' + state.radius + NB + 'km de ' + state.town + (onSite && onSite < list.length ? ' (dont ' + onSite + ' à ' + state.town + ')' : '')
        : ' à ' + state.town;
    } else {
      sub += ' dans le secteur';
    }
    $('artisansSub').textContent = sub;
    $('artisansDate').textContent = ARTISANS_UPDATED.split('-').reverse().join('/');
    $('radiusField').hidden = !here;
    $('radiusSelect').value = String(state.radius);
    $('radiusNote').hidden = !here || state.radius === 0;

    var empty = $('artisansEmpty');
    if (!list.length) {
      empty.textContent = here && nearest <= MAX_RADIUS + 0.5
        ? 'Personne à cette distance. Le plus proche est ' + distanceLabel(nearest) + ' : choisissez une distance plus grande.'
        : 'Aucun artisan trouvé pour cette recherche.';
      empty.hidden = false;
    } else {
      empty.hidden = true;
    }

    $('artisanList').innerHTML = list.slice(0, artisanShown).map(artisanHtml).join('');

    var more = $('artisansMore');
    var left = list.length - artisanShown;
    more.hidden = left <= 0;
    more.textContent = 'Voir les ' + left + NB + 'autres';
  }

  // La recherche est dans l'adresse (?metier=elagage&commune=Pierrefonds) :
  // on peut partager le lien, et Google pourra plus tard indexer chaque page.
  function readUrl() {
    var q = new URLSearchParams(location.search);
    var t = q.get('metier') || '';
    var c = q.get('commune') || '';
    state.trade = tradeById(t) ? t : '';
    state.town = TOWNS.indexOf(c) >= 0 ? c : '';
    var r = parseInt(q.get('rayon'), 10);
    state.radius = [0, 5, 10, 20].indexOf(r) >= 0 ? r : 20;
  }

  function writeUrl() {
    var q = new URLSearchParams();
    if (state.trade) q.set('metier', state.trade);
    if (state.town) q.set('commune', state.town);
    if (state.town && state.radius !== 20) q.set('rayon', state.radius);
    var s = q.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
  }

  function update() { artisanShown = ARTISAN_PAGE; writeUrl(); render(); }

  // ---------- Formulaire "Ajouter mon prix" ----------
  var lastFocus = null;

  // prefill (facultatif) : { trade, town, pro } quand on part de la fiche d'un artisan.
  function openForm(prefill) {
    lastFocus = document.activeElement;
    var form = $('priceForm');
    form.reset();
    $('formError').hidden = true;
    prefill = prefill || {};
    var trade = prefill.trade || state.trade;
    var town = prefill.town || state.town;
    if (trade) $('formTrade').value = trade;
    if (town && TOWNS.indexOf(town) >= 0) $('formTown').value = town;
    if (prefill.pro) form.pro.value = prefill.pro;
    var now = new Date();
    form.when.value = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2);
    updateUnitHint();
    $('formModal').hidden = false;
    document.body.classList.add('modal-open');
    $('formTrade').focus();
  }

  function closeForm() {
    $('formModal').hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function updateUnitHint() {
    var trade = tradeById($('formTrade').value);
    $('unitHint').textContent = trade && trade.unit
      ? '(en ' + trade.units + ', facultatif)'
      : '(facultatif)';
  }

  function showError(msg) {
    var el = $('formError');
    el.textContent = msg;
    el.hidden = false;
  }

  function submitForm(e) {
    e.preventDefault();
    var f = e.target;
    var price = parseFloat(String(f.price.value).replace(',', '.'));
    var qty = parseFloat(String(f.qty.value).replace(',', '.'));
    var stars = f.querySelector('input[name="stars"]:checked');
    var job = f.job.value.trim();

    if (!tradeById(f.trade.value)) return showError('Choisissez le type de travail.');
    if (job.length < 5) return showError('Décrivez en quelques mots ce qui a été fait.');
    if (!(price >= 1 && price <= 500000)) return showError('Indiquez le prix payé, en euros.');
    if (TOWNS.indexOf(f.town.value) < 0) return showError('Choisissez la commune.');
    if (!/^\d{4}-\d{2}$/.test(f.when.value)) return showError('Indiquez le mois des travaux.');
    if (f.when.value > new Date().toISOString().slice(0, 7)) return showError('La date ne peut pas être dans le futur.');
    if (!stars) return showError('Donnez une note de 1 à 5 étoiles.');
    if (!f.honest.checked) return showError('Cochez la case qui certifie que vous avez payé ce prix vous-même.');

    var entry = {
      id: String(Date.now()),
      trade: f.trade.value,
      job: job,
      qty: qty > 0 ? qty : null,
      price: Math.round(price),
      town: f.town.value,
      when: f.when.value,
      pro: f.pro.value.trim(),
      stars: parseInt(stars.value, 10),
      comment: f.comment.value.trim(),
      invoice: f.invoice.checked,
      createdAt: new Date().toISOString()
    };

    var mine = loadMine();
    mine.unshift(entry);
    if (!saveMine(mine)) return showError('Impossible d’enregistrer sur cet appareil (navigation privée' + NB + '?).');

    closeForm();
    state.trade = entry.trade;
    state.town = entry.town;
    state.sort = 'recent';
    $('sortSelect').value = 'recent';
    update();
    toast('Merci' + NB + '! Votre prix aide vos voisins.');
    var results = document.querySelector('.results');
    if (results && results.scrollIntoView) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3500);
  }

  // Garder le clavier (Tab) à l'intérieur de la fenêtre ouverte.
  function trapFocus(e) {
    if ($('formModal').hidden) return;
    if (e.key === 'Escape') { closeForm(); return; }
    if (e.key !== 'Tab') return;
    var items = $('formModal').querySelectorAll('button, input, select, textarea');
    var visible = [];
    for (var i = 0; i < items.length; i++) if (items[i].offsetParent !== null || items[i].type === 'radio') visible.push(items[i]);
    var first = visible[0];
    var last = visible[visible.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // ---------- Démarrage ----------
  function init() {
    fillSelect($('tradeSelect'), tradeItems, 'Tous les travaux');
    fillSelect($('townSelect'), townItems, 'Toutes les communes');
    fillSelect($('formTrade'), tradeItems, 'Choisir…');
    fillSelect($('formTown'), townItems, 'Choisir…');
    buildChips();
    readUrl();
    render();

    $('searchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      state.trade = $('tradeSelect').value;
      state.town = $('townSelect').value;
      update();
      var results = document.querySelector('.results');
      if (results && results.scrollIntoView) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    $('tradeChips').addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('.chip') : null;
      if (!chip) return;
      state.trade = chip.getAttribute('data-trade');
      update();
    });

    $('sortSelect').addEventListener('change', function () {
      state.sort = this.value;
      render();
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var artisanBtn = e.target.closest('[data-artisan]');
      if (artisanBtn) {
        var a = findArtisan(artisanBtn.getAttribute('data-artisan'));
        if (a) openForm({ trade: a.trade, town: state.town || placeName(a.code), pro: a.name });
      }
      else if (e.target.closest('[data-open-form]')) openForm();
      else if (e.target.closest('[data-close-form]')) closeForm();
    });

    $('artisanQuery').addEventListener('input', function () {
      artisanQuery = this.value;
      artisanShown = ARTISAN_PAGE;
      renderArtisans();
    });

    $('radiusSelect').addEventListener('change', function () {
      state.radius = parseInt(this.value, 10) || 0;
      artisanShown = ARTISAN_PAGE;
      writeUrl();
      renderArtisans();
    });

    $('artisansMore').addEventListener('click', function () {
      artisanShown += 24;
      renderArtisans();
    });

    $('formTrade').addEventListener('change', updateUnitHint);
    $('priceForm').addEventListener('submit', submitForm);
    document.addEventListener('keydown', trapFocus);
  }

  init();
})();
