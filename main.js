(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const { oddSound: sound, oddPrefs: prefs } = window;
  const header = $('#header');
  const menuButton = $('#menu-toggle');
  const languageButton = $('#lang');
  const languages = $('#lang-list');
  const hero = $('.hero');
  const arcade = $('#arcade');
  const descriptionRO = $('meta[name="description"]').content;
  const canPlaySound = Boolean(window.AudioContext || window.webkitAudioContext);
  let lang = 'ro';
  let soundOn = false;
  const t = (ro, en) => lang === 'ro' ? ro : en;

  // Keep the Romanian version as the page's native, readable fallback.
  const translations = [];
  const galleries = [];
  for (const [part, attribute] of [['en', null], ['en-label', 'aria-label'], ['en-alt', 'alt']]) {
    for (const element of all('[data-' + part + ']')) {
      const ro = attribute ? element.getAttribute(attribute) : element.textContent;
      const en = element.getAttribute('data-' + part);
      translations.push(() => {
        if (attribute) element.setAttribute(attribute, t(ro, en));
        else element.textContent = t(ro, en);
      });
    }
  }

  function syncSound() {
    $('.utilities .divider').hidden = !canPlaySound;
    for (const button of all('.audio')) {
      button.hidden = !canPlaySound;
      button.setAttribute('aria-pressed', soundOn);
      button.setAttribute('aria-label', t('Sunet', 'Sound'));
      button.title = soundOn ? t('Oprește sunetul', 'Mute sound') : t('Pornește sunetul', 'Turn sound on');
      button.querySelector('use').setAttribute('href', soundOn ? '#loud' : '#muted');
    }
  }

  function setLanguage(next) {
    lang = next === 'en' ? 'en' : 'ro';
    document.documentElement.lang = lang;
    document.title = t('Odd Tuple Games — Studio indie de jocuri', 'Odd Tuple Games — Indie game studio');
    $('meta[name="description"]').content = t(
      descriptionRO,
      // 'Explore Dust to Watts from Romanian indie studio Odd Tuple Games. Watch the trailer and play two browser demos.'
      'Odd Tuple Games is an indie game studio from Romania. Play two demos right in your browser.'
    );
    for (const translate of translations) translate();
    for (const gallery of galleries) gallery.updateCaption();
    for (const choice of all('[data-language]')) choice.setAttribute('aria-pressed', choice.dataset.language === lang);
    $('#lang span').textContent = lang.toUpperCase();
    $('#copy-status').textContent = '';
    syncSound();
    requestAnimationFrame(trackSection);
  }

  for (const button of all('.audio')) {
    button.addEventListener('click', () => {
      soundOn = sound.setEnabled(!soundOn);
      syncSound();
      if (arcade.open && state === 'playing') canvas.focus({preventScroll: true});
    });
  }
  function toggleMenu(open) {
    header.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', open);
    menuButton.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
  }
  function toggleLanguages(open) {
    languages.hidden = !open;
    languageButton.setAttribute('aria-expanded', open);
  }
  menuButton.addEventListener('click', () => {
    toggleLanguages(false);
    toggleMenu(!header.classList.contains('open'));
    if (header.classList.contains('open')) $('#nav a').focus({preventScroll:true});
  });
  languageButton.addEventListener('click', () => {
    toggleMenu(false);
    toggleLanguages(languages.hidden);
  });
  for (const item of all('[data-language]')) item.addEventListener('click', () => {
    setLanguage(item.dataset.language);
    prefs.saveLanguage(lang);
    toggleLanguages(false);
    languageButton.focus({preventScroll:true});
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.languages')) toggleLanguages(false);
    if (!e.target.closest('#menu-toggle')) toggleMenu(false);
    const link = e.target.closest('button,a');
    if (!link) return;
    if (link.getAttribute('href') === '#acasa') setScene(0);
    if (!link.matches('.audio, .lives, .cat, #game-go, [data-play]')) sound.effect('click');
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.languages')) toggleLanguages(false);
    if (!e.target.closest('#header')) toggleMenu(false);
  });

  const nav = all('#nav a').map(link => ({link, section: $(link.hash)}));
  function trackSection() {
    header.classList.toggle('scrolled', scrollY > 26);
    const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 3;
    const active = atBottom ? nav[nav.length - 1] :
      nav.filter(({section}) => section.getBoundingClientRect().top <= Math.max(100, innerHeight * .36)).pop() || nav[0];
    for (const entry of nav) {
      if (entry === active) entry.link.setAttribute('aria-current', 'location');
      else entry.link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', trackSection, {passive: true});
  window.addEventListener('resize', trackSection);
  window.addEventListener('load', trackSection);
  setLanguage(prefs.readLanguage());

  const scenes = all('.scene');
  const art = all('.landscape');
  const indicators = all('.indicator');
  let scene = 0;
  function setScene(index) {
    const next = (index + scenes.length) % scenes.length;
    if (next === scene) return;
    if (scenes[scene].contains(document.activeElement)) indicators[next].focus({preventScroll:true});
    scene = next;
    hero.dataset.scene = scene;
    scenes.forEach((element, i) => {
      element.hidden = i !== scene;
      element.classList.toggle('reveal', i === scene);
      art[i].classList.toggle('current', i === scene);
      indicators[i].setAttribute('aria-pressed', i === scene);
    });
  }

  indicators.forEach((b, i) => b.addEventListener('click', () => setScene(i)));
  $('.prev').addEventListener('click', () => setScene(scene - 1));
  $('.next').addEventListener('click', () => setScene(scene + 1));
  function onSwipe(element, move) {
    let touch;
    element.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    element.addEventListener('touchend', event => {
      if (!touch) return;
      const x = event.changedTouches[0].clientX - touch.clientX;
      const y = event.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.6) move(x < 0 ? 1 : -1);
      touch = null;
    }, {passive:true});
  }
  onSwipe(hero, offset => setScene(scene + offset));

  // Tiny stars in quiet areas, warm fireflies near the shore.
  const lights = $('#lights');
  const points = [
    [6,21], [10,23,1], [29,14], [34,20], [39,11], [47,25], [52,17,1], [62,13],
    [78,11], [91,13], [97,9], [3,42], [5,64], [44,47], [87,30], [72,6],
    [27,9], [57,2], [81,23], [12,12], [59,68,2], [60,76,2], [69,72,2], [74,78,2],
    [70,69,2], [86,74,2], [80,87,2], [89,78,2], [56,84,2], [95,81,2], [54,76,2]
  ];
  points.forEach(([x, y, kind], i) => {
    const light = document.createElement('i');
    if (kind) light.className = kind === 1 ? 'glint' : 'firefly';
    light.style.left = x + '%';
    light.style.top = y + '%';
    light.style.setProperty('--delay', (-i * 3.19 % 9) + 's');
    lights.append(light);
  });

  // Locate the character on the illustration, taking the responsive image crop into account.
  $('.lives').addEventListener('click', () => {
    sound.effect('pick');
    const picture = art[scene];
    const css = getComputedStyle(picture);
    const [px, py] = css.objectPosition.split(' ').map(value => parseFloat(value) / 100);
    const scale = Math.max(picture.clientWidth / picture.naturalWidth, picture.clientHeight / picture.naturalHeight);
    const w = css.objectFit === 'cover' ? picture.naturalWidth * scale : picture.clientWidth;
    const h = css.objectFit === 'cover' ? picture.naturalHeight * scale : picture.clientHeight;
    const [x,y] = [[.644,.61], [.745,.30], [.81,.28]][scene];
    const heart = $('.lives svg').cloneNode(true);
    heart.classList.add('heart-pop');
    const rect = picture.getBoundingClientRect();
    const bounds = hero.getBoundingClientRect();
    heart.style.left = (rect.left - bounds.left + (picture.clientWidth - w) * px + w * x - 14) + 'px';
    heart.style.top = (rect.top - bounds.top + (picture.clientHeight - h) * py + h * y - 28) + 'px';
    hero.append(heart);
    setTimeout(() => heart.remove(), 1400);
  });

  const cat = $('.cat');
  const reply = $('.cat-reply');
  let napTimer;
  cat.addEventListener('click', () => {
    clearTimeout(napTimer);
    if (!cat.classList.contains('happy')) sound.effect('meow');
    cat.classList.add('happy');
    reply.textContent = t('Miau! Pisica îți trimite o inimă.', 'Meow! The cat sends you a heart.');
    napTimer = setTimeout(() => {
      cat.classList.remove('happy');
      reply.textContent = '';
    }, 2100);
  });

  let reportTimer;
  $('#copy-email').addEventListener('click', async () => {
    const address = $('.email a');
    const status = $('#copy-status');
    clearTimeout(reportTimer);
    try {
      await navigator.clipboard.writeText(address.textContent);
      status.textContent = t('Adresa a fost copiată.', 'Email address copied.');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = t('Adresa e selectată. Alege Copiază.', 'Address selected. Choose Copy.');
    }
    reportTimer = setTimeout(() => status.textContent = '', 3500);
  });

  const viewer = $('#viewer');
  const gallery = $('#gallery');
  const trailer = $('#trailer');
  const fallback = $('#video-fallback');
  let activeGallery;

  function displayPhoto(image, shot) {
    // Keep the new caption paired with its thumbnail while the full image decodes.
    const frame = image.parentElement;
    frame.style.backgroundImage = 'url("' + shot.querySelector('img').src + '")';
    image.classList.add('loading');
    image.onload = () => {
      image.classList.remove('loading');
      frame.style.backgroundImage = '';
    };
    image.src = shot.dataset.full;
  }

  function openViewer(project, video) {
    $('#viewer-title').textContent = project.querySelector('h3').textContent + (video ? ' · Trailer' : '');
    gallery.hidden = video;
    trailer.hidden = !video;
    viewer.showModal();
  }
  function setupGallery(project) {
    const section = project.querySelector('.project-gallery');
    const strip = section.querySelector('.filmstrip');
    const shots = Array.from(strip.querySelectorAll('button'));
    const preview = section.querySelector('.enlarge');
    const image = preview.querySelector('img');
    const count = section.querySelector('.frame-count');
    const caption = section.querySelector('.frame-caption');
    let index = 0;

    function updateCaption() {
      count.textContent = String(index + 1).padStart(2, '0') + '/' + String(shots.length).padStart(2, '0');
      caption.textContent = shots[index].querySelector('img').alt;
    }
    function updateViewer() {
      displayPhoto($('#gallery img'), shots[index]);
      $('#gallery figcaption span').textContent = count.textContent + ' · ' + caption.textContent;
    }
    function select(next) {
      shots[index].removeAttribute('aria-current');
      index = (next + shots.length) % shots.length;
      const selected = shots[index];
      selected.setAttribute('aria-current', 'true');
      displayPhoto(image, selected);
      updateCaption();
      if (viewer.open && !gallery.hidden) updateViewer();
      // Move only the thumbnails, keeping the page and the open viewer in place.
      const offset = selected.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      if (offset < -1) strip.scrollLeft += offset;
      if (offset + selected.offsetWidth > strip.clientWidth + 1) strip.scrollLeft += offset + selected.offsetWidth - strip.clientWidth;
    }
    function step(direction) { select(index + direction); }
    const controls = {step, updateCaption};
    galleries.push(controls);
    updateCaption();
    shots.forEach((shot, i) => shot.addEventListener('click', () => select(i)));
    section.querySelector('.frame-prev').addEventListener('click', () => step(-1));
    section.querySelector('.frame-next').addEventListener('click', () => step(1));
    onSwipe(preview, step);
    section.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      event.stopPropagation();
      step(event.key === 'ArrowLeft' ? -1 : 1);
      if (strip.contains(event.target)) shots[index].focus({preventScroll:true});
    });
    preview.addEventListener('click', () => {
      activeGallery = controls;
      updateViewer();
      openViewer(project, false);
    });
  }
  for (const project of all('.project')) {
    setupGallery(project);
    const watch = project.querySelector('[data-trailer]');
    watch?.addEventListener('click', () => {
      const source = 'assets/' + watch.dataset.trailer + '-' + lang;
      const captions = document.createElement('track');
      captions.kind = 'subtitles';
      captions.srclang = lang;
      captions.label = t('Română', 'English');
      captions.src = source + '.vtt';
      captions.default = true;
      trailer.replaceChildren(captions);
      const version = watch.dataset.trailerVersion;
      trailer.src = source + '.mp4' + (version ? '?v=' + encodeURIComponent(version) : '');
      captions.track.mode = 'showing';
      $('#video-fallback a').href = trailer.src;
      if (soundOn) sound.setEnabled(false);
      openViewer(project, true);
      // Native controls stay available if the browser requires a second tap.
      trailer.play().catch(() => {});
    });
  }
  $('#image-prev').addEventListener('click', () => activeGallery.step(-1));
  $('#image-next').addEventListener('click', () => activeGallery.step(1));
  onSwipe($('#gallery img'), offset => activeGallery.step(offset));
  viewer.addEventListener('keydown', event => {
    if (gallery.hidden) return;
    if (event.key === 'ArrowLeft') activeGallery.step(-1);
    if (event.key === 'ArrowRight') activeGallery.step(1);
  });
  trailer.addEventListener('error', () => {
    if (trailer.hasAttribute('src')) fallback.hidden = false;
  });
  $('#viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    if (trailer.hidden) return;
    trailer.pause();
    trailer.removeAttribute('src');
    trailer.replaceChildren();
    trailer.load();
    fallback.hidden = true;
    if (soundOn) sound.setEnabled(true);
  });

  const canvas = $('#game');
  const overlay = $('.overlay');
  const go = $('#game-go');
  const pause = $('#game-pause');
  let game, id, state;
  const games = {
    ember: {
      title: 'Ember Run', factory: window.createEmber,
      ro: 'Apasă Space, ↑ sau atinge jocul pentru a sări. Apasă din nou în aer pentru un salt dublu. Evită cristalele și prăpăstiile. Fiecare scânteie valorează 10 puncte.',
      en: 'Press Space, ↑ or tap to jump. Press again in midair to double jump. Avoid crystals and gaps. Each ember is worth 10 points.'
    },
    orbit: {
      title: 'Orbit Shift', factory: window.createOrbit,
      ro: 'Apasă Space, ↑ sau atinge jocul ca să schimbi orbita. Adună stelele și evită asteroizii. Primești 10 puncte pe stea și 5 pe tură.',
      en: 'Press Space, ↑ or tap to switch orbits. Collect stars and avoid asteroids. Earn 10 points per star and 5 per lap.'
    }
  };

  function showState(next, score) {
    state = next;
    const playing = next === 'playing';
    overlay.hidden = playing;
    pause.disabled = !playing;
    canvas.tabIndex = playing ? 0 : -1;
    sound.setPlaying(playing);
    if (playing) {
      canvas.focus({preventScroll:true});
      return;
    }
    const paused = next === 'paused';
    const ended = next === 'ended';
    const best = prefs.best(id);
    $('#result').textContent = paused ? t('Pauză', 'Paused') : ended ? t('Scor ', 'Score ') + score : '';
    $('#record').textContent = best > 0 ? t('Record ', 'Best ') + best : '';
    $('#game-go span').textContent = paused ? t('Continuă','Resume') : ended ? t('Mai joacă o tură','Play again') : t('Începe demo-ul', 'Start demo');
    if (arcade.open) go.focus({preventScroll:true});
  }
  function createGame() {
    game?.destroy();
    game = games[id].factory(canvas, {
      lang, sound: sound.effect,
      onEnd(score) {
        prefs.updateBest(id, score);
        showState('ended', score);
      }
    });
  }
  for (const launch of all('[data-play]')) launch.addEventListener('click', () => {
    id = launch.dataset.play;
    $('#game-title span').textContent = games[id].title;
    $('#instructions').textContent = games[id][lang];
    createGame();
    showState('ready');
    arcade.showModal();
    sound.effect('click');
  });
  go.addEventListener('click', () => {
    if (state === 'playing') return;
    if (state === 'ended') createGame();
    if (state === 'paused') game.resume();
    else game.start();
    showState('playing');
    sound.effect('start');
  });
  function pauseGame() {
    if (arcade.open && state === 'playing') {
      game.pause();
      showState('paused');
    }
  }
  pause.addEventListener('click', pauseGame);
  window.addEventListener('blur', pauseGame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
  $('#game-close').addEventListener('click', () => arcade.close());
  arcade.addEventListener('close', () => {
    game?.destroy();
    game = null;
    state = null;
    sound.setPlaying(false);
  });
  for (const dialog of all('dialog')) dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (arcade.open) {
      if ((event.code === 'KeyP' || event.code === 'Escape') && state === 'playing') {
        event.preventDefault();
        pauseGame();
      } else if (event.code === 'KeyP' && state === 'paused') go.click();
      if (event.target.matches('button') && ['Space','ArrowUp'].includes(event.code)) event.stopPropagation();
      return;
    }
    if ($('dialog[open]')) return;
    if (event.key === 'Escape') {
      if (!languages.hidden) languageButton.focus();
      else if (header.classList.contains('open')) menuButton.focus();
      toggleLanguages(false);
      toggleMenu(false);
    }
    if (hero.getBoundingClientRect().bottom < innerHeight * .55 || !languages.hidden || header.classList.contains('open')) return;
    if (event.key === 'ArrowLeft') setScene(scene - 1);
    if (event.key === 'ArrowRight') setScene(scene + 1);
  });
})();
