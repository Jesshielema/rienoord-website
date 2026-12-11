// RI&E Noord: navigatiebalk met schaduw bij scrollen, en rustige onthulling van [data-onthul]
document.documentElement.classList.add('js');

(function () {
  var header = document.querySelector('.rn-header');
  if (header) {
    var schaduw = function () { header.classList.toggle('rn-header-schaduw', window.scrollY > 8); };
    window.addEventListener('scroll', schaduw, { passive: true });
    schaduw();
  }
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js-anim');
  var io = new IntersectionObserver(function (items) {
    items.forEach(function (item) {
      if (item.isIntersecting) { item.target.classList.add('in-beeld'); io.unobserve(item.target); }
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('[data-onthul]').forEach(function (el) { io.observe(el); });
})();

// Keuzehulp "Moet mijn RI&E getoetst worden?": één vraag tegelijk, met antwoorden als knoppen
(function () {
  document.querySelectorAll('[data-keuzehulp]').forEach(function (hulp) {
    var stappen = hulp.querySelectorAll('.rn-kh-stap');
    var bolletjes = hulp.querySelectorAll('.rn-kh-voortgang li');
    var pad = [];   // gekozen antwoorden, voor de terug-knop en het overzicht
    var geschiedenis = ['start'];

    function toon(naam, focus) {
      stappen.forEach(function (s) { s.hidden = s.getAttribute('data-stap') !== naam; });
      var nu = hulp.querySelector('[data-stap="' + naam + '"]');
      var stapNr = naam === 'start' ? 0 : (naam === 'branche' ? 1 : 2);
      bolletjes.forEach(function (b, i) { b.classList.toggle('actief', i <= stapNr); });
      var overzicht = nu.querySelector('.rn-kh-pad');
      if (overzicht) {
        overzicht.innerHTML = '';
        pad.forEach(function (a) { var t = document.createElement('span'); t.textContent = a; overzicht.appendChild(t); });
      }
      if (focus) { var kop = nu.querySelector('.rn-kh-vraag'); if (kop) kop.focus({ preventScroll: true }); }
    }

    hulp.addEventListener('click', function (e) {
      var optie = e.target.closest('.rn-kh-optie');
      if (optie) {
        pad.push(optie.getAttribute('data-antwoord'));
        geschiedenis.push(optie.getAttribute('data-naar'));
        toon(optie.getAttribute('data-naar'), true);
        return;
      }
      if (e.target.closest('.rn-kh-terug')) {
        pad.pop(); geschiedenis.pop();
        toon(geschiedenis[geschiedenis.length - 1], true);
        return;
      }
      if (e.target.closest('.rn-kh-opnieuw')) {
        pad = []; geschiedenis = ['start'];
        toon('start', true);
      }
    });
  });
})();

// Zwevende keuzehulp "Heeft u een RI&E nodig?": bol rechtsonder, opent een chat met vragen als knoppen
(function () {
  if (document.querySelector('.rn-chat-bol')) return;
  var rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VINK = '<svg viewBox="0 0 822 642" aria-hidden="true" focusable="false"><path fill="currentColor" d="M696.517 0H705.177C710.797 1.84464 715.187 4.32884 719.807 7.99315C734.307 19.5064 812.817 97.3152 819.097 109.968C820.117 112.023 820.807 114.045 821.387 116.256V124.685C816.087 141.57 783.917 169.815 770.327 183.415L696.157 257.653L470.387 483.585L364.947 589.109C354.427 599.639 324.767 632.376 313.517 638.444C307.257 641.822 300.917 642.467 294.107 640.276C277.117 634.81 242.307 592.975 226.697 578.931L226.067 578.013L77.6568 429.206L32.1267 383.457C21.9767 373.277 8.31677 362.279 2.28677 349.43C-3.25323 337.472 1.96675 326.675 10.5167 317.846C40.5567 286.84 71.0168 255.682 102.547 226.213C108.017 221.096 122.427 217.101 128.977 221.695C149.907 236.362 168.747 257.72 186.967 275.956L265.987 355.134C275.227 364.396 287.677 378.344 298.317 385.212C303.887 388.81 313.357 378.289 317.487 374.139C380.107 312.216 442.277 249.844 504.007 187.028C541.577 148.301 579.467 109.889 617.687 71.7969C637.037 52.3208 656.257 32.4448 675.977 13.3372C682.287 7.22596 688.187 2.89374 696.517 0Z"/></svg>';

  // ---------- opbouw ----------
  var wrap = document.createElement('div');
  wrap.className = 'rn-chat';
  wrap.innerHTML =
    '<p class="rn-chat-tip" hidden><span>Heeft u een RI&amp;E nodig?</span> Check het hier.</p>' +
    '<div class="rn-chat-venster" id="rn-chat-venster" role="dialog" aria-modal="false" aria-labelledby="rn-chat-titel" hidden>' +
      '<div class="rn-chat-kop"><span class="rn-chat-kop-vink">' + VINK + '</span>' +
        '<div><p class="rn-chat-titel" id="rn-chat-titel">Keuzehulp RI&amp;E</p><p class="rn-chat-sub">Heeft u een RI&amp;E nodig?</p></div>' +
        '<button type="button" class="rn-chat-sluit" aria-label="Keuzehulp sluiten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></div>' +
      '<div class="rn-chat-log" role="log" aria-live="polite"></div>' +
      '<div class="rn-chat-keuzes"></div>' +
    '</div>' +
    '<button type="button" class="rn-chat-bol" aria-expanded="false" aria-controls="rn-chat-venster" aria-label="Keuzehulp: heeft u een RI&amp;E nodig?">' + VINK + '</button>';
  document.body.appendChild(wrap);

  var bol = wrap.querySelector('.rn-chat-bol');
  var venster = wrap.querySelector('.rn-chat-venster');
  var log = wrap.querySelector('.rn-chat-log');
  var keuzes = wrap.querySelector('.rn-chat-keuzes');
  var tip = wrap.querySelector('.rn-chat-tip');
  var antwoorden = {};
  var gestart = false;

  // ---------- gesprek ----------
  // Altijd het nieuwste bericht in beeld: na het opbouwen, en opnieuw als het venster van grootte verandert
  function naarOnder() {
    requestAnimationFrame(function () { log.scrollTop = log.scrollHeight; });
  }
  if ('ResizeObserver' in window) new ResizeObserver(naarOnder).observe(log);

  function bericht(html, van) {
    var p = document.createElement('div');
    p.className = 'rn-chat-bericht rn-chat-' + (van || 'bot');
    p.innerHTML = html;
    log.appendChild(p);
    naarOnder();
  }
  function typen(teksten, klaar) {
    var i = 0;
    (function volgende() {
      if (i >= teksten.length) { klaar && klaar(); return; }
      if (rustig) { bericht(teksten[i++]); volgende(); return; }
      var t = document.createElement('div');
      t.className = 'rn-chat-bericht rn-chat-bot rn-chat-typt';
      t.setAttribute('aria-hidden', 'true');
      t.innerHTML = '<span></span><span></span><span></span>';
      log.appendChild(t); naarOnder();
      setTimeout(function () { t.remove(); bericht(teksten[i++]); volgende(); }, 650);
    })();
  }
  function vraag(teksten, opties) {
    keuzes.innerHTML = '';
    typen(teksten, function () {
      opties.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'rn-chat-optie' + (o.link ? ' rn-chat-optie-link' : '');
        if (o.href) {
          b = document.createElement('a');
          b.className = 'rn-btn rn-btn-primary rn-chat-cta';
          b.href = o.href;
        }
        b.innerHTML = o.tekst;
        if (!o.href) b.addEventListener('click', function () {
          keuzes.innerHTML = '';
          if (!o.stil) bericht(o.tekst, 'u');
          o.doe();
        });
        keuzes.appendChild(b);
      });
      naarOnder();
      var eerste = keuzes.querySelector('button, a');
      if (eerste && venster.contains(document.activeElement)) eerste.focus({ preventScroll: true });
    });
  }
  function opnieuw() { return { tekst: 'Opnieuw beginnen', link: true, stil: true, doe: function () { log.innerHTML = ''; antwoorden = {}; start(); } }; }

  function start() {
    vraag(['Goedendag! In een paar vragen ziet u of u een RI&amp;E nodig heeft, en of die getoetst moet worden.', 'Heeft u personeel in dienst?'], [
      { tekst: 'Ja', doe: personeel },
      { tekst: 'Nee', doe: geenPersoneel }
    ]);
  }
  function geenPersoneel() {
    vraag(['Zonder personeel is een RI&amp;E niet verplicht.', 'Werkt er wel eens iemand voor u, zoals een stagiair of uitzendkracht? Neem dan even contact op, dan kijk ik met u mee.'], [
      { tekst: 'Stel uw vraag', href: 'contact.html?dienst=anders' },
      opnieuw()
    ]);
  }
  function personeel() {
    vraag(['Dan bent u verplicht een actuele RI&amp;E met plan van aanpak te hebben. Dat staat in artikel 5 van de Arbowet.', 'Heeft u al een RI&amp;E?'], [
      { tekst: 'Nee, nog niet', doe: function () { antwoorden.rie = 'nee'; medewerkers('Dan stel ik die graag met u op.'); } },
      { tekst: 'Ja, maar niet meer actueel', doe: function () { antwoorden.rie = 'oud'; medewerkers('Dan help ik u met bijwerken.'); } },
      { tekst: 'Ja, en die is actueel', doe: function () { antwoorden.rie = 'ok'; medewerkers('Mooi. Dan kijken we nog of hij getoetst moet worden.'); } }
    ]);
  }
  function medewerkers(intro) {
    vraag([intro, 'Hoeveel medewerkers heeft u?'], ['1 tot 10', '11 tot 25', 'Meer dan 25'].map(function (m) {
      return { tekst: m, doe: function () {
        antwoorden.mw = m;
        if (m === 'Meer dan 25') { antwoorden.toets = 'groot'; uitkomst(); } else branche();
      } };
    }));
  }
  function branche() {
    vraag(['Gebruikt u een erkend branche-instrument voor uw RI&amp;E? Welke instrumenten erkend zijn, staat op <a href="https://www.rie.nl" rel="noopener" target="_blank">rie.nl</a>.'], [
      { tekst: 'Ja', doe: function () { antwoorden.toets = 'niet'; uitkomst(); } },
      { tekst: 'Nee', doe: function () { antwoorden.toets = 'branche'; uitkomst(); } },
      { tekst: 'Weet ik niet', doe: function () { antwoorden.toets = 'onbekend'; uitkomst(); } }
    ]);
  }
  function uitkomst() {
    var a = antwoorden;
    var toetsTekst = {
      groot: 'Bij meer dan 25 medewerkers moet uw RI&amp;E getoetst worden door een gecertificeerd kerndeskundige.',
      branche: 'Zonder erkend branche-instrument moet uw RI&amp;E getoetst worden door een gecertificeerd kerndeskundige.',
      niet: 'Met 25 medewerkers of minder en een erkend branche-instrument hoeft uw RI&amp;E niet getoetst te worden.',
      onbekend: 'Of uw RI&amp;E getoetst moet worden, zoek ik graag voor u uit.'
    }[a.toets];
    var verplicht = a.toets === 'groot' || a.toets === 'branche';
    var dienst = a.rie === 'nee' ? 'opstellen' : a.rie === 'oud' ? 'bijwerken' : (a.toets === 'niet' ? '' : 'toetsen');
    var lijst = ['RI&amp;E met plan van aanpak verplicht',
      { nee: 'RI&amp;E nog opstellen', oud: 'RI&amp;E bijwerken', ok: 'Actuele RI&amp;E aanwezig' }[a.rie],
      verplicht ? 'Toetsing verplicht' : a.toets === 'niet' ? 'Geen toetsing nodig' : 'Toetsing nog uitzoeken'];
    var samenvatting = '<strong>Samengevat</strong><ul class="rn-chat-lijst">' + lijst.map(function (l) { return '<li>' + VINK + '<span>' + l + '</span></li>'; }).join('') + '</ul>';
    var slot = dienst
      ? 'Zal ik u helpen? Plan een vrijblijvende kennismaking, dan hoort u binnen 2 werkdagen van mij.'
      : 'Dan bent u goed op weg. Heeft u toch een vraag over uw RI&amp;E? Ik help u graag.';
    var href = 'contact.html' + (dienst ? '?dienst=' + dienst + '&medewerkers=' + encodeURIComponent(a.mw) : '?medewerkers=' + encodeURIComponent(a.mw));
    vraag([toetsTekst, samenvatting, slot], [
      { tekst: dienst ? 'Plan een kennismaking' : 'Stel uw vraag', href: href },
      opnieuw()
    ]);
  }

  // ---------- openen en sluiten ----------
  function open() {
    venster.hidden = false;
    wrap.classList.add('open');
    bol.setAttribute('aria-expanded', 'true');
    verbergTip(true);
    if (!gestart) { gestart = true; start(); }
    setTimeout(function () {
      var eerste = keuzes.querySelector('button, a') || venster.querySelector('.rn-chat-sluit');
      eerste.focus({ preventScroll: true });
    }, rustig ? 0 : 1500);
  }
  function sluit() {
    venster.hidden = true;
    wrap.classList.remove('open');
    bol.setAttribute('aria-expanded', 'false');
    bol.focus({ preventScroll: true });
  }
  bol.addEventListener('click', function () { venster.hidden ? open() : sluit(); });
  wrap.querySelector('.rn-chat-sluit').addEventListener('click', sluit);
  tip.addEventListener('click', open);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !venster.hidden) sluit(); });

  // ---------- af en toe een tekstwolkje boven de bol ----------
  var tipKlaar = false, keer = 0;
  try { tipKlaar = sessionStorage.getItem('rn-chat-tip') === 'weg'; } catch (e) {}
  function verbergTip(voorgoed) {
    tip.classList.remove('zichtbaar');
    setTimeout(function () { tip.hidden = true; }, 400);
    if (voorgoed) { tipKlaar = true; try { sessionStorage.setItem('rn-chat-tip', 'weg'); } catch (e) {} }
  }
  function toonTip() {
    if (tipKlaar || !venster.hidden || keer >= 3) return;
    keer++;
    tip.hidden = false;
    requestAnimationFrame(function () { tip.classList.add('zichtbaar'); });
    setTimeout(function () { verbergTip(false); }, 6000);
    setTimeout(toonTip, 30000);
  }
  setTimeout(toonTip, 4000);
})();

