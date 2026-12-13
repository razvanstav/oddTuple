(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const all = sel => document.querySelectorAll(sel);
  const notice = $('#cookie-notice');
  const settings = $('#cookie-options');
  const form = $('#preferences');
  const info = $('#info');
  const isEnglish = () => document.documentElement.lang === 'en';
  const localFile = location.protocol === 'file:';
  const duration = 180 * 24 * 3600;
  const consentKey = 'ot_consent';
  const languageKey = 'ot_lang';
  const scoreKeys = {ember:'ot_ember', orbit:'ot_orbit'};

  // Storage may be disabled in private browsing. Gameplay never depends on it.
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, String(value));
      return true;
    } catch { return false; }
  }
  function readConsent() {
    try {
      const raw = localFile ? read(consentKey) :
        document.cookie.split('; ').find(item => item.startsWith(consentKey + '='))?.slice(consentKey.length + 1);
      const match = /^v1\.([01])([01])\.(\d{13})$/.exec(raw);
      if (match && Date.now() < Number(match[3])) {
        return {language:match[1] === '1', scores:match[2] === '1', until:Number(match[3])};
      }
    } catch { /* No cookie access. */ }
    return null;
  }
  function writeConsent({language, scores, until}) {
    const value = 'v1.' + Number(language) + Number(scores) + '.' + until;
    if (localFile) return write(consentKey, value);
    try {
      document.cookie = consentKey + '=' + value + '; Path=/; Max-Age=' + duration + '; SameSite=Lax' +
        (location.protocol === 'https:' ? '; Secure' : '');
      return readConsent()?.until === until;
    } catch { return false; }
  }
  let consent = readConsent();
  let temporary = false;
  const best = {ember:0, orbit:0};
  function clearRevoked() {
    if (!consent?.language) write(languageKey, null);
    if (!consent?.scores) for (const key of Object.values(scoreKeys)) write(key, null);
  }
  function restore() {
    clearRevoked();
    notice.hidden = Boolean(consent);
    if (consent?.scores) {
      for (const [id,key] of Object.entries(scoreKeys)) {
        const val = Number(read(key));
        if (Number.isSafeInteger(val) && val > best[id]) best[id] = val;
      }
    }
  }
  function refreshConsent() {
    if (temporary) return;
    const updated = readConsent();
    if (updated?.until !== consent?.until) {
      consent = updated;
      restore();
    }
  }
  restore();
  window.addEventListener('pageshow', refreshConsent);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshConsent(); });
  window.oddPrefs = {
    readLanguage() { return consent?.language && read(languageKey) === 'en' ? 'en' : 'ro'; },
    saveLanguage(lang) {
      refreshConsent();
      if (consent?.language && !temporary) write(languageKey, lang);
    },
    best(id) { return best[id]; },
    updateBest(id, score) {
      refreshConsent();
      best[id] = Math.max(best[id], score);
      if (consent?.scores && !temporary) write(scoreKeys[id], best[id]);
    }
  };

  let toastTimer;
  function toast(message) {
    const box = $('#status');
    clearTimeout(toastTimer);
    box.hidden = false;
    box.textContent = message;
    toastTimer = setTimeout(() => { box.hidden = true; }, 3000);
  }
  function save(language, scores) {
    consent = {language, scores, until:Date.now() + duration * 1000};
    temporary = !writeConsent(consent);
    clearRevoked();
    if (!temporary) {
      if (language && !write(languageKey, document.documentElement.lang)) temporary = true;
      if (scores) for (const [id,key] of Object.entries(scoreKeys)) {
        if (best[id] && !write(key,best[id])) temporary = true;
      }
    }
    settings.close();
    if (notice.contains(document.activeElement)) $('.game-list .cover').focus({preventScroll:true});
    notice.hidden = true;
    toast(temporary
      ? (isEnglish() ? 'Storage is blocked. Your settings apply to this page only.' : 'Stocarea e blocată. Alegerile se aplică doar pe pagina deschisă.')
      : (isEnglish() ? 'Cookie settings saved.' : 'Am salvat opțiunile pentru cookie-uri.'));
  }

  function showSettings() {
    if (info.open) info.close();
    if (settings.open) return;
    refreshConsent();
    form.elements.language.checked = Boolean(consent?.language);
    form.elements.scores.checked = Boolean(consent?.scores);
    settings.showModal();
    settings.scrollTop = 0;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    save(form.elements.language.checked, form.elements.scores.checked);
  });
  for (const button of all('[data-accept]')) button.addEventListener('click', () => save(true,true));
  for (const button of all('[data-reject]')) button.addEventListener('click', () => save(false,false));
  for (const button of all('[data-settings]')) button.addEventListener('click', showSettings);
  for (const button of all('[data-close]')) button.addEventListener('click', () => button.closest('dialog').close());

  // Demonstration company details. Replace them along with the footer before publishing.
  const address = $('.email a').outerHTML;
  const agency = '<a href="https://www.dataprotection.ro/" target="_blank" rel="noopener noreferrer">ANSPDCP</a>';
  const dispute = '<a href="https://reclamatiisal.anpc.ro/" target="_blank" rel="noopener noreferrer">ANPC – SAL</a>';
  const company = 'Odd Tuple Games S.R.L.';
  const locationRO = 'Strada Pixelilor nr. 8, București, România';
  const locationEN = '8 Pixelilor Street, Bucharest, Romania';
  const pages = {
    company: {
      ro: ['Datele firmei', `
        <h3>${company}</h3>
        <p>Sediul social<br>${locationRO}</p>
        <p>CUI 00000000<br>Reg. com. J00/0000/2026</p>
        <p>Contact<br>${address}</p>
        <p class="draft">Date demonstrative. Identitatea juridică, sediul și adresa de contact urmează să fie confirmate.</p>`],
      en: ['Company details', `
        <h3>${company}</h3>
        <p>Registered office<br>${locationEN}</p>
        <p>Tax ID 00000000<br>Trade register J00/0000/2026</p>
        <p>Contact<br>${address}</p>
        <p class="draft">Sample details. The legal identity, address and contact information are pending confirmation.</p>`]
    },
    cookies: {
      ro: ['Politica de cookie-uri', `
        <p>${company} folosește un cookie pentru opțiunile tale și, doar cu acordul tău, stocarea locală a browserului. Nu folosim cookie-uri de publicitate, analiză sau urmărire.</p>
        <h3>Alegerea ta</h3>
        <p>După ce alegi, cookie-ul propriu <code>ot_consent</code> reține categoriile acceptate sau refuzate și data expirării pentru 180 de zile. Nu conține un ID de utilizator. În previzualizarea de pe disc, această alegere se păstrează în stocarea locală.</p>
        <h3>Opțiuni facultative</h3>
        <p>Cu permisiunea ta, <code>ot_lang</code> păstrează limba, iar <code>ot_ember</code> și <code>ot_orbit</code> păstrează recordurile pe dispozitiv. Aceste valori nu sunt trimise studioului. Dacă refuzi, funcțiile rămân disponibile până reîncarci pagina.</p>
        <h3>Schimbarea opțiunilor</h3>
        <p>Poți reveni oricând la setările din subsol. Când retragi permisiunea, ștergem valorile locale din categoria respectivă. Dacă alegerea expiră, le eliminăm la următoarea accesare. Poți șterge datele și din setările browserului.</p>`],
      en: ['Cookie policy', `
        <p>${company} uses one cookie to remember your choices and, only with your permission, your browser’s local storage. We do not use advertising, analytics or tracking cookies.</p>
        <h3>Your choice</h3>
        <p>Once you decide, the first-party cookie <code>ot_consent</code> remembers the accepted or rejected categories and the expiry date for 180 days. It contains no user ID. In the offline preview, this choice is stored in local storage.</p>
        <h3>Optional storage</h3>
        <p>With your permission, <code>ot_lang</code> stores your language and <code>ot_ember</code> and <code>ot_orbit</code> store high scores on your device. These values are not sent to the studio. If you decline, these features work until you reload the page.</p>
        <h3>Change your mind</h3>
        <p>Use Cookie settings in the footer at any time. Withdrawing permission removes the corresponding stored values. If the choice expires, they are removed on your next visit. You can also clear site data in your browser.</p>`]
    },
    privacy: {
      ro: ['Confidențialitate', `
        <p>Operatorul este ${company}, ${locationRO}. Pentru întrebări sau cereri privind datele personale, scrie la ${address}.</p>
        <h3>Vizită și jocuri</h3>
        <p>Jocurile rulează în browser, fără cont. Pentru a livra și proteja pagina, serviciul de găzduire primește informații tehnice precum adresa IP, ora și resursa solicitată. Temeiul este interesul nostru legitim de a asigura funcționarea și securitatea site-ului.</p>
        <p>Salvăm limba și recordurile local, numai cu consimțământul tău. Îl poți retrage oricând din setările de cookie-uri. Retragerea nu afectează prelucrarea anterioară.</p>
        <h3>Dacă ne scrii</h3>
        <p>Linkul de contact deschide aplicația ta de e-mail. Primim adresa ta, numele afișat și conținutul doar dacă trimiți mesajul. Le folosim pentru a răspunde, în baza interesului legitim de a gestiona solicitările sau pentru demersuri precontractuale cerute de tine.</p>
        <p>Furnizorul de e-mail procesează corespondența. Păstrăm mesajele până la soluționarea cererii și cel mult 12 luni după aceasta, dacă nu avem un motiv legal de a le păstra mai mult. Site-urile externe au politici proprii.</p>
        <h3>Drepturile tale</h3>
        <p>Poți solicita accesul, rectificarea, ștergerea, restricționarea ori portabilitatea datelor, după caz, și te poți opune prelucrării bazate pe interes legitim. Poți depune o plângere la ${agency}.</p>
        <p class="draft">Versiune demonstrativă. Datele operatorului, furnizorii și termenele de păstrare urmează să fie confirmate.</p>`],
      en: ['Privacy policy', `
        <p>The data controller is ${company}, ${locationEN}. For privacy questions and requests, write to ${address}.</p>
        <h3>Visiting and playing</h3>
        <p>Games run in your browser without an account. To serve and protect the site, the hosting provider receives technical information such as your IP address, the time and the requested resource. Our legal basis is our legitimate interest in keeping the site available and secure.</p>
        <p>We save language and high scores locally with your consent. You can withdraw it at any time in Cookie settings. This does not affect the lawfulness of processing before withdrawal.</p>
        <h3>When you contact us</h3>
        <p>The contact link opens your email app. We receive your email address, display name and message only if you send it. We use them to respond, based on our legitimate interest in handling enquiries or to take pre-contractual steps at your request.</p>
        <p>Our email provider processes the correspondence. We retain messages until we resolve the enquiry and for up to 12 months afterwards unless there is a legal reason to keep them longer. External websites have their own policies.</p>
        <h3>Your rights</h3>
        <p>You may request access, correction, erasure, restriction or portability, where applicable, and object to processing based on legitimate interest. You may complain to ${agency}.</p>
        <p class="draft">Preview. Controller details, providers and retention periods are pending confirmation.</p>`]
    },
    terms: {
      ro: ['Termeni și condiții', `
        <p>Acesta este site-ul de prezentare al ${company}, ${locationRO}. Ne poți contacta la ${address}.</p>
        <h3>Jocurile</h3>
        <p>Ember Run și Orbit Shift pot fi jucate gratuit în browser. Nu cerem un cont, nu vindem produse și nu procesăm plăți pe site. Recordurile sunt locale și pot fi pierdute la ștergerea datelor din browser.</p>
        <h3>Conținut</h3>
        <p>Poți distribui linkul paginii și capturi din partidele tale. Pentru utilizarea comercială a mărcii sau redistribuirea jocurilor, contactează-ne. Fonturile au propriile licențe.</p>
        <h3>Întrebări și sesizări</h3>
        <p>Scrie-ne dacă ai o problemă. Ai la dispoziție și platforma de soluționare alternativă a litigiilor ${dispute}. Acești termeni nu limitează drepturile legale ale consumatorilor.</p>`],
      en: ['Terms of use', `
        <p>This is the website of ${company}, ${locationEN}. You can reach us at ${address}.</p>
        <h3>The games</h3>
        <p>Ember Run and Orbit Shift are free to play in your browser. We do not require accounts, sell products or process payments. High scores are local and may be lost if you clear your browser data.</p>
        <h3>Content</h3>
        <p>You can share a link to this site and screenshots of your runs. Contact us for commercial use of the brand or redistribution of the games. Fonts are subject to their own licences.</p>
        <h3>Questions and complaints</h3>
        <p>Email us if you run into an issue. You can also use the ${dispute} alternative dispute resolution platform. These terms do not limit your statutory consumer rights.</p>`]
    }
  };
  for (const button of all('[data-page]')) button.addEventListener('click', () => {
    const page = button.dataset.page;
    const [title, body] = pages[page][isEnglish() ? 'en' : 'ro'];
    $('#info-title').textContent = title;
    $('#info-body').innerHTML = body;
    if (page === 'privacy' || page === 'cookies') {
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'underlined';
      action.textContent = isEnglish() ? 'Cookie settings' : 'Setări cookie-uri';
      action.addEventListener('click', showSettings);
      $('#info-body').append(action);
    }
    info.showModal();
    info.scrollTop = 0;
  });
})();