// Uitklapmenu "RI&E" in de navigatiebalk
(function () {
  var knop = document.querySelector('.rn-nav-knop');
  if (!knop) return;
  var groep = knop.parentNode;
  function zet(open) { knop.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  knop.addEventListener('click', function () { zet(knop.getAttribute('aria-expanded') !== 'true'); });
  document.addEventListener('click', function (e) { if (!groep.contains(e.target)) zet(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && knop.getAttribute('aria-expanded') === 'true') { zet(false); knop.focus(); }
  });
  groep.addEventListener('focusout', function (e) { if (!groep.contains(e.relatedTarget)) zet(false); });
})();

// Segmentknoppen (Opstellen / Toetsen / Bijwerken): een schuifje glijdt naar de gekozen optie
(function () {
  document.querySelectorAll('.rn-segment-opties, .rn-keuze-segmenten').forEach(function (c) {
    var inputs = [].slice.call(c.querySelectorAll('input[type="radio"]'));
    if (!inputs.length) return;
    var items = inputs.map(function (i) { return i.nextElementSibling; });
    var duim = document.createElement('span');
    duim.className = 'rn-seg-duim direct';
    duim.setAttribute('aria-hidden', 'true');
    c.insertBefore(duim, c.firstChild);
    c.classList.add('rn-seg-glij');

    // Elke optie krijgt de breedte die hij mét vinkje heeft: zo verspringt er niets bij het wisselen
    function meet() {
      items.forEach(function (it) { it.style.minWidth = ''; });
      c.classList.add('rn-seg-meet');
      var b = items.map(function (it) { return it.getBoundingClientRect().width; });
      c.classList.remove('rn-seg-meet');
      // Alleen vastzetten als het past; op smalle schermen houden de opties hun eigen breedte
      var st = getComputedStyle(c);
      var ruimte = c.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
      var gat = parseFloat(st.columnGap) || 0;
      var nodig = b.reduce(function (a, x) { return a + Math.ceil(x); }, 0) + gat * (items.length - 1);
      if (nodig <= ruimte + 0.5) items.forEach(function (it, i) { it.style.minWidth = Math.ceil(b[i]) + 'px'; });
    }
    function plaats(glij) {
      var i = inputs.findIndex(function (x) { return x.checked; });
      if (i < 0) { duim.style.opacity = '0'; return; }
      var cr = c.getBoundingClientRect(), r = items[i].getBoundingClientRect();
      if (!glij) duim.classList.add('direct');
      duim.style.width = r.width + 'px';
      duim.style.height = r.height + 'px';
      duim.style.transform = 'translate(' + (r.left - cr.left - c.clientLeft) + 'px,' + (r.top - cr.top - c.clientTop) + 'px)';
      duim.style.opacity = '1';
      if (!glij) { void duim.offsetWidth; duim.classList.remove('direct'); }
    }
    function opnieuw() { meet(); plaats(false); }

    inputs.forEach(function (x) { x.addEventListener('change', function () { plaats(true); }); });
    opnieuw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(opnieuw);
    var laatste = c.parentNode.clientWidth;
    if ('ResizeObserver' in window) new ResizeObserver(function () {
      var w = c.parentNode.clientWidth;
      if (w !== laatste) { laatste = w; opnieuw(); }
    }).observe(c.parentNode);
  });
})();

// "Plan een kennismaking" in de hero: naar het formulier en direct in het eerste veld
(function () {
  document.querySelectorAll('[data-naar-formulier]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var form = document.querySelector(a.getAttribute('href'));
      if (!form) return;
      e.preventDefault();
      var veld = form.querySelector('input:not([type="hidden"]):not([type="radio"]):not([name="bot-field"])');
      var rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      form.scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'center' });
      if (veld) setTimeout(function () { veld.focus({ preventScroll: true }); }, rustig ? 0 : 450);
    });
  });

  // Hamburgermenu (mobiel en tablet)
  var menuKnop = document.querySelector('.rn-menu-knop');
  var balk = document.querySelector('.rn-header');
  if (menuKnop && balk) {
    var zet = function (open, terugFocus) {
      balk.classList.toggle('rn-menu-open', open);
      menuKnop.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuKnop.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
      if (!open && terugFocus) menuKnop.focus();
    };
    menuKnop.addEventListener('click', function () { zet(menuKnop.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && balk.classList.contains('rn-menu-open')) zet(false, true); });
    document.addEventListener('click', function (e) { if (balk.classList.contains('rn-menu-open') && !balk.contains(e.target)) zet(false); });
    balk.querySelectorAll('.rn-nav a').forEach(function (a) { a.addEventListener('click', function () { zet(false); }); });
    window.matchMedia('(min-width: 1001px)').addEventListener('change', function (m) { if (m.matches) zet(false); });
  }
})();
